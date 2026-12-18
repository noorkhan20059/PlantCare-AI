import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  BookmarkCheck,
  Camera,
  CheckCircle2,
  Eye,
  FileText,
  ImagePlus,
  Info,
  Leaf,
  Loader2,
  RotateCcw,
  Scan,
  Shield,
  Stethoscope,
  Trash2,
  Upload,
} from 'lucide-react';
import { SAMPLE_DIAGNOSES } from '../data/botanicalData';
import { PlantDiagnosis } from '../types/plantcare';
import { preprocessImageFile, preprocessImageUrl } from '../utils/imagePreprocess';
import { getSeverityBadgeStyle } from '../utils/severityBadge';
import { getCachedAnalysis, setCachedAnalysis, computeImageHash } from '../utils/analysisCache';

interface DiseaseDetectionViewProps {
  currentDiagnosis: PlantDiagnosis | null;
  history: PlantDiagnosis[];
  previewImageUrl: string | null;
  pendingBase64: { base64: string; mimeType: 'image/jpeg' | 'image/png' | 'image/webp' } | null;
  onSetPreview: (
    imageUrl: string | null,
    encoded: { base64: string; mimeType: 'image/jpeg' | 'image/png' | 'image/webp' } | null,
  ) => void;
  onSelectSample: (key: 'blight' | 'healthy') => void;
  onAnalysisComplete: (diagnosis: PlantDiagnosis) => void;
  onOpenReport: (diagnosis: PlantDiagnosis) => void;
  onClearHistory: () => void;
}

const VALID_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_BYTES = 10 * 1024 * 1024;
const REQUEST_TIMEOUT_MS = 60000;

type AnalysisStatus = 'EMPTY' | 'IMAGE_SELECTED' | 'ANALYZING' | 'SUCCESS' | 'ERROR';

function formatApiError(status: number, code?: string, serverMessage?: string): string {
  if (code === 'MISSING_GEMINI_API_KEY' || code === 'CONFIGURATION_ERROR') {
    return (
      serverMessage ||
      'Gemini API key is not configured for this deployment. Add GEMINI_API_KEY in Vercel Project Settings > Environment Variables and redeploy.'
    );
  }
  if (serverMessage) return serverMessage;
  if (code === 'GEMINI_AUTH_ERROR') {
    return 'Invalid Gemini API credentials or permissions. Please check GEMINI_API_KEY.';
  }
  if (code === 'GEMINI_MODEL_ERROR') {
    return 'Configured Gemini vision model is unavailable. Please verify GEMINI_MODEL.';
  }
  switch (status) {
    case 401:
      return 'Invalid API credentials. Please check GEMINI_API_KEY configuration.';
    case 403:
      return 'API access or permission denied. Please verify your Gemini API permissions.';
    case 404:
      return 'The configured Gemini vision model or API endpoint is unavailable.';
    case 413:
      return 'Image payload is too large. Please select an image under 10 MB.';
    case 429:
      return 'API rate limit exceeded. Please wait a moment and click Retry Analysis.';
    case 500:
      return 'Server error while running plant analysis. Check Vercel Function Logs and GEMINI_API_KEY configuration.';
    case 502:
      return 'Received an invalid response from the AI service. Please click Retry Analysis.';
    case 503:
      return 'AI provider is temporarily unavailable. Your image is preserved — please retry shortly.';
    case 504:
      return 'Request timed out while analyzing the image. Please click Retry Analysis.';
    default:
      return code === 'NETWORK_ERROR'
        ? 'Unable to reach the server. Check your connection and try again.'
        : 'Unable to complete plant analysis. Please try again.';
  }
}

