import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  analyzePlantImage,
  chatWithPlantAssistant,
  GeminiServiceError,
  getHealthDiagnostic,
  mapGeminiError,
} from './lib/gemini.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

async function handleAnalyzeRequest(req: express.Request, res: express.Response) {
  try {
    const { imageBase64, mimeType, requestId, imageHash } = req.body ?? {};
    const { diagnosis, modelUsed } = await analyzePlantImage(imageBase64, mimeType);

    res.json({
      success: true,
      diagnosis,
      modelUsed,
      requestId: requestId || `req-${Date.now()}`,
      imageHash: imageHash || 'hash_unknown',
    });
  } catch (err) {
    const mapped: GeminiServiceError = mapGeminiError(err);
    if (process.env.NODE_ENV !== 'production') {
      console.error(`[PlantCare API Error] ${mapped.status} (${mapped.code}): ${mapped.message}`);
    }
    res.status(mapped.status).json({
      success: false,
      error: {
        code: mapped.code,
        message: mapped.message,
      },
    });
  }
}

async function handleChatRequest(req: express.Request, res: express.Response) {
  try {
    const { messages, language, activePlantContext } = req.body ?? {};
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

    res.json({ success: true, reply });
  } catch (err) {
    const mapped = mapGeminiError(err);
    if (process.env.NODE_ENV !== 'production') {
      console.error(`[PlantCare Chat Error] ${mapped.status} (${mapped.code}): ${mapped.message}`);
    }
    res.status(mapped.status).json({
      success: false,
      error: {
        code: mapped.code,
        message: mapped.message,
      },
    });
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16mb' }));

  app.get('/api/health', async (req, res) => {
    const wantsConnectivity = req.query.check === 'connectivity';
    const expectedToken = process.env.HEALTH_CHECK_TOKEN?.trim();
    const providedToken =
      typeof req.headers['x-health-token'] === 'string' ? req.headers['x-health-token'].trim() : '';
    const isAuthorized =
      process.env.NODE_ENV !== 'production' || Boolean(expectedToken && providedToken === expectedToken);

    const diagnostic = await getHealthDiagnostic(wantsConnectivity && isAuthorized);
    res.status(diagnostic.geminiKeyDetected ? 200 : 500).json(diagnostic);
  });

  app.post('/api/analyze-plant', handleAnalyzeRequest);
  app.post('/api/detect', handleAnalyzeRequest);
  app.post('/api/chat', handleChatRequest);

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, () => {
    console.log(`PlantCare AI server running on http://localhost:${PORT}`);
  });
}

startServer();
