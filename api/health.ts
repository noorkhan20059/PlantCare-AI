import { getHealthDiagnostic } from '../lib/gemini.js';

interface VercelRequest {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
  headers?: Record<string, string | string[] | undefined>;
}

interface VercelResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.status(405).json({
      success: false,
      error: { code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed. Use GET.' },
    });
    return;
  }

  const wantsConnectivity = req.query?.check === 'connectivity';
  const expectedToken = process.env.HEALTH_CHECK_TOKEN?.trim();
  const providedToken =
    typeof req.headers?.['x-health-token'] === 'string' ? req.headers['x-health-token'].trim() : '';
  const isAuthorizedForConnectivity =
    process.env.NODE_ENV !== 'production' || Boolean(expectedToken && providedToken === expectedToken);

  const diagnostic = await getHealthDiagnostic(wantsConnectivity && isAuthorizedForConnectivity);
  res.status(diagnostic.geminiKeyDetected ? 200 : 500).json(diagnostic);
}
