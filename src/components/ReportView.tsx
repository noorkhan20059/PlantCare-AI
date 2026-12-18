import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  FlaskConical,
  HelpCircle,
  ImageOff,
  RotateCcw,
  Shield,
  Stethoscope,
} from 'lucide-react';
import { PlantDiagnosis } from '../types/plantcare';
import { getSeverityBadgeStyle } from '../utils/severityBadge';

interface ReportViewProps {
  diagnosis: PlantDiagnosis;
  onBackToDetection: () => void;
  onAnalyzeAnother: () => void;
}

export const ReportView: React.FC<ReportViewProps> = ({
  diagnosis,
  onBackToDetection,
  onAnalyzeAnother,
}) => {
  const isNaturallyUncertain =
    !diagnosis.isPlant || !diagnosis.isClear || diagnosis.severity === 'Uncertain';
  const [previewUncertain, setPreviewUncertain] = useState(isNaturallyUncertain);

  useEffect(() => {
    setPreviewUncertain(!diagnosis.isPlant || !diagnosis.isClear || diagnosis.severity === 'Uncertain');
  }, [diagnosis]);

  const badge = getSeverityBadgeStyle(diagnosis.severity);

  return (
    <main className="flex-1 py-8">
      <div className="max-w-7xl mx-auto px-4 md:px-6 flex flex-col gap-8">
        {/* Contextual Back Bar & Report Actions */}
        <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={onBackToDetection}
              className="inline-flex items-center gap-1 font-label text-[14px] font-semibold text-light-primary hover:underline self-start cursor-pointer"
            >
              <ArrowLeft className="w-[18px] h-[18px]" aria-hidden="true" />
              <span>Back to Disease Detection</span>
            </button>
            <h1 className="font-headline text-[28px] leading-[34px] md:text-[36px] md:leading-[44px] tracking-[-0.25px] md:tracking-[-0.5px] font-bold text-light-on-background">
              Diagnostic Analysis Report
            </h1>
            <p className="font-mono text-[12px] leading-4 font-medium text-light-on-surface-variant tabular-nums">
              Report ID: {diagnosis.reportId} • Analyzed {diagnosis.analyzedDateLabel}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPreviewUncertain((prev) => !prev)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-md bg-light-surface-container-low text-light-on-surface border border-light-outline-variant font-label text-[14px] font-semibold hover:bg-light-surface-container transition-colors cursor-pointer whitespace-nowrap"
            >
              <HelpCircle className="w-[18px] h-[18px]" aria-hidden="true" />
              <span>{previewUncertain ? 'Hide Uncertain Banner' : 'Preview Uncertain State'}</span>
            </button>

            <button
              type="button"
              onClick={onAnalyzeAnother}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-md bg-light-primary text-light-on-primary font-label text-[14px] font-semibold shadow-sm hover:bg-light-on-primary-container transition-colors duration-150 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-[18px] h-[18px]" aria-hidden="true" />
              <span>Analyze Another Plant</span>
            </button>
          </div>
        </section>

        {/* Uncertain / Low-Confidence Fallback Banner */}
        {previewUncertain && (
          <div
            role="alert"
            className="flex items-start gap-4 p-6 rounded-xl bg-warning-container border border-warning/30 text-on-warning-container"
          >
            <ImageOff className="w-6 h-6 text-warning shrink-0 mt-0.5" aria-hidden="true" />
            <div className="flex flex-col gap-1">
              <h2 className="font-headline text-[18px] leading-6 font-semibold text-on-warning-container">
                Unable to identify disease reliably.
              </h2>
              <p className="text-[15px] leading-[23px] text-on-warning-container">
                {diagnosis.uncertainReason ||
                  'The uploaded leaf area lacks sufficient focus or lighting to distinguish between overlapping foliar conditions. Please capture a closer, well-lit photo of a single affected leaf against a plain background.'}
              </p>
            </div>
          </div>
        )}

        {/* Top Grid: Plant Information (4 cols) + Disease Information (8 cols) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Plant Information Card */}
          <article className="lg:col-span-4 h-full flex flex-col gap-4 p-6 rounded-xl bg-light-surface-container-lowest border border-light-outline-variant/70 shadow-sm">
            <header className="flex items-center justify-between gap-2">
              <h2 className="font-headline text-[18px] leading-6 font-semibold text-light-on-surface">
                Plant Information
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-light-primary-container text-light-on-primary-container font-label text-[12px] font-semibold">
                Specimen
              </span>
            </header>

            <div className="relative rounded-lg overflow-hidden border border-light-outline-variant/60 bg-light-surface-container-low">
              <img
                src={diagnosis.imageUrl}
                alt={`Analyzed ${diagnosis.plantName} specimen`}
                referrerPolicy="no-referrer"
                className="w-full h-52 object-cover"
              />
            </div>

            <dl className="flex flex-col gap-2 pt-1">
              <div className="flex items-baseline justify-between gap-2 py-1.5 border-b border-light-outline-variant/40">
                <dt className="text-[13px] text-light-on-surface-variant">Plant Name</dt>
                <dd className="font-label text-[14px] font-semibold text-light-on-surface">
                  {diagnosis.plantName}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-2 py-1.5 border-b border-light-outline-variant/40">
                <dt className="text-[13px] text-light-on-surface-variant">Plant Category</dt>
                <dd className="font-label text-[14px] font-semibold text-light-on-surface">
                  {diagnosis.plantCategory}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-2 py-1.5">
                <dt className="text-[13px] text-light-on-surface-variant">Scientific Name</dt>
                <dd className="font-mono text-[12px] font-medium text-light-on-surface italic">
                  {diagnosis.scientificName}
                </dd>
              </div>
            </dl>
          </article>

          {/* Disease Information Card */}
          <article className="lg:col-span-8 h-full flex flex-col justify-between gap-6 p-6 rounded-xl bg-light-surface-container-lowest border border-light-outline-variant/70 shadow-sm">
            <div className="flex flex-col gap-4">
              <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-light-outline-variant/50">
                <div className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-semibold text-light-on-surface-variant">
                    Predicted Disease
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-headline text-[28px] leading-[34px] tracking-[-0.25px] font-semibold text-light-on-surface">
                      {diagnosis.diseaseName}
                    </h2>
                    <span
                      role="status"
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full font-label text-[12px] font-semibold ${badge.containerClass}`}
                    >
                      {diagnosis.severity === 'Healthy' ? (
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                      )}
                      <span>{diagnosis.severityLabel}</span>
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-light-surface-container-low border border-light-outline-variant/60 flex flex-col sm:items-end shrink-0">
                  <span className="font-label text-[12px] font-semibold text-light-on-surface-variant">
                    Model Confidence
                  </span>
                  <span className="font-mono text-[22px] leading-7 font-semibold text-light-primary tabular-nums">
                    {diagnosis.confidence}%
                  </span>
                  <span className="text-[11px] leading-[14px] text-light-on-surface-variant">
                    Subjective AI estimate
                  </span>
                </div>
              </header>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-lg bg-light-surface-container-low">
                  <p className="font-label text-[12px] font-semibold text-light-on-surface-variant">
                    Disease Category
                  </p>
                  <p className="font-headline text-[18px] leading-6 font-semibold text-light-on-surface mt-1">
                    {diagnosis.diseaseCategory}
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-light-surface-container-low">
                  <p className="font-label text-[12px] font-semibold text-light-on-surface-variant">
                    Disease Status
                  </p>
                  <p className="font-headline text-[18px] leading-6 font-semibold text-light-on-surface mt-1">
                    {diagnosis.diseaseStatus}
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-light-surface-container-low">
                  <p className="font-label text-[12px] font-semibold text-light-on-surface-variant">
                    Likely Pathogen
                  </p>
                  <p className="font-mono text-[15px] leading-[23px] font-medium text-light-on-surface mt-1 italic">
                    {diagnosis.pathogen}
                  </p>
                </div>
              </div>

              {/* Disease Description */}
              <div className="flex flex-col gap-1">
                <h3 className="font-headline text-[18px] leading-6 font-semibold text-light-on-surface">
                  Disease Description
                </h3>
                <p className="text-[15px] leading-[23px] text-light-on-surface-variant text-pretty">
                  {diagnosis.description}
                </p>
              </div>
            </div>

            {/* AI vs Confirmed Diagnosis Notice */}
            <div
              role="alert"
              className="flex items-start gap-4 p-4 rounded-lg bg-light-surface-container-low border border-light-outline-variant text-light-on-surface"
            >
              <FlaskConical className="w-5 h-5 text-light-primary shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-[13px] leading-[19px] text-light-on-surface-variant">
                <strong>AI Prediction vs. Confirmed Diagnosis:</strong> This report reflects visual symptom matching by an AI model—not a scientifically calibrated probability or laboratory confirmation. Consult a local agricultural extension if crop loss is widespread.
              </p>
            </div>
          </article>
        </section>

        {/* Symptoms, Treatment & Prevention Grid */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {/* Symptoms Breakdown */}
          <article className="h-full flex flex-col gap-4 p-6 rounded-xl bg-light-surface-container-lowest border border-light-outline-variant/70 shadow-sm">
            <header className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-md bg-warning-container text-on-warning-container flex items-center justify-center shrink-0">
                <Eye className="w-5 h-5" aria-hidden="true" />
              </div>
              <h2 className="font-headline text-[18px] leading-6 font-semibold text-light-on-surface">
                Visible Symptoms
              </h2>
            </header>
            <ul className="flex flex-col gap-2 text-[15px] leading-[23px] text-light-on-surface-variant list-disc pl-5">
              {diagnosis.symptoms.map((sym, idx) => (
                <li key={idx}>
                  <strong className="text-light-on-surface">{sym.label}:</strong> {sym.detail}
                </li>
              ))}
            </ul>
          </article>

          {/* Treatment Recommendations */}
          <article className="h-full flex flex-col gap-4 p-6 rounded-xl bg-light-primary-container/35 border border-light-primary/25 shadow-sm">
            <header className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-md bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
                <Stethoscope className="w-5 h-5" aria-hidden="true" />
              </div>
              <h2 className="font-headline text-[18px] leading-6 font-semibold text-light-on-surface">
                Treatment Recommendations
              </h2>
            </header>
            <ul className="flex flex-col gap-2 text-[15px] leading-[23px] text-light-on-surface list-disc pl-5">
              {diagnosis.treatments.map((tr, idx) => (
                <li key={idx}>
                  <strong>{tr.label}:</strong> {tr.detail}
                </li>
              ))}
            </ul>
          </article>

          {/* Prevention Tips */}
          <article className="h-full flex flex-col gap-4 p-6 rounded-xl bg-light-surface-container-lowest border border-light-outline-variant/70 shadow-sm">
            <header className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-md bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center shrink-0">
                <Shield className="w-5 h-5" aria-hidden="true" />
              </div>
              <h2 className="font-headline text-[18px] leading-6 font-semibold text-light-on-surface">
                Prevention Tips
              </h2>
            </header>
            <ul className="flex flex-col gap-2 text-[15px] leading-[23px] text-light-on-surface-variant list-disc pl-5">
              {diagnosis.preventions.map((pr, idx) => (
                <li key={idx}>
                  <strong className="text-light-on-surface">{pr.label}:</strong> {pr.detail}
                </li>
              ))}
            </ul>
          </article>
        </section>
      </div>
    </main>
  );
};
