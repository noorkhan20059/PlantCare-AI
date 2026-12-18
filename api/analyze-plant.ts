import { analyzePlantImage, mapGeminiError } from '../lib/gemini';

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
    const { imageBase64, mimeType, requestId, imageHash } = req.body ?? {};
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
    res.status(mapped.status).json({
      success: false,
      error: {
        code: mapped.code,
        message: mapped.message,
      },
    });
  }
}
