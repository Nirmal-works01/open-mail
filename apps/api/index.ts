import type { VercelReq, VercelRes } from '../lib/auth';

/**
 * GET /api/health
 * Health check endpoint - no authentication required.
 */
export default function handler(_req: VercelReq, res: VercelRes): void {
  res.status(200).json({
    status: 'ok',
    service: 'mail-engine-api',
    timestamp: new Date().toISOString(),
    provider: process.env.MAIL_PROVIDER ?? 'not configured',
  });
}