export const DiseaseDetectionView: React.FC<DiseaseDetectionViewProps> = ({
  currentDiagnosis,
  history,
  previewImageUrl,
  pendingBase64,
  onSetPreview,
  onSelectSample,
  onAnalysisComplete,
  onOpenReport,
  onClearHistory,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [analysisStatus, setAnalysisStatus] = useState<AnalysisStatus>(() =>
    currentDiagnosis ? 'SUCCESS' : previewImageUrl ? 'IMAGE_SELECTED' : 'EMPTY',
  );
  const [progressPercent, setProgressPercent] = useState(0);
  const [progressLabel, setProgressLabel] = useState('Waiting for plant image...');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [imgError, setImgError] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const activeRequestIdRef = useRef<string | null>(null);
  const activeImageHashRef = useRef<string | null>(
    pendingBase64 ? computeImageHash(pendingBase64.base64) : currentDiagnosis?.imageHash ?? null,
  );
  const abortControllerRef = useRef<AbortController | null>(null);

  const cancelInFlightRequest = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    activeRequestIdRef.current = null;
    setIsAnalyzing(false);
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (!VALID_TYPES.includes(file.type) || file.size > MAX_BYTES) {
      setValidationError(
        'Unsupported file. Please select a JPG, JPEG, PNG, or WEBP image under 10 MB.',
      );
      setAnalysisStatus(previewImageUrl ? 'ERROR' : 'EMPTY');
      return;
    }

    cancelInFlightRequest();
    setValidationError(null);
    setImgError(false);
    setAnalysisStatus('IMAGE_SELECTED');

    try {
      const processed = await preprocessImageFile(file, (pct, label) => {
        setProgressPercent(pct);
        setProgressLabel(label);
      });
      activeImageHashRef.current = computeImageHash(processed.base64);
      onSetPreview(processed.dataUrl, {
        base64: processed.base64,
        mimeType: processed.mimeType,
      });
      setAnalysisStatus('IMAGE_SELECTED');
    } catch (err) {
      setValidationError(
        err instanceof Error ? err.message : 'Unable to process the selected image.',
      );
      setAnalysisStatus('ERROR');
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    handleFile(file);
  };

  const handleResetUpload = () => {
    cancelInFlightRequest();
    activeImageHashRef.current = null;
    onSetPreview(null, null);
    setValidationError(null);
    setAnalysisStatus('EMPTY');
    setProgressPercent(0);
    setProgressLabel('Waiting for leaf photo...');
    setImgError(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (cameraInputRef.current) cameraInputRef.current.value = '';
  };

  const handleAnalyze = async () => {
    if (!previewImageUrl) {
      setValidationError('Please upload a leaf photo or choose a sample image before analyzing.');
      setAnalysisStatus('EMPTY');
      return;
    }

    cancelInFlightRequest();
    setValidationError(null);
    setIsAnalyzing(true);
    setAnalysisStatus('ANALYZING');

    const requestId = `req-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    activeRequestIdRef.current = requestId;
    const startTime = performance.now();
    let timedOut = false;

    const controller = new AbortController();
    abortControllerRef.current = controller;
    const timeoutId = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, REQUEST_TIMEOUT_MS);

    try {
      setProgressPercent(20);
      setProgressLabel('Stage 1: Preparing image...');

      let encoded = pendingBase64;
      if (!encoded) {
        const processed = await preprocessImageUrl(previewImageUrl, (pct, label) => {
          setProgressPercent(Math.max(15, Math.round(pct * 0.35)));
          setProgressLabel(label);
        });
        if (activeRequestIdRef.current !== requestId) return;
        encoded = { base64: processed.base64, mimeType: processed.mimeType };
        onSetPreview(processed.dataUrl, encoded);
      }

      const imageHash = computeImageHash(encoded.base64);
      activeImageHashRef.current = imageHash;

      // Check cache first with exact imageHash
      const cached = getCachedAnalysis(imageHash);
      if (cached && cached.isPlant && cached.isClear && cached.severity !== 'Uncertain') {
        setProgressPercent(100);
        setProgressLabel('Analysis Complete (Cached)');
        setAnalysisStatus('SUCCESS');
        onAnalysisComplete({
          ...cached,
          requestId,
          imageHash,
          imageUrl: previewImageUrl,
        });
        return;
      }

      setProgressPercent(50);
      setProgressLabel('Stage 2: Analyzing plant with Gemini AI...');

      let response: Response;
      try {
        response = await fetch('/api/detect', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: encoded.base64,
            mimeType: encoded.mimeType,
            requestId,
            imageHash,
          }),
          signal: controller.signal,
        });
      } catch (networkErr) {
        if (timedOut) {
          throw new Error(formatApiError(504));
        }
        if (networkErr instanceof DOMException && networkErr.name === 'AbortError') {
          return;
        }
        throw new Error(formatApiError(0, 'NETWORK_ERROR'));
      }

      if (activeRequestIdRef.current !== requestId) {
        return;
      }

      setProgressPercent(85);
      setProgressLabel('Stage 3: Building diagnosis report...');

      let data: {
        success?: boolean;
        diagnosis?: Record<string, unknown>;
        requestId?: string;
        imageHash?: string;
        error?: string | { code?: string; message?: string };
      };
      try {
        data = await response.json();
      } catch {
        throw new Error(formatApiError(response.status));
      }

      if (!response.ok || data.success === false || !data.diagnosis) {
        const errObj = typeof data.error === 'object' && data.error ? data.error : undefined;
        const errMsg =
          typeof data.error === 'string'
            ? data.error
            : errObj?.message;
        throw new Error(formatApiError(response.status, errObj?.code, errMsg));
      }

      if (activeRequestIdRef.current !== requestId || (data.requestId && data.requestId !== requestId)) {
        return;
      }

      const d = data.diagnosis as Record<string, unknown>;
      const now = new Date();
      const dateStr = now.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
      const yyyymmdd = now.toISOString().slice(0, 10).replace(/-/g, '');
      const suffix = String(Math.floor(10 + Math.random() * 89));

      const fullDiagnosis: PlantDiagnosis = {
        id: `scan-${Date.now()}`,
        reportId: `PC-${yyyymmdd.slice(0, 4)}-${yyyymmdd.slice(4)}-${suffix}`,
        requestId,
        imageHash,
        analyzedAt: now.toISOString(),
        analyzedDateLabel: dateStr,
        imageUrl: previewImageUrl,
        isPlant: Boolean(d.isPlant),
        isClear: Boolean(d.isClear),
        uncertainReason: typeof d.uncertainReason === 'string' ? d.uncertainReason : '',
        plantName: typeof d.plantName === 'string' ? d.plantName : 'Unknown Specimen',
        plantCategory: typeof d.plantCategory === 'string' ? d.plantCategory : 'Botanical Sample',
        scientificName: typeof d.scientificName === 'string' ? d.scientificName : 'Species undetermined',
        diseaseName: typeof d.diseaseName === 'string' ? d.diseaseName : 'Unclassified Condition',
        severity: (d.severity as PlantDiagnosis['severity']) || 'Uncertain',
        severityLabel: typeof d.severityLabel === 'string' ? d.severityLabel : 'Uncertain Specimen',
        confidence: typeof d.confidence === 'number' ? d.confidence : 0,
        diseaseCategory: typeof d.diseaseCategory === 'string' ? d.diseaseCategory : 'Screening Result',
        diseaseStatus: typeof d.diseaseStatus === 'string' ? d.diseaseStatus : 'Inspection Needed',
        pathogen: typeof d.pathogen === 'string' ? d.pathogen : 'Undetermined',
        description: typeof d.description === 'string' ? d.description : '',
        symptoms: Array.isArray(d.symptoms) ? d.symptoms : [],
        treatments: Array.isArray(d.treatments) ? d.treatments : [],
        preventions: Array.isArray(d.preventions) ? d.preventions : [],
      };

      if (!fullDiagnosis.isPlant || !fullDiagnosis.isClear || fullDiagnosis.severity === 'Uncertain') {
        setValidationError(
          fullDiagnosis.uncertainReason ||
            'Unable to identify a plant leaf reliably. Please upload a clearer, well-lit photo of a single affected leaf.',
        );
      } else {
        setCachedAnalysis(imageHash, fullDiagnosis);
      }

      setProgressPercent(100);
      setProgressLabel('Analysis Complete');
      setAnalysisStatus('SUCCESS');
      onAnalysisComplete(fullDiagnosis);

      if (import.meta.env.DEV) {
        const elapsed = Math.round(performance.now() - startTime);
        console.log(`[PlantCare] Analysis ${requestId} completed in ${elapsed}ms`);
      }
    } catch (err) {
      if (activeRequestIdRef.current !== requestId) {
        return;
      }
      const msg =
        timedOut
          ? formatApiError(504)
          : err instanceof Error
            ? err.message
            : 'Unable to complete analysis.';
      if (import.meta.env.DEV) {
        console.error('[PlantCare Analysis Error]', err);
      }
      setValidationError(msg);
      setProgressPercent(0);
      setProgressLabel('Analysis failed — ready to retry');
      setAnalysisStatus('ERROR');
    } finally {
      clearTimeout(timeoutId);
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      if (activeRequestIdRef.current === requestId) {
        setIsAnalyzing(false);
      }
    }
  };

  const hasSyncedDiagnosis = Boolean(
    currentDiagnosis &&
      (!activeImageHashRef.current ||
        !currentDiagnosis.imageHash ||
        currentDiagnosis.imageHash === activeImageHashRef.current),
  );
  const visibleDiagnosis = hasSyncedDiagnosis ? currentDiagnosis : null;
  const badge = visibleDiagnosis ? getSeverityBadgeStyle(visibleDiagnosis.severity) : null;

  return (
    <main className="flex-1 py-8">
      <div className="max-w-7xl mx-auto px-4 md:px-6 flex flex-col gap-8">
        {/* Page Header */}
        <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-[28px] leading-[34px] md:text-[36px] md:leading-[44px] tracking-[-0.25px] md:tracking-[-0.5px] font-bold text-light-on-background">
              AI Plant Disease Detection
            </h1>
            <p className="text-[15px] leading-[23px] text-light-on-surface-variant max-w-prose">
              Upload a clear leaf photo (JPG, JPEG, PNG, or WEBP) to inspect visible symptoms, predicted conditions, and treatment guidance.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="px-3 py-1 rounded-full bg-light-surface-container-low border border-light-outline-variant font-mono text-[12px] leading-4 font-medium text-light-on-surface-variant">
              MAX 10 MB • AUTO-RESIZE
            </span>
          </div>
        </section>

        {/* Main Workspace Grid: Upload Left (5 cols) + Results Right (7 cols) */}
        <section id="upload-panel" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Image Upload & Controls */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            <div className="p-6 rounded-xl bg-light-surface-container-lowest border border-light-outline-variant/70 shadow-sm flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-headline text-[18px] leading-6 font-semibold text-light-on-surface">
                  1. Upload Plant Image
                </h2>
                {previewImageUrl && (
                  <button
                    type="button"
                    onClick={handleResetUpload}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[12px] font-semibold text-light-on-surface-variant hover:bg-light-surface-container-low transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                    <span>Clear Image</span>
                  </button>
                )}
              </div>

              {/* Drag & Drop / Preview Area */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`relative rounded-lg border-2 border-dashed p-4 flex flex-col items-center justify-center gap-2 text-center transition-colors ${
                  isDragging
                    ? 'border-light-primary bg-light-primary-container/30'
                    : 'border-light-outline-variant bg-light-surface-container-low/70'
                }`}
              >
                {previewImageUrl && !imgError ? (
                  <img
                    src={previewImageUrl}
                    alt="Selected plant leaf preview for AI disease analysis"
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="w-full h-64 object-cover rounded-md border border-light-outline-variant/50"
                  />
                ) : (
                  <div className="py-10 flex flex-col items-center gap-2">
                    <div className="w-12 h-12 rounded-full bg-light-primary-container text-light-on-primary-container flex items-center justify-center">
                      <ImagePlus className="w-6 h-6" aria-hidden="true" />
                    </div>
                    <p className="font-label text-[14px] font-semibold text-light-on-surface">
                      Drag and drop a leaf photo here
                    </p>
                    <p className="text-[13px] leading-[19px] text-light-on-surface-variant">
                      Supports JPG, JPEG, PNG, WEBP up to 10 MB
                    </p>
                  </div>
                )}
              </div>

              {/* Upload / Preprocessing Progress */}
              {previewImageUrl && (
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[12px] font-semibold text-light-on-surface-variant">
                    <span>{progressLabel}</span>
                    <span className="font-mono text-[12px] font-medium tabular-nums">
                      {progressPercent}%
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-light-surface-container overflow-hidden">
                    <div
                      className="h-full bg-emerald rounded-full transition-all duration-200"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Upload & Camera Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <label className="cursor-pointer inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-md bg-light-surface-container-low text-light-on-surface border border-light-outline-variant font-label text-[14px] font-semibold hover:bg-light-surface-container transition-colors whitespace-nowrap">
                  <Upload className="w-[18px] h-[18px]" aria-hidden="true" />
                  <span>Choose File</span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => handleFile(e.target.files?.[0])}
                    className="sr-only"
                  />
                </label>

                <label className="cursor-pointer inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-md bg-light-surface-container-low text-light-on-surface border border-light-outline-variant font-label text-[14px] font-semibold hover:bg-light-surface-container transition-colors whitespace-nowrap">
                  <Camera className="w-[18px] h-[18px]" aria-hidden="true" />
                  <span>Use Camera</span>
                  <input
                    ref={cameraInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={(e) => handleFile(e.target.files?.[0])}
                    className="sr-only"
                  />
                </label>
              </div>

              {/* Primary Analyze Action */}
              <button
                type="button"
                disabled={!previewImageUrl || isAnalyzing}
                onClick={handleAnalyze}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-md bg-light-primary text-light-on-primary font-label text-[14px] font-semibold shadow-sm hover:bg-light-on-primary-container disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald transition-colors duration-150 cursor-pointer"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                    <span>Analyzing Plant...</span>
                  </>
                ) : (
                  <>
                    <Scan className="w-5 h-5" aria-hidden="true" />
                    <span>Analyze Plant</span>
                  </>
                )}
              </button>

              {/* Quick Sample Switcher */}
              <div className="pt-2 border-t border-light-outline-variant/50 flex flex-col gap-1.5">
                <span className="font-label text-[12px] font-semibold text-light-on-surface-variant">
                  Test with reference samples (loads preview):
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      cancelInFlightRequest();
                      activeImageHashRef.current = null;
                      setValidationError(null);
                      setAnalysisStatus('IMAGE_SELECTED');
                      setProgressPercent(100);
                      setProgressLabel('Sample ready for analysis');
                      onSelectSample('blight');
                    }}
                    className="px-3 py-1 rounded-full font-label text-[12px] font-semibold bg-light-surface-container text-light-on-surface hover:bg-light-surface-container-high transition-colors cursor-pointer"
                  >
                    Tomato Leaf (Symptomatic)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      cancelInFlightRequest();
                      activeImageHashRef.current = null;
                      setValidationError(null);
                      setAnalysisStatus('IMAGE_SELECTED');
                      setProgressPercent(100);
                      setProgressLabel('Sample ready for analysis');
                      onSelectSample('healthy');
                    }}
                    className="px-3 py-1 rounded-full font-label text-[12px] font-semibold bg-light-surface-container text-light-on-surface hover:bg-light-surface-container-high transition-colors cursor-pointer"
                  >
                    Healthy Foliage
                  </button>
                </div>
              </div>
            </div>

            {/* AI Transparency Notice */}
            <div
              role="alert"
              className="flex items-start gap-4 p-4 rounded-lg bg-light-surface-container-low border border-light-outline-variant text-light-on-surface"
            >
              <Info className="w-5 h-5 text-light-primary shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-[13px] leading-[19px] text-light-on-surface-variant">
                AI Prediction Notice: Visual analysis identifies probable patterns and is not a confirmed laboratory diagnosis. Unclear or non-plant photos will prompt for a clearer image.
              </p>
            </div>
          </div>

          {/* Right Column: Structured Disease Detection Results */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            {validationError && (
              <div
                role="alert"
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-lg bg-warning-container border border-warning/30 text-on-warning-container"
              >
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-warning shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-[15px] leading-[23px] text-on-warning-container">
                    {validationError}
                  </p>
                </div>
                {previewImageUrl && !isAnalyzing && analysisStatus === 'ERROR' && (
                  <button
                    type="button"
                    onClick={handleAnalyze}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md bg-light-primary text-light-on-primary font-label text-[13px] font-semibold hover:bg-light-on-primary-container transition-colors shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    <span>Retry Analysis</span>
                  </button>
                )}
              </div>
            )}

            {/* Empty State Design (Initial / No Diagnosis yet) */}
            {!visibleDiagnosis && !isAnalyzing && (
              <div className="p-10 rounded-xl bg-light-surface-container-lowest border border-light-outline-variant/70 shadow-sm flex flex-col items-center justify-center text-center gap-4 py-20">
                <div className="w-16 h-16 rounded-full bg-light-primary-container text-light-on-primary-container flex items-center justify-center">
                  <Leaf className="w-8 h-8" aria-hidden="true" />
                </div>
                <div className="flex flex-col gap-1 max-w-sm">
                  <h3 className="font-headline text-[22px] font-semibold text-light-on-surface">
                    Your Plant Diagnosis Starts Here
                  </h3>
                  <p className="text-[15px] leading-[23px] text-light-on-surface-variant">
                    Upload a clear photo of your plant to identify possible diseases and receive personalized treatment recommendations.
                  </p>
                </div>
              </div>
            )}

            {/* Analyzing State */}
            {isAnalyzing && (
              <div className="p-10 rounded-xl bg-light-surface-container-lowest border border-light-outline-variant/70 shadow-sm flex flex-col items-center justify-center text-center gap-4 py-20">
                <Loader2 className="w-10 h-10 text-light-primary animate-spin" aria-hidden="true" />
                <div className="flex flex-col gap-1">
                  <h3 className="font-headline text-[18px] font-semibold text-light-on-surface">
                    {progressLabel}
                  </h3>
                  <p className="text-[13px] text-light-on-surface-variant">
                    Analyzing plant foliage and disease indicators...
                  </p>
                </div>
              </div>
            )}

            {/* Success Report */}
            {visibleDiagnosis && !isAnalyzing && (
              <section className="p-6 rounded-xl bg-light-surface-container-lowest border border-light-outline-variant/70 shadow-sm flex flex-col gap-6">
                {/* Top Summary Header: Plant Info + Disease Status */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-light-outline-variant/50">
                  <div className="flex items-start gap-4">
                    <img
                      src={visibleDiagnosis.imageUrl}
                      alt={`${visibleDiagnosis.plantName} analyzed specimen`}
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 rounded-lg object-cover border border-light-outline-variant/60 shrink-0 bg-light-surface-container-low"
                    />
                    <div className="flex flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-headline text-[22px] leading-7 tracking-[-0.15px] font-semibold text-light-on-surface">
                          {visibleDiagnosis.diseaseName}
                        </h2>
                        {badge && (
                          <span
                            role="status"
                            className={`inline-flex items-center gap-1 px-3 py-0.5 rounded-full font-label text-[12px] font-semibold ${badge.containerClass}`}
                          >
                            {visibleDiagnosis.severity === 'Healthy' ? (
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            <span>{visibleDiagnosis.severityLabel}</span>
                          </span>
                        )}
                      </div>
                      <p className="text-[13px] leading-[19px] text-light-on-surface-variant">
                        Plant: <strong className="text-light-on-surface">{visibleDiagnosis.plantName}</strong> ({visibleDiagnosis.scientificName}) • {visibleDiagnosis.plantCategory}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:items-end gap-0.5 shrink-0">
                    <span className="font-label text-[12px] font-semibold text-light-on-surface-variant">
                      Model Estimate
                    </span>
                    <span className="font-mono text-[18px] leading-6 font-semibold text-light-primary tabular-nums">
                      {visibleDiagnosis.confidence}%
                    </span>
                    <span className="text-[11px] leading-[14px] text-light-on-surface-variant">
                      Non-calibrated AI score
                    </span>
                  </div>
                </div>

                {/* Key Classification Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 rounded-lg bg-light-surface-container-low">
                    <p className="font-label text-[12px] font-semibold text-light-on-surface-variant">
                      Disease Category
                    </p>
                    <p className="font-headline text-[18px] leading-6 font-semibold text-light-on-surface mt-1">
                      {visibleDiagnosis.diseaseCategory}
                    </p>
                  </div>
                  <div className="p-4 rounded-lg bg-light-surface-container-low">
                    <p className="font-label text-[12px] font-semibold text-light-on-surface-variant">
                      Disease Status
                    </p>
                    <p className="font-headline text-[18px] leading-6 font-semibold text-light-on-surface mt-1">
                      {visibleDiagnosis.diseaseStatus}
                    </p>
                  </div>
                  <div className="p-4 rounded-lg bg-light-surface-container-low">
                    <p className="font-label text-[12px] font-semibold text-light-on-surface-variant">
                      Pathogen Agent
                    </p>
                    <p className="font-mono text-[15px] leading-[23px] font-medium text-light-on-surface mt-1 italic">
                      {visibleDiagnosis.pathogen}
                    </p>
                  </div>
                </div>

                {/* Visible Symptoms & Disease Description */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="flex flex-col gap-2">
                    <h3 className="font-headline text-[18px] leading-6 font-semibold text-light-on-surface flex items-center gap-1.5">
                      <Eye className="w-5 h-5 text-light-primary" aria-hidden="true" />
                      <span>Observed Symptoms</span>
                    </h3>
                    <ul className="flex flex-col gap-1.5 text-[15px] leading-[23px] text-light-on-surface-variant list-disc pl-5">
                      {visibleDiagnosis.symptoms.slice(0, 3).map((sym, idx) => (
                        <li key={idx}>
                          <strong className="text-light-on-surface">{sym.label}:</strong> {sym.detail}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex flex-col gap-2">
                    <h3 className="font-headline text-[18px] leading-6 font-semibold text-light-on-surface flex items-center gap-1.5">
                      <FileText className="w-5 h-5 text-light-primary" aria-hidden="true" />
                      <span>Disease Description</span>
                    </h3>
                    <p className="text-[15px] leading-[23px] text-light-on-surface-variant text-pretty">
                      {visibleDiagnosis.description}
                    </p>
                  </div>
                </div>

                {/* Treatment Recommendations & Prevention Tips */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-light-outline-variant/50">
                  <div className="p-4 rounded-lg bg-light-primary-container/40 border border-light-primary/20 flex flex-col gap-2">
                    <h3 className="font-headline text-[18px] leading-6 font-semibold text-light-on-surface flex items-center gap-1.5">
                      <Stethoscope className="w-5 h-5 text-light-primary" aria-hidden="true" />
                      <span>Treatment Recommendations</span>
                    </h3>
                    <ul className="flex flex-col gap-1.5 text-[13px] leading-[19px] text-light-on-surface list-disc pl-5">
                      {visibleDiagnosis.treatments.slice(0, 3).map((tr, idx) => (
                        <li key={idx}>
                          <strong>{tr.label}:</strong> {tr.detail}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-4 rounded-lg bg-light-surface-container-low border border-light-outline-variant/60 flex flex-col gap-2">
                    <h3 className="font-headline text-[18px] leading-6 font-semibold text-light-on-surface flex items-center gap-1.5">
                      <Shield className="w-5 h-5 text-light-primary" aria-hidden="true" />
                      <span>Prevention Tips</span>
                    </h3>
                    <ul className="flex flex-col gap-1.5 text-[13px] leading-[19px] text-light-on-surface-variant list-disc pl-5">
                      {visibleDiagnosis.preventions.slice(0, 3).map((pr, idx) => (
                        <li key={idx}>
                          <strong className="text-light-on-surface">{pr.label}:</strong> {pr.detail}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-light-outline-variant/50">
                  <span className="inline-flex items-center gap-1.5 text-[13px] text-light-primary font-label font-semibold">
                    <BookmarkCheck className="w-[18px] h-[18px]" aria-hidden="true" />
                    <span>
                      {visibleDiagnosis.isPlant && visibleDiagnosis.isClear && visibleDiagnosis.severity !== 'Uncertain'
                        ? 'Saved to Local History'
                        : 'Not Saved (Uncertain / Non-Plant)'}
                    </span>
                  </span>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenReport(visibleDiagnosis)}
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-light-primary text-light-on-primary font-label text-[14px] font-semibold hover:bg-light-on-primary-container transition-colors cursor-pointer"
                    >
                      <FileText className="w-[18px] h-[18px]" aria-hidden="true" />
                      <span>Full Diagnostic Report</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleResetUpload}
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-light-surface-container-lowest text-light-primary border border-light-outline-variant font-label text-[14px] font-semibold hover:bg-light-primary-container transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-[18px] h-[18px]" aria-hidden="true" />
                      <span>Analyze Another Plant</span>
                    </button>
                  </div>
                </div>
              </section>
            )}
          </div>
        </section>

        {/* Recent Local Detections Strip */}
        <section id="recent-scans" className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-headline text-[22px] leading-7 tracking-[-0.15px] font-semibold text-light-on-background">
              Recent Local Scans
            </h2>
            {history.length > 0 && (
              <button
                type="button"
                onClick={onClearHistory}
                className="font-label text-[12px] font-semibold text-light-on-surface-variant hover:text-light-error transition-colors cursor-pointer"
              >
                Clear History
              </button>
            )}
          </div>

          {history.length === 0 ? (
            <div className="p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/60 text-[14px] text-light-on-surface-variant">
              No saved scans yet. Upload a plant sample above to record your local screening history.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {history.map((item) => {
                const itemBadge = getSeverityBadgeStyle(item.severity);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onOpenReport(item)}
                    className="text-left p-4 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/60 hover:border-light-primary flex items-center justify-between gap-4 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="font-label text-[14px] font-semibold text-light-on-surface truncate">
                        {item.plantName} — {item.diseaseName}
                      </p>
                      <p className="font-mono text-[12px] font-medium text-light-on-surface-variant tabular-nums">
                        {item.analyzedDateLabel} • {item.confidence}%
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-label text-[12px] font-semibold shrink-0 ${itemBadge.containerClass}`}
                    >
                      {itemBadge.compactLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
};
