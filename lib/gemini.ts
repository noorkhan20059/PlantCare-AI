import { GoogleGenAI, Type } from '@google/genai';
import {
  getGeminiApiKey,
  getGeminiModelCandidates,
  getServerEnvStatus,
} from './env.js';

export const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
export const MAX_BASE64_LENGTH = 14 * 1024 * 1024; // ~10 MB binary

export type GeminiErrorCode =
  | 'MISSING_GEMINI_API_KEY'
  | 'CONFIGURATION_ERROR'
  | 'INVALID_IMAGE'
  | 'IMAGE_TOO_LARGE'
  | 'GEMINI_AUTH_ERROR'
  | 'GEMINI_MODEL_ERROR'
  | 'GEMINI_RATE_LIMIT'
  | 'GEMINI_SERVICE_UNAVAILABLE'
  | 'GEMINI_TIMEOUT'
  | 'INVALID_AI_RESPONSE'
  | 'INTERNAL_SERVER_ERROR';

export class GeminiServiceError extends Error {
  status: number;
  code: GeminiErrorCode;

  constructor(status: number, code: GeminiErrorCode, message: string) {
    super(message);
    this.name = 'GeminiServiceError';
    this.status = status;
    this.code = code;
  }
}

export interface NormalizedDiagnosis {
  isPlant: boolean;
  isClear: boolean;
  uncertainReason: string;
  plantName: string;
  plantCategory: string;
  scientificName: string;
  diseaseName: string;
  severity: 'Healthy' | 'Mild' | 'Moderate' | 'Severe' | 'Uncertain';
  severityLabel: string;
  confidence: number;
  diseaseCategory: string;
  diseaseStatus: string;
  pathogen: string;
  description: string;
  symptoms: Array<{ label: string; detail: string }>;
  treatments: Array<{ label: string; detail: string }>;
  preventions: Array<{ label: string; detail: string }>;
}

const DIAGNOSIS_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    isPlant: {
      type: Type.BOOLEAN,
      description: 'True if the image clearly shows plant foliage, stems, flowers, or crops. False for non-plant subjects.',
    },
    isClear: {
      type: Type.BOOLEAN,
      description: 'True if lighting and focus are sufficient to evaluate plant health. False if too blurry, dark, or distant.',
    },
    uncertainReason: {
      type: Type.STRING,
      description: 'If isPlant or isClear is false, or confidence is under 55, explain clearly why reliable identification failed and how to retake the photo.',
    },
    plantName: {
      type: Type.STRING,
      description: 'Common name of the plant (e.g., Tomato, Sweet Basil, Rose, Unknown Plant).',
    },
    plantCategory: {
      type: Type.STRING,
      description: 'Horticultural category (e.g., Vegetable Crop, Culinary Herb, Ornamental Shrub, Houseplant).',
    },
    scientificName: {
      type: Type.STRING,
      description: 'Botanical Latin binomial name (e.g., Solanum lycopersicum, Ocimum basilicum).',
    },
    diseaseName: {
      type: Type.STRING,
      description: 'Predicted condition name (e.g., Early Blight, Powdery Mildew, Healthy Foliage, Nitrogen Deficiency).',
    },
    severity: {
      type: Type.STRING,
      enum: ['Healthy', 'Mild', 'Moderate', 'Severe', 'Uncertain'],
      description: 'Overall severity classification.',
    },
    severityLabel: {
      type: Type.STRING,
      description: 'Human-readable severity badge label (e.g., Moderate Severity, Healthy Plant, Mild Symptoms, Severe Infection, Uncertain Specimen).',
    },
    confidence: {
      type: Type.INTEGER,
      description: 'Subjective visual match confidence score from 0 to 100.',
    },
    diseaseCategory: {
      type: Type.STRING,
      description: 'Category such as Fungal Disease, Bacterial Disease, Viral Disease, Pest Damage, Non-Infectious, Healthy Specimen, or Unclear Specimen.',
    },
    diseaseStatus: {
      type: Type.STRING,
      description: 'Recommended action posture (e.g., Early Intervention, Routine Care, Urgent Isolation, Retake Photo).',
    },
    pathogen: {
      type: Type.STRING,
      description: 'Likely causal agent or organism (e.g., Alternaria solani, None detected, Abiotic / Nutrient).',
    },
    description: {
      type: Type.STRING,
      description: 'Concise 2-3 sentence scientific explanation of the condition, likely causes, and how it spreads, or confirmation of healthy foliage.',
    },
    symptoms: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING, description: 'Short 1-3 word symptom aspect (e.g., Spots & Lesions, Yellowing, Leaf Damage).' },
          detail: { type: Type.STRING, description: 'Clear observational detail visible in the uploaded photo.' },
        },
        required: ['label', 'detail'],
      },
    },
    treatments: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING, description: 'Short step label (e.g., Immediate Actions, Biological Option, Chemical Option, Safety Precautions).' },
          detail: { type: Type.STRING, description: 'Practical, safe treatment instruction.' },
        },
        required: ['label', 'detail'],
      },
    },
    preventions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING, description: 'Short category label (e.g., Watering, Soil Management, Sunlight, Air Circulation, Plant Hygiene).' },
          detail: { type: Type.STRING, description: 'Concrete preventive horticulture advice.' },
        },
        required: ['label', 'detail'],
      },
    },
  },
  required: [
    'isPlant',
    'isClear',
    'uncertainReason',
    'plantName',
    'plantCategory',
    'scientificName',
    'diseaseName',
    'severity',
    'severityLabel',
    'confidence',
    'diseaseCategory',
    'diseaseStatus',
    'pathogen',
    'description',
    'symptoms',
    'treatments',
    'preventions',
  ],
};

