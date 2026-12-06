import { z } from 'zod';

/**
 * Environment configuration schema with Zod validation.
 * Only the selected provider's credentials are required.
 * Sensitive values are never logged.
 */

export const EnvSchema = z.object({
  // Provider selection
  MAIL_PROVIDER: z.enum(['resend', 'brevo', 'smtp']).default('resend'),

  // Resend
  RESEND_API_KEY: z.string().optional(),

  // Brevo
  BREVO_API_KEY: z.string().optional(),

  // SMTP
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.string().optional().default('587'),
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
  SMTP_SECURE: z.string().optional().default('false'),

  // Sender identity
  MAIL_FROM: z.string().min(1, 'MAIL_FROM is required'),
  MAIL_REPLY_TO: z.string().email().optional(),

  // Security
  MAIL_ENGINE_API_KEY: z.string().min(1, 'MAIL_ENGINE_API_KEY is required'),

  // App metadata
  APP_NAME: z.string().default('Mail Engine'),
  APP_URL: z.string().url().optional(),
  ADMIN_EMAIL: z.string().email().optional(),

  // Rate limiting
  RATE_LIMIT_WINDOW_MS: z.string().optional().default('60000'),
  RATE_LIMIT_MAX_REQUESTS: z.string().optional().default('100'),
});

export type Env = z.infer<typeof EnvSchema>;

const providerRequiredFields: Record<string, (keyof Env)[]> = {
  resend: ['RESEND_API_KEY'],
  brevo: ['BREVO_API_KEY'],
  smtp: ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASSWORD'],
};

/**
 * Load and validate environment variables.
 * Throws on startup if required configuration is missing.
 * Never logs sensitive values.
 */
export function loadConfig(rawEnv: Record<string, string | undefined> = process.env): Env {
  const parsed = EnvSchema.safeParse(rawEnv);

  if (!parsed.success) {
    const missing = parsed.error.issues.map((i) => i.path.join('.')).join(', ');
    throw new Error(
      `Mail Engine configuration error: Missing or invalid required environment variables: ${missing}`
    );
  }

  const env = parsed.data;

  // Validate provider-specific required fields
  const required = providerRequiredFields[env.MAIL_PROVIDER];
  const missing = required.filter((key) => !env[key]);
  if (missing.length > 0) {
    throw new Error(
      `Mail Engine configuration error: Provider "${env.MAIL_PROVIDER}" requires: ${missing.join(', ')}`
    );
  }

  return env;
}

/**
 * Returns a safe copy of config with sensitive fields redacted.
 * Safe for logging and dashboard display.
 */
export function redactConfig(env: Env): Record<string, string | boolean | undefined> {
  return {
    MAIL_PROVIDER: env.MAIL_PROVIDER,
    RESEND_API_KEY: env.RESEND_API_KEY ? '[REDACTED]' : undefined,
    BREVO_API_KEY: env.BREVO_API_KEY ? '[REDACTED]' : undefined,
    SMTP_HOST: env.SMTP_HOST ?? undefined,
    SMTP_PORT: env.SMTP_PORT,
    SMTP_USER: env.SMTP_USER ?? undefined,
    SMTP_PASSWORD: env.SMTP_PASSWORD ? '[REDACTED]' : undefined,
    SMTP_SECURE: env.SMTP_SECURE === 'true',
    MAIL_FROM: env.MAIL_FROM,
    MAIL_REPLY_TO: env.MAIL_REPLY_TO ?? undefined,
    MAIL_ENGINE_API_KEY: env.MAIL_ENGINE_API_KEY ? '[REDACTED]' : undefined,
    APP_NAME: env.APP_NAME,
    APP_URL: env.APP_URL ?? undefined,
    ADMIN_EMAIL: env.ADMIN_EMAIL ?? undefined,
  };
}
