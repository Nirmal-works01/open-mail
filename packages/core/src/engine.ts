import { EmailProvider, SendEmailInput, SendEmailResult, ProviderHealth, SendRequest, TemplateContext } from './providers';
import { TemplateRegistry, TemplateRenderResult } from './template-registry';
import { loadConfig, Env, redactConfig } from './config';

/**
 * Safe logger - never logs sensitive values (OTPs, tokens, passwords, API keys).
 */
class SafeLogger {
  info(message: string, meta?: Record<string, unknown>): void {
    const sanitized = meta ? this.sanitize(meta) : {};
    console.log(`[Mail Engine] ${message}`, JSON.stringify(sanitized));
  }

  error(message: string, error?: Error | Record<string, unknown>): void {
    if (error instanceof Error) {
      console.error(`[Mail Engine] ${message}: ${error.message}`);
    } else {
      console.error(`[Mail Engine] ${message}`, JSON.stringify(this.sanitize(error ?? {})));
    }
  }

  private sanitize(obj: Record<string, unknown>): Record<string, unknown> {
    const sensitiveKeys = ['password', 'api_key', 'apikey', 'secret', 'token', 'otp', 'code', 'smtp_password'];
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj)) {
      const lowerKey = key.toLowerCase();
      if (sensitiveKeys.some((s) => lowerKey.includes(s))) {
        result[key] = '[REDACTED]';
      } else {
        result[key] = value;
      }
    }
    return result;
  }
}

const logger = new SafeLogger();

/**
 * Mail Engine - Core email sending service.
 *
 * Usage:
 *   const engine = new MailEngine(new ResendProvider(apiKey), new TemplateRegistry());
 *   const result = await engine.sendTemplated({ template: 'welcome', to: 'user@example.com', variables: { name: 'John' } });
 */
export class MailEngine {
  private provider: EmailProvider;
  private templates: TemplateRegistry;
  private from: string;
  private replyTo: string | undefined;
  private providerName: string;

  constructor(provider: EmailProvider, templates: TemplateRegistry, env: Env) {
    this.provider = provider;
    this.templates = templates;
    this.from = env.MAIL_FROM;
    this.replyTo = env.MAIL_REPLY_TO;
    this.providerName = provider.getProviderName();

    logger.info('Mail Engine initialized', {
      provider: this.providerName,
      from: this.from,
    });
  }

  /**
   * Send an email using a predefined template.
   * Variables are injected into the template with HTML escaping.
   */
  async sendTemplated(request: SendRequest): Promise<SendEmailResult> {
    this.validateRecipient(request.to);

    let rendered: TemplateRenderResult;
    try {
      rendered = this.templates.render(request.template, {
        ...request.variables,
        subject: request.variables.subject,
      });
    } catch (err) {
      logger.error('Template render failed', err as Error);
      throw new Error(`Failed to render template '${request.template}': ${(err as Error).message}`);
    }

    const input: SendEmailInput = {
      to: request.to,
      replyTo: request.replyTo ?? this.replyTo,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    };

    return this.send(input);
  }

  /**
   * Send a raw email with custom HTML and text.
   */
  async sendRaw(input: Omit<SendEmailInput, 'to'> & { to: string }): Promise<SendEmailResult> {
    this.validateRecipient(input.to);
    return this.send(input);
  }

  /**
   * Verify the configured provider can connect.
   */
  async health(): Promise<ProviderHealth> {
    try {
      return await this.provider.verifyConfiguration();
    } catch (err) {
      logger.error('Provider health check failed', err as Error);
      return {
        configured: false,
        provider: this.providerName,
        missingFields: [],
      };
    }
  }

  /**
   * Get provider name (safe for logging/display).
   */
  getProviderName(): string {
    return this.providerName;
  }

  private async send(input: SendEmailInput): Promise<SendEmailResult> {
    logger.info('Sending email', {
      to: input.to,
      subject: input.subject,
      provider: this.providerName,
    });

    try {
      const result = await this.provider.sendEmail(input);
      logger.info('Email sent', {
        to: input.to,
        status: result.status,
        messageId: result.messageId,
        provider: result.provider,
      });
      return result;
    } catch (err) {
      logger.error('Email send failed', err as Error);
      throw err;
    }
  }

  private validateRecipient(to: string): void {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!to || !emailRegex.test(to)) {
      throw new Error(`Invalid recipient email: ${to}`);
    }
  }
}

/**
 * Factory function to create a MailEngine from environment config.
 * Validates env on startup.
 */
export function createMailEngine(
  provider: EmailProvider,
  templates: TemplateRegistry,
  rawEnv?: Record<string, string | undefined>
): MailEngine {
  const env = loadConfig(rawEnv);
  return new MailEngine(provider, templates, env);
}

export { loadConfig, redactConfig, type Env };