function requireApiKey(): string {
  const key = getGeminiApiKey();
  if (!key) {
    throw new GeminiServiceError(
      500,
      'MISSING_GEMINI_API_KEY',
      'Gemini API key is not configured for this deployment.',
    );
  }
  return key;
}

export function getGeminiClient(): GoogleGenAI {
  return new GoogleGenAI({ apiKey: requireApiKey() });
}

function getConfiguredModels(): string[] {
  return getGeminiModelCandidates();
}

export async function getHealthDiagnostic(runConnectivityCheck = false) {
  const envStatus = getServerEnvStatus();
  let clientInitialized = false;
  let connectivityStatus: 'skipped' | 'ok' | 'failed' = 'skipped';

  if (envStatus.geminiKeyDetected) {
    try {
      const ai = getGeminiClient();
      clientInitialized = true;
      if (runConnectivityCheck) {
        const modelInfo = await ai.models.get({ model: envStatus.configuredModel });
        connectivityStatus = modelInfo?.name ? 'ok' : 'failed';
      }
    } catch {
      connectivityStatus = runConnectivityCheck ? 'failed' : 'skipped';
    }
  }

  return {
    status: envStatus.geminiKeyDetected ? 'configured' : 'misconfigured',
    geminiKeyDetected: envStatus.geminiKeyDetected,
    modelConfigured: envStatus.modelConfigured,
    configuredModel: envStatus.configuredModel,
    clientInitialized,
    connectivityStatus,
    serverRuntime: envStatus.serverRuntime,
    environment: envStatus.environment,
  };
}

