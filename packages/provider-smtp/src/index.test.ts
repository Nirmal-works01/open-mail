import { describe, it, expect, vi, beforeEach } from 'vitest';
import { SMTPProvider } from './index';

vi.mock('nodemailer', () => ({
  default: {
    createTransport: vi.fn(() => ({
      sendMail: vi.fn().mockResolvedValue({ messageId: '<smtp_123@example.com>' }),
      verify: vi.fn().mockResolvedValue(true),
    })),
  },
}));

describe('SMTPProvider', () => {
  let provider: SMTPProvider;

  beforeEach(() => {
    vi.clearAllMocks();
    provider = new SMTPProvider(
      { host: 'smtp.example.com', port: 587, user: 'user', password: 'pass', secure: false },
      'Test <test@example.com>'
    );
  });

  it('should send email successfully', async () => {
    const result = await provider.sendEmail({
      to: 'user@example.com',
      subject: 'Test',
      html: '<h1>Hello</h1>',
      text: 'Hello',
    });

    expect(result.status).toBe('accepted');
    expect(result.provider).toBe('smtp');
    expect(result.messageId).toBe('<smtp_123@example.com>');
  });

  it('should get provider name', () => {
    expect(provider.getProviderName()).toBe('smtp');
  });

  it('should verify configuration', async () => {
    const health = await provider.verifyConfiguration();
    expect(health.provider).toBe('smtp');
    expect(health.configured).toBe(true);
  });
});
