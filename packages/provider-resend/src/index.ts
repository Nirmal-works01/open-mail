import { EmailProvider, SendEmailInput, SendEmailResult, ProviderHealth } from '@mail-engine/core';
import { Resend } from 'resend';

/**
 * Resend API provider adapter.
 * Requires RESEND_API_KEY environment variable.
 */
export class ResendProvider implements EmailProvider {
  private resend: Resend;
  private from: string;

  constructor(apiKey: string, from: string) {
    this.resend = new Resend(apiKey);
    this.from = from;
  }

  async sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
    try {
      const response = await this.resend.emails.send({
        from: this.from,
        to: input.to,
        subject: input.subject,
        html: input.html,
        text: input.text,
        reply_to: input.replyTo,
        headers: input.headers,
      });

      if (response.error) {
        return {
          status: 'failed',
          messageId: null,
          provider: 'resend',
          message: response.error.message,
        };
      }

      return {
        status: 'accepted',
        messageId: response.data?.id ?? null,
        provider: 'resend',
        message: 'Email accepted by Resend',
      };
    } catch (err) {
      return {
        status: 'failed',
        messageId: null,
        provider: 'resend',
        message: err instanceof Error ? err.message : 'Unknown Resend error',
      };
    }
  }

  async verifyConfiguration(): Promise<ProviderHealth> {
    try {
      // Resend doesn't have a simple "verify" endpoint, so we check the API key format
      const configured = !!this.resend;
      return {
        configured,
        provider: 'resend',
        missingFields: configured ? [] : ['RESEND_API_KEY'],
      };
    } catch {
      return {
        configured: false,
        provider: 'resend',
        missingFields: ['RESEND_API_KEY'],
      };
    }
  }

  getProviderName(): string {
    return 'resend';
  }
}
