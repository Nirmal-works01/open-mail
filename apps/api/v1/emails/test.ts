import type { VercelReq, VercelRes } from '../../../lib/auth';
import { z } from 'zod';
import { createMailEngine } from '@mail-engine/core';
import { authenticate } from '../../../lib/auth';
import { rateLimit, getClientIP } from '../../../lib/rate-limit';

const testSchema = z.object({
  to: z.string().email('Invalid recipient email'),
  template: z.string().optional().default('welcome'),
});

/**
 * POST /api/v1/emails/test
 * Send a test email to verify configuration.
 * Requires Bearer API key authentication.
 */
export default async function handler(
  req: VercelReq,
  res: VercelRes
): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const ip = getClientIP(req);
  const limit = rateLimit(
    ip,
    parseInt(process.env.RATE_LIMIT_MAX_REQUESTS ?? '100', 10),
    parseInt(process.env.RATE_LIMIT_WINDOW_MS ?? '60000', 10)
  );

  res.setHeader('X-RateLimit-Limit', String(process.env.RATE_LIMIT_MAX_REQUESTS ?? '100'));
  res.setHeader('X-RateLimit-Remaining', String(limit.remaining));
  res.setHeader('X-RateLimit-Reset', String(limit.resetTime));

  if (!limit.allowed) {
    res.status(429).json({ error: 'Too many requests. Please try again later.' });
    return;
  }

  authenticate(req, res, async () => {
    const parseResult = testSchema.safeParse(req.body);

    if (!parseResult.success) {
      res.status(400).json({
        error: 'Validation failed',
        details: parseResult.error.issues.map((i) => ({
          field: i.path.join('.'),
          message: i.message,
        })),
      });
      return;
    }

    const { to, template } = parseResult.data;

    try {
      const engine = createMailEngine(
        undefined as any,
        undefined as any,
        {
          MAIL_PROVIDER: process.env.MAIL_PROVIDER,
          RESEND_API_KEY: process.env.RESEND_API_KEY,
          BREVO_API_KEY: process.env.BREVO_API_KEY,
          SMTP_HOST: process.env.SMTP_HOST,
          SMTP_PORT: process.env.SMTP_PORT,
          SMTP_USER: process.env.SMTP_USER,
          SMTP_PASSWORD: process.env.SMTP_PASSWORD,
          SMTP_SECURE: process.env.SMTP_SECURE,
          MAIL_FROM: process.env.MAIL_FROM,
          MAIL_REPLY_TO: process.env.MAIL_REPLY_TO,
          MAIL_ENGINE_API_KEY: process.env.MAIL_ENGINE_API_KEY,
          APP_NAME: process.env.APP_NAME,
          APP_URL: process.env.APP_URL,
          ADMIN_EMAIL: process.env.ADMIN_EMAIL,
        }
      );

      const result = await engine.sendTemplated({
        template,
        to,
        variables: {
          name: 'Test User',
          company_name: process.env.APP_NAME || 'Mail Engine',
          support_email: process.env.MAIL_REPLY_TO || process.env.MAIL_FROM,
          app_url: process.env.APP_URL || '#',
        },
      });

      res.status(200).json({
        success: true,
        status: result.status,
        messageId: result.messageId,
        message: result.message,
      });
    } catch (err) {
      res.status(500).json({
        success: false,
        error: err instanceof Error ? err.message : 'Internal server error',
      });
    }
  });
}
