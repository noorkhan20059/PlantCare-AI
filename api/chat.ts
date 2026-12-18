import { chatWithPlantAssistant, mapGeminiError } from '../lib/gemini.js';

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
    const rawBody =
      typeof req.body === 'string' ? (JSON.parse(req.body) as Record<string, unknown>) : req.body ?? {};
    const { messages, language, activePlantContext } = rawBody;
    if (!Array.isArray(messages) || messages.length === 0) {
      res.status(400).json({
        success: false,
        error: { code: 'INVALID_REQUEST', message: 'Please enter a message before sending.' },
      });
      return;
    }

    const validMessages = messages.filter(
      (m: unknown): m is { role: 'user' | 'assistant'; text: string } =>
        Boolean(m && typeof m === 'object' && 'text' in m && typeof (m as { text: unknown }).text === 'string'),
    );

    if (validMessages.length === 0) {
      res.status(400).json({
        success: false,
        error: { code: 'INVALID_REQUEST', message: 'No valid messages provided.' },
      });
      return;
    }

    const reply = await chatWithPlantAssistant({
      messages: validMessages,
      language: typeof language === 'string' ? language : undefined,
      activePlantContext: typeof activePlantContext === 'string' ? activePlantContext : undefined,
    });

    res.status(200).json({ success: true, reply });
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