export function mapGeminiError(err: unknown): GeminiServiceError {
  if (err instanceof GeminiServiceError) {
    return err;
  }

  const msg = err instanceof Error ? err.message : String(err);
  const lower = msg.toLowerCase();

  if (lower.includes('401') || lower.includes('unauthenticated') || lower.includes('api_key_invalid') || lower.includes('api key not valid')) {
    return new GeminiServiceError(
      401,
      'GEMINI_AUTH_ERROR',
      'Invalid Gemini API credentials. Please verify GEMINI_API_KEY in your environment variables.',
    );
  }
  if (lower.includes('403') || lower.includes('permission_denied')) {
    return new GeminiServiceError(
      403,
      'GEMINI_AUTH_ERROR',
      'Gemini API access or permission denied. Check API key permissions and quota status.',
    );
  }
  if (lower.includes('404') || lower.includes('not_found') || lower.includes('no longer available')) {
    return new GeminiServiceError(
      404,
      'GEMINI_MODEL_ERROR',
      'Configured Gemini vision model is unavailable. Verify GEMINI_MODEL in your environment variables.',
    );
  }
  if (lower.includes('413') || lower.includes('payload too large')) {
    return new GeminiServiceError(
      413,
      'IMAGE_TOO_LARGE',
      'Image payload is too large for processing. Please upload a smaller image under 10 MB.',
    );
  }
  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('rate limit') || lower.includes('quota')) {
    return new GeminiServiceError(
      429,
      'GEMINI_RATE_LIMIT',
      'Gemini API rate limit exceeded. Please wait a moment and retry.',
    );
  }
  if (lower.includes('504') || lower.includes('timeout') || lower.includes('timed out') || lower.includes('abort')) {
    return new GeminiServiceError(
      504,
      'GEMINI_TIMEOUT',
      'The AI analysis request timed out. Please retry with a clear photo.',
    );
  }
  if (lower.includes('503') || lower.includes('unavailable') || lower.includes('overloaded') || lower.includes('high demand')) {
    return new GeminiServiceError(
      503,
      'GEMINI_SERVICE_UNAVAILABLE',
      'Plant analysis service is temporarily unavailable due to high demand. Please retry shortly.',
    );
  }

  return new GeminiServiceError(
    500,
    'INTERNAL_SERVER_ERROR',
    process.env.NODE_ENV === 'development'
      ? msg || 'Unexpected error during Gemini analysis.'
      : 'Plant analysis failed due to an internal server error.',
  );
}

function isRetryableError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    msg.includes('503') ||
    msg.includes('429') ||
    msg.includes('resource_exhausted') ||
    msg.includes('high demand') ||
    msg.includes('overloaded') ||
    msg.includes('unavailable') ||
    msg.includes('econnreset') ||
    msg.includes('etimedout')
  );
}

function normalizeDiagnosis(raw: Record<string, unknown>): NormalizedDiagnosis {
  const validSeverities = new Set(['Healthy', 'Mild', 'Moderate', 'Severe', 'Uncertain']);
  const severity =
    typeof raw.severity === 'string' && validSeverities.has(raw.severity)
      ? (raw.severity as NormalizedDiagnosis['severity'])
      : 'Uncertain';

  const toTips = (val: unknown) =>
    Array.isArray(val)
      ? val
          .filter(
            (item): item is { label: string; detail: string } =>
              Boolean(
                item &&
                  typeof item === 'object' &&
                  typeof (item as { label?: unknown }).label === 'string' &&
                  typeof (item as { detail?: unknown }).detail === 'string',
              ),
          )
          .slice(0, 5)
      : [];

  const confidenceNum = typeof raw.confidence === 'number' ? raw.confidence : Number(raw.confidence) || 0;

  return {
    isPlant: Boolean(raw.isPlant),
    isClear: Boolean(raw.isClear),
    uncertainReason: typeof raw.uncertainReason === 'string' ? raw.uncertainReason : '',
    plantName: typeof raw.plantName === 'string' && raw.plantName.trim() ? raw.plantName.trim() : 'Unknown Specimen',
    plantCategory: typeof raw.plantCategory === 'string' && raw.plantCategory.trim() ? raw.plantCategory.trim() : 'Botanical Sample',
    scientificName: typeof raw.scientificName === 'string' && raw.scientificName.trim() ? raw.scientificName.trim() : 'Species undetermined',
    diseaseName: typeof raw.diseaseName === 'string' && raw.diseaseName.trim() ? raw.diseaseName.trim() : 'Unclassified Condition',
    severity,
    severityLabel: typeof raw.severityLabel === 'string' && raw.severityLabel.trim() ? raw.severityLabel.trim() : `${severity} Severity`,
    confidence: Math.max(0, Math.min(100, Math.round(confidenceNum))),
    diseaseCategory: typeof raw.diseaseCategory === 'string' && raw.diseaseCategory.trim() ? raw.diseaseCategory.trim() : 'Screening Result',
    diseaseStatus: typeof raw.diseaseStatus === 'string' && raw.diseaseStatus.trim() ? raw.diseaseStatus.trim() : 'Inspection Needed',
    pathogen: typeof raw.pathogen === 'string' && raw.pathogen.trim() ? raw.pathogen.trim() : 'Undetermined',
    description: typeof raw.description === 'string' ? raw.description.trim() : '',
    symptoms: toTips(raw.symptoms),
    treatments: toTips(raw.treatments),
    preventions: toTips(raw.preventions),
  };
}

