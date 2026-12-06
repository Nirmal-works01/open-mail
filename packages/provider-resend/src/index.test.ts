import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ResendProvider } from './index';

vi.mock('resend', () => ({
  Resend: vi.fn(() => ({
    emails: {
      send: vi.fn().mockResolvedValue({ data: { id: 'r_123' }, error: null }),
    },
  })),
}));

describe('ResendProvider', () => {
  let provider: ResendProvider;

  beforeEach(() => {
    vi.clearAllMocks();
    provider = new ResendProvider('re_test_key', 'Test <test@example.com>');
  });

  it('should send email successfully', async () => {
    const result = await provider.sendEmail({
      to: 'user@example.com',
      subject: 'Test',
      html: '<h1>Hello</h1>',
      text: 'Hello',
    });

    expect(result.status).toBe('accepted');
    expect(result.provider).toBe('resend');
    expect(result.messageId).toBe('r_123');
  });

  it('should get provider name', () => {
    expect(provider.getProviderName()).toBe('resend');
  });

  it('should verify configuration', async () => {
    const health = await provider.verifyConfiguration();
    expect(health.provider).toBe('resend');
    expect(health.configured).toBe(true);
  });
});
