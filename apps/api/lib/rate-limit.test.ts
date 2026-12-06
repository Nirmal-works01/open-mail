import { describe, it, expect } from 'vitest';
import { rateLimit } from './rate-limit';

describe('rateLimit', () => {
  it('should allow requests within limit', () => {
    const result = rateLimit('test-key', 5, 60000);
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(4);
  });

  it('should reject requests over limit', () => {
    const key = 'over-limit-key';
    for (let i = 0; i < 3; i++) {
      rateLimit(key, 3, 60000);
    }
    const result = rateLimit(key, 3, 60000);
    expect(result.allowed).toBe(false);
    expect(result.remaining).toBe(0);
  });

  it('should track separate keys independently', () => {
    rateLimit('key-a', 1, 60000);
    const resultB = rateLimit('key-b', 5, 60000);
    expect(resultB.allowed).toBe(true);
    const resultA = rateLimit('key-a', 1, 60000);
    expect(resultA.allowed).toBe(false);
  });
});