export function prepareImageInput(imageBase64: unknown, mimeType: unknown): { cleanBase64: string; mimeType: string } {
  if (typeof imageBase64 !== 'string' || !imageBase64.trim()) {
    throw new GeminiServiceError(400, 'INVALID_IMAGE', 'Missing image data for analysis.');
  }

  let detectedMime = typeof mimeType === 'string' ? mimeType.trim().toLowerCase() : '';
  const dataUrlMatch = imageBase64.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,/);
  if (dataUrlMatch && !detectedMime) {
    detectedMime = dataUrlMatch[1].toLowerCase();
  }

  if (detectedMime === 'image/jpg') {
    detectedMime = 'image/jpeg';
  }

  if (!ALLOWED_MIME_TYPES.has(detectedMime)) {
    throw new GeminiServiceError(
      400,
      'INVALID_IMAGE',
      'Unsupported image format. Please upload a JPG, JPEG, PNG, or WEBP image.',
    );
  }

  const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '').trim();
  if (!cleanBase64 || cleanBase64.length < 32) {
    throw new GeminiServiceError(400, 'INVALID_IMAGE', 'Uploaded image data is empty or corrupted.');
  }

  if (cleanBase64.length > MAX_BASE64_LENGTH) {
    throw new GeminiServiceError(413, 'IMAGE_TOO_LARGE', 'Image exceeds the 10 MB limit after encoding.');
  }

  return { cleanBase64, mimeType: detectedMime };
}

function safeParseJson(rawText: string): Record<string, unknown> {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    const parsed = JSON.parse(cleaned);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Parsed JSON is not an object.');
    }
    return parsed as Record<string, unknown>;
  } catch {
    throw new GeminiServiceError(
      502,
      'INVALID_AI_RESPONSE',
      'Gemini returned an invalid JSON diagnosis format. Please retry.',
    );
  }
}

