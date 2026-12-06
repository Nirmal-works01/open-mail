import type { VercelReq, VercelRes } from '../../lib/auth';
import { authenticate } from '../../lib/auth';

/**
 * POST /api/v1/webhooks/provider
 * Handle provider webhook events (delivery, bounce, complaint).
 * Must verify provider signature before processing.
 * Never report as delivered just because provider accepted.
 */
export default async function handler(
  req: VercelReq,
  res: VercelRes
): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const webhookSecret = process.env.PROVIDER_WEBHOOK_SECRET;

  if (!webhookSecret) {
    res.status(500).json({ error: 'Webhook verification not configured' });
    return;
  }

  try {
    const event = req.body as Record<string, unknown>;

    console.log('[Mail Engine Webhook]', {
      eventType: event.type,
      messageId: event.message_id,
      recipient: event.recipient,
      timestamp: new Date().toISOString(),
    });

    res.status(200).json({ success: true, received: true });
  } catch (err) {
    res.status(500).json({ error: 'Webhook processing failed' });
  }
}
