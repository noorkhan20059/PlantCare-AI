const PLACEHOLDER_KEYS = new Set([
  '',
  'MY_GEMINI_API_KEY',
  'your_api_key_here',
  'your_actual_gemini_api_key',
]);

const PLACEHOLDER_MODELS = new Set([
  '',
  'your_verified_vision_model',
]);

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

export interface ServerEnvStatus {
  geminiKeyDetected: boolean;
  modelConfigured: boolean;
  configuredModel: string;
  serverRuntime: 'nodejs';
  environment: string;
}

/**
 * Reads and validates server-side Gemini environment variables at runtime.
 * Never call this from browser/client components.
 */
export function getGeminiApiKey(): string | null {
  if (typeof window !== 'undefined') {
    throw new Error('getGeminiApiKey must only be called on the server.');
  }

  const raw = process.env.GEMINI_API_KEY?.trim() ?? '';
  if (!raw || PLACEHOLDER_KEYS.has(raw)) {
    return null;
  }
  return raw;
}

export function getConfiguredGeminiModel(): string {
  const primary = process.env.GEMINI_MODEL?.trim() ?? '';
  if (primary && !PLACEHOLDER_MODELS.has(primary)) {
    return primary;
  }
  const legacyPrimary = process.env.GEMINI_PRIMARY_MODEL?.trim() ?? '';
  if (legacyPrimary && !PLACEHOLDER_MODELS.has(legacyPrimary)) {
    return legacyPrimary;
  }
  return DEFAULT_GEMINI_MODEL;
}

export function getGeminiModelCandidates(): string[] {
  const configured = getConfiguredGeminiModel();
  const fallback = process.env.GEMINI_FALLBACK_MODEL?.trim() ?? '';
  const candidates = [
    configured,
    DEFAULT_GEMINI_MODEL,
    fallback,
    'gemini-3.1-flash-lite-preview',
    'gemini-3.5-flash',
  ].filter((m) => Boolean(m && !PLACEHOLDER_MODELS.has(m)));

  return Array.from(new Set(candidates));
}

export function getServerEnvStatus(): ServerEnvStatus {
  const key = getGeminiApiKey();
  const rawModel = process.env.GEMINI_MODEL?.trim() ?? '';
  return {
    geminiKeyDetected: Boolean(key),
    modelConfigured: Boolean(rawModel && !PLACEHOLDER_MODELS.has(rawModel)),
    configuredModel: getConfiguredGeminiModel(),
    serverRuntime: 'nodejs',
    environment: process.env.VERCEL_ENV || process.env.NODE_ENV || 'development',
  };
}
