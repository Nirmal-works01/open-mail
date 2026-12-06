import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    include: [
      'packages/core/tests/**/*.test.ts',
      'packages/provider-resend/src/**/*.test.ts',
      'packages/provider-brevo/src/**/*.test.ts',
      'packages/provider-smtp/src/**/*.test.ts',
      'apps/api/lib/**/*.test.ts',
    ],
  },
  resolve: {
    alias: {
      '@mail-engine/core': path.resolve(__dirname, 'packages/core/src'),
      '@mail-engine/provider-resend': path.resolve(__dirname, 'packages/provider-resend/src'),
      '@mail-engine/provider-brevo': path.resolve(__dirname, 'packages/provider-brevo/src'),
      '@mail-engine/provider-smtp': path.resolve(__dirname, 'packages/provider-smtp/src'),
    },
  },
});
