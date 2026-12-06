/**
 * EmailProvider interface - all delivery adapters implement this.
 * Templates are NOT coupled to any particular provider.
 */

export interface EmailProvider {
  sendEmail(input: SendEmailInput): Promise<SendEmailResult>;
  verifyConfiguration(): Promise<ProviderHealth>;
  getProviderName(): string;
}

export interface SendEmailInput {
  to: string;
  replyTo?: string;
  subject: string;
  html: string;
  text: string;
  headers?: Record<string, string>;
}

export interface SendEmailResult {
  status: 'accepted' | 'delivered' | 'bounced' | 'complained' | 'failed';
  messageId: string | null;
  provider: string;
  message: string;
}

export interface ProviderHealth {
  configured: boolean;
  provider: string;
  missingFields: string[];
}

export interface TemplateRenderResult {
  subject: string;
  html: string;
  text: string;
}

export interface TemplateContext {
  [key: string]: unknown;
}

export interface SendRequest {
  template: string;
  to: string;
  replyTo?: string;
  variables: TemplateContext;
}
