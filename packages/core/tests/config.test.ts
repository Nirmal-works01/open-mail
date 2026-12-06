import { describe, it, expect } from 'vitest';
import { loadConfig, redactConfig, Env } from '../src/config';

describe('loadConfig', () => {
  const baseEnv: Record<string, string> = {
    MAIL_PROVIDER: 'resend',
    RESEND_API_KEY: 're_test_key',
    MAIL_FROM: 'Test <test@example.com>',
    MAIL_ENGINE_API_KEY: 'sk_test_key',
  };

  it('should load valid config', () => {
    const env = loadConfig(baseEnv);
    expect(env.MAIL_PROVIDER).toBe('resend');
    expect(env.MAIL_FROM).toBe('Test <test@example.com>');
  });

  it('should throw when MAIL_FROM is missing', () => {
    const { MAIL_FROM, ...env } = baseEnv;
    expect(() => loadConfig(env)).toThrow();
  });

  it('should throw when MAIL_ENGINE_API_KEY is missing', () => {
    const { MAIL_ENGINE_API_KEY, ...env } = baseEnv;
    expect(() => loadConfig(env)).toThrow();
  });

  it('should throw when provider-specific credentials are missing', () => {
    const { RESEND_API_KEY, ...env } = baseEnv;
    expect(() => loadConfig(env)).toThrow(/RESEND_API_KEY/);
  });

  it('should redact sensitive values', () => {
    const env = loadConfig(baseEnv);
    const redacted = redactConfig(env);
    expect(redacted.RESEND_API_KEY).toBe('[REDACTED]');
    expect(redacted.MAIL_ENGINE_API_KEY).toBe('[REDACTED]');
    expect(redacted.MAIL_FROM).toBe('Test <test@example.com>');
    expect(redacted.MAIL_PROVIDER).toBe('resend');
  });
});
