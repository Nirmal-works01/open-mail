import type { VercelReq, VercelRes } from '../lib/auth';
import { authenticate } from '../lib/auth';

/**
 * GET /api/v1/usage
 * Usage and sending status endpoint.
 * NOTE: First release does not store persistent analytics.
 * Provider logs are the authoritative source of delivery records.
 * Requires Bearer API key authentication.
 */
export default function handler(req: VercelReq, res: VercelRes): void {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  authenticate(req, res, () => {
    res.status(200).json({
      success: true,
      period: '24h',
      sent: 0,
      accepted: 0,
      bounced: 0,
      complained: 0,
      failed: 0,
      note: 'Persistent usage analytics not implemented in v1. Check your provider dashboard for authoritative delivery records.',
    });
  });
}
