import { EmailProvider, SendEmailInput, SendEmailResult, ProviderHealth } from '@mail-engine/core';
import fetch from 'node-fetch';

/**
 * Brevo API provider adapter.
 * Requires BREVO_API_KEY environment variable.
 * Uses Brevo v3 SMTP email API.
 */
export class BrevoProvider implements EmailProvider {
  private apiKey: string;
  private from: string;

  constructor(apiKey: string, from: string) {
    this.apiKey = apiKey;
    this.from = from;
  }

  async sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
    try {
      const payload: Record<string, unknown> = {
        sender: {
          name: this.from.split('<')[0]?.trim() || 'Mail Engine',
          email: this.from.match(/<([^>]+)>/)?.[1] || this.from,
        },
        to: [{ email: input.to }],
        subject: input.subject,
        htmlContent: input.html,
        textContent: input.text,
      };

      if (input.replyTo) {
        payload.replyTo = {
          email: input.replyTo,
        };
      }

      const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
          'api-key': this.apiKey,
        },
        body: JSON.stringify(payload),
      });

      const data = (await response.json().catch(() => ({}))) as {
        message?: string;
        messageId?: string;
      };

      if (!response.ok) {
        return {
          status: 'failed',
          messageId: null,
          provider: 'brevo',
          message: data.message || `Brevo API error: ${response.status}`,
        };
      }

      return {
        status: 'accepted',
        messageId: data.messageId ?? null,
        provider: 'brevo',
        message: 'Email accepted by Brevo',
      };
    } catch (err) {
      return {
        status: 'failed',
        messageId: null,
        provider: 'brevo',
        message: err instanceof Error ? err.message : 'Unknown Brevo error',
      };
    }
  }

  async verifyConfiguration(): Promise<ProviderHealth> {
    try {
      const configured = !!this.apiKey && this.apiKey.startsWith('xkeysib-');
      return {
        configured,
        provider: 'brevo',
        missingFields: configured ? [] : ['BREVO_API_KEY'],
      };
    } catch {
      return {
        configured: false,
        provider: 'brevo',
        missingFields: ['BREVO_API_KEY'],
      };
    }
  }

  getProviderName(): string {
    return 'brevo';
  }
}
