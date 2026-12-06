import { EmailProvider, SendEmailInput, SendEmailResult, ProviderHealth } from '@mail-engine/core';
import nodemailer, { Transporter } from 'nodemailer';

/**
 * Generic SMTP provider adapter using Nodemailer.
 * Requires SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD environment variables.
 * Works with Gmail, Outlook, SendGrid, Mailgun SMTP, and any SMTP server.
 */
export class SMTPProvider implements EmailProvider {
  private transporter: Transporter;
  private from: string;

  constructor(options: { host: string; port: number; user: string; password: string; secure: boolean }, from: string) {
    this.transporter = nodemailer.createTransport({
      host: options.host,
      port: options.port,
      secure: options.secure,
      auth: {
        user: options.user,
        pass: options.password,
      },
    });
    this.from = from;
  }

  async sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
    try {
      const info = await this.transporter.sendMail({
        from: this.from,
        to: input.to,
        replyTo: input.replyTo,
        subject: input.subject,
        html: input.html,
        text: input.text,
        headers: input.headers,
      });

      return {
        status: 'accepted',
        messageId: info.messageId ?? null,
        provider: 'smtp',
        message: 'Email accepted by SMTP server',
      };
    } catch (err) {
      return {
        status: 'failed',
        messageId: null,
        provider: 'smtp',
        message: err instanceof Error ? err.message : 'Unknown SMTP error',
      };
    }
  }

  async verifyConfiguration(): Promise<ProviderHealth> {
    try {
      await this.transporter.verify();
      return {
        configured: true,
        provider: 'smtp',
        missingFields: [],
      };
    } catch {
      return {
        configured: false,
        provider: 'smtp',
        missingFields: ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASSWORD'],
      };
    }
  }

  getProviderName(): string {
    return 'smtp';
  }
}
