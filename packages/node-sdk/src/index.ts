import {
  MailEngine,
  TemplateRegistry,
  createMailEngine,
  loadConfig,
  type Env,
} from '@mail-engine/core';
import { ResendProvider } from '@mail-engine/provider-resend';
import { BrevoProvider } from '@mail-engine/provider-brevo';
import { SMTPProvider } from '@mail-engine/provider-smtp';

/**
 * MailEngineSDK - Official Node.js client for Mail Engine.
 *
 * Example:
 *   import { MailEngineSDK } from '@mail-engine/node-sdk';
 *
 *   const mail = new MailEngineSDK();
 *   await mail.sendTemplated({
 *     template: 'welcome',
 *     to: 'customer@example.com',
 *     variables: { name: 'John', company_name: 'Acme Inc' },
 *   });
 */
export class MailEngineSDK {
  private engine: MailEngine;

  constructor(env?: Record<string, string | undefined>) {
    const resolvedEnv = loadConfig(env);
    let provider;

    switch (resolvedEnv.MAIL_PROVIDER) {
      case 'resend':
        provider = new ResendProvider(resolvedEnv.RESEND_API_KEY!, resolvedEnv.MAIL_FROM);
        break;
      case 'brevo':
        provider = new BrevoProvider(resolvedEnv.BREVO_API_KEY!, resolvedEnv.MAIL_FROM);
        break;
      case 'smtp':
        provider = new SMTPProvider(
          {
            host: resolvedEnv.SMTP_HOST!,
            port: parseInt(resolvedEnv.SMTP_PORT, 10),
            user: resolvedEnv.SMTP_USER!,
            password: resolvedEnv.SMTP_PASSWORD!,
            secure: resolvedEnv.SMTP_SECURE === 'true',
          },
          resolvedEnv.MAIL_FROM
        );
        break;
    }

    const templates = new TemplateRegistry();
    this.engine = new MailEngine(provider, templates, resolvedEnv);
  }

  /**
   * Send an email using a predefined template.
   */
  async sendTemplated(input: {
    template: string;
    to: string;
    replyTo?: string;
    variables: Record<string, unknown>;
  }) {
    return this.engine.sendTemplated(input);
  }

  /**
   * Send a raw email with custom HTML and text.
   */
  async sendRaw(input: {
    to: string;
    replyTo?: string;
    subject: string;
    html: string;
    text: string;
  }) {
    return this.engine.sendRaw(input);
  }

  /**
   * Check provider health/configuration.
   */
  async health() {
    return this.engine.health();
  }

  /**
   * Get the configured provider name.
   */
  getProviderName(): string {
    return this.engine.getProviderName();
  }
}

export { createMailEngine, loadConfig, MailEngine, TemplateRegistry };
export type { Env };