export async function analyzePlantImage(
  imageBase64: unknown,
  mimeType: unknown,
): Promise<{ diagnosis: NormalizedDiagnosis; modelUsed: string }> {
  const startTime = Date.now();
  const { cleanBase64, mimeType: normalizedMime } = prepareImageInput(imageBase64, mimeType);
  const approxBytes = Math.round((cleanBase64.length * 3) / 4);
  console.log(`[PlantCare API] Request prepared: mime=${normalizedMime}, bytes=${approxBytes}`);

  const ai = getGeminiClient();
  const models = getConfiguredModels();

  let lastError: unknown = null;

  for (const model of models) {
    const maxAttempts = 2;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        console.log(`[PlantCare API] Gemini request started: model=${model}, attempt=${attempt + 1}`);
        const response = await ai.models.generateContent({
          model,
          contents: [
            {
              inlineData: {
                mimeType: normalizedMime,
                data: cleanBase64,
              },
            },
            {
              text: 'Inspect this exact uploaded image and return a complete botanical disease diagnosis, observed symptoms, treatment solution, and prevention report in JSON.',
            },
          ],
          config: {
            systemInstruction:
              'You are PlantCare AI, a senior plant pathologist and horticultural diagnostician. ' +
              'Inspect the exact uploaded image carefully. First verify whether the photo depicts a plant/leaf/stem/flower/crop and whether focus and lighting are sufficient. ' +
              'If it is not a plant, set isPlant to false, severity to "Uncertain", confidence below 35, and explain clearly in uncertainReason. ' +
              'If it is too blurry or dark to judge reliably, set isClear to false, severity to "Uncertain", confidence below 50, and explain in uncertainReason. ' +
              'If the plant is healthy with no visible disease symptoms, set severity to "Healthy", diseaseName to "Healthy Foliage", pathogen to "None detected", and note that no obvious disease symptoms are visible. ' +
              'Describe only symptoms actually visible in the photo (spots, yellowing, brown patches, lesions, damage). Include immediate actions, biological and chemical treatment options with safety precautions, and prevention (watering, soil, sunlight, air circulation, hygiene).',
            responseMimeType: 'application/json',
            responseSchema: DIAGNOSIS_SCHEMA,
            temperature: 0.2,
          },
        });

        console.log(`[PlantCare API] Gemini response received: model=${model}`);
        const rawText = response.text?.trim();
        if (!rawText) {
          throw new GeminiServiceError(502, 'INVALID_AI_RESPONSE', 'Gemini returned an empty response.');
        }

        const parsed = safeParseJson(rawText);
        const diagnosis = normalizeDiagnosis(parsed);
        console.log(`[PlantCare API] Parsing completed in ${Date.now() - startTime}ms (model=${model})`);
        return {
          diagnosis,
          modelUsed: model,
        };
      } catch (err: unknown) {
        lastError = err;
        const mapped = mapGeminiError(err);
        console.warn(`[PlantCare API] Attempt failed: model=${model}, status=${mapped.status}, code=${mapped.code}`);
        if (
          mapped.code === 'MISSING_GEMINI_API_KEY' ||
          mapped.code === 'CONFIGURATION_ERROR' ||
          mapped.code === 'GEMINI_AUTH_ERROR' ||
          mapped.code === 'INVALID_IMAGE' ||
          mapped.code === 'IMAGE_TOO_LARGE'
        ) {
          throw mapped;
        }
        if (mapped.code === 'GEMINI_MODEL_ERROR') {
          break;
        }
        if (isRetryableError(err) && attempt < maxAttempts - 1) {
          const delay = 800 * Math.pow(2, attempt) + Math.random() * 400;
          await new Promise((resolve) => setTimeout(resolve, delay));
          continue;
        }
        break;
      }
    }
  }

  throw mapGeminiError(lastError);
}

export async function chatWithPlantAssistant(params: {
  messages: Array<{ role: 'user' | 'assistant'; text: string }>;
  language?: string;
  activePlantContext?: string;
}): Promise<string> {
  const ai = getGeminiClient();
  const models = getConfiguredModels();

  const langInstruction =
    params.language === 'ur'
      ? 'Respond in natural, clear Urdu script (اردو). Keep botanical or chemical product terms easy to understand.'
      : 'Respond in clear, friendly English unless the user explicitly writes in Urdu, in which case reply in Urdu.';

  const contextNote =
    params.activePlantContext && typeof params.activePlantContext === 'string'
      ? ` Current scan context on screen: ${params.activePlantContext}`
      : '';

  const contents = params.messages.slice(-10).map((m) => ({
    role: m.role === 'user' ? 'user' : 'model',
    parts: [{ text: m.text }],
  }));

  let lastError: unknown = null;

  for (const model of models) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction:
            'You are PlantCare Assistant, a helpful bilingual (English & Urdu) plant care and plant pathology expert. ' +
            'Give practical, safe, concise guidance (2-4 sentences or short bullet points) on leaf diseases, watering, soil, pruning, and organic or safe treatments. ' +
            'Remind users when needed that visual guidance complements—not replaces—lab pathology. ' +
            langInstruction +
            contextNote,
          temperature: 0.4,
        },
      });

      const reply = response.text?.trim();
      if (reply) {
        return reply;
      }
    } catch (err) {
      lastError = err;
      const mapped = mapGeminiError(err);
      if (
        mapped.code === 'MISSING_GEMINI_API_KEY' ||
        mapped.code === 'CONFIGURATION_ERROR' ||
        mapped.code === 'GEMINI_AUTH_ERROR'
      ) {
        throw mapped;
      }
    }
  }

  throw mapGeminiError(lastError);
}
