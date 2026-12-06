import type { VercelReq, VercelRes } from '../../lib/auth';
import { z } from 'zod';
import { MailEngine, TemplateRegistry, type Env } from '@mail-engine/core';
import { ResendProvider } from '@mail-engine/provider-resend';
import { BrevoProvider } from '@mail-engine/provider-brevo';
import { SMTPProvider } from '@mail-engine/provider-smtp';
import { authenticate } from '../../lib/auth';
import { rateLimit, getClientIP } from '../../lib/rate-limit';

const sendSchema = z.object({
  template: z.string().min(1, 'Template is required'),
  to: z.string().email('Invalid recipient email'),
  replyTo: z.string().email().optional(),
  variables: z.record(z.unknown()).optional().default({}),
});

const MAX_REQUEST_SIZE = 1024 * 1024; // 1MB

/**
 * POST /api/v1/emails/send
 * Send a templated email.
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

  // Rate limit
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

  // Authenticate
  authenticate(req, res, async () => {
    // Check content length
    const contentLength = parseInt(String(req.headers['content-length'] ?? '0'), 10);
    if (contentLength > MAX_REQUEST_SIZE) {
      res.status(413).json({ error: 'Request entity too large' });
      return;
    }

    // Validate body
    const parseResult = sendSchema.safeParse(req.body);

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

    const { template, to, replyTo, variables } = parseResult.data;

    try {
      const env = createEngineEnv();
      let provider;

      switch (env.MAIL_PROVIDER) {
        case 'resend':
          provider = new ResendProvider(env.RESEND_API_KEY!, env.MAIL_FROM!);
          break;
        case 'brevo':
          provider = new BrevoProvider(env.BREVO_API_KEY!, env.MAIL_FROM!);
          break;
        case 'smtp':
          provider = new SMTPProvider(
            {
              host: env.SMTP_HOST!,
              port: parseInt(env.SMTP_PORT ?? '587', 10),
              user: env.SMTP_USER!,
              password: env.SMTP_PASSWORD!,
              secure: env.SMTP_SECURE === 'true',
            },
            env.MAIL_FROM!
          );
          break;
        default:
          throw new Error(`Unsupported provider: ${env.MAIL_PROVIDER}`);
      }

      if (!provider) {
        throw new Error('Provider not initialized');
      }

      const templateRegistry = new TemplateRegistry();
      const engine = new MailEngine(provider, templateRegistry, env as Env);

      const result = await engine.sendTemplated({
        template,
        to,
        replyTo,
        variables,
      });

      // Never report as "delivered" just because provider accepted it
      const status = result.status === 'accepted' ? 'accepted' : result.status;

      res.status(200).json({
        success: true,
        status,
        messageId: result.messageId,
        message: result.message,
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Internal server error';
      res.status(500).json({
        success: false,
        error: errorMessage,
      });
    }
  });
}

function createEngineEnv(): Record<string, string | undefined> {
  return {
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
    RATE_LIMIT_WINDOW_MS: process.env.RATE_LIMIT_WINDOW_MS,
    RATE_LIMIT_MAX_REQUESTS: process.env.RATE_LIMIT_MAX_REQUESTS,
  };
}
