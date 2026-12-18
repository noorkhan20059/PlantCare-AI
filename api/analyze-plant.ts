import { analyzePlantImage, mapGeminiError } from '../lib/gemini.js';

interface VercelRequest {
  method?: string;
  body?: Record<string, unknown>;
}

interface VercelResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({
      success: false,
      error: { code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed. Use POST.' },
    });
    return;
  }

  try {
    console.log('[PlantCare API] Request received: /api/detect');
    const rawBody =
      typeof req.body === 'string' ? (JSON.parse(req.body) as Record<string, unknown>) : req.body ?? {};
    const { imageBase64, mimeType, requestId, imageHash } = rawBody;
    const { diagnosis, modelUsed } = await analyzePlantImage(imageBase64, mimeType);

    res.status(200).json({
      success: true,
      diagnosis,
      modelUsed,
      requestId: typeof requestId === 'string' && requestId ? requestId : `req-${Date.now()}`,
      imageHash: typeof imageHash === 'string' && imageHash ? imageHash : 'hash_unknown',
    });
  } catch (err) {
    const mapped = mapGeminiError(err);
    console.error(`[PlantCare API] Error status=${mapped.status} code=${mapped.code}: ${mapped.message}`);
    res.status(mapped.status).json({
      success: false,
      error: {
        code: mapped.code,
        message: mapped.message,
      },
    });
  }
}
