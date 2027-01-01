import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    globalSetup: 'tests/support/global.ts',
    setupFiles: 'tests/support/setup.ts',
    silent: 'passed-only',
    restoreMocks: true,
    maxWorkers: 4,
    testTimeout: 20_000,
    hookTimeout: 60_000,
    env: {
      DB_URL: 'mongodb://127.0.0.1:1/blocked',
      PORT: '0',
      JWT_SECRET: 'test-jwt-secret',
      CLIENT_URL: 'http://client.test',
      MIDTRANS_SERVER_KEY: 'test-server-key',
      MIDTRANS_CLIENT_KEY: 'test-client-key',
      MIDTRANS_SIGNATURE_KEY: 'test-signature-key',
      CLOUDINARY_CLOUD_NAME: 'test-cloud',
      CLOUDINARY_API_KEY: 'test-api-key',
      CLOUDINARY_API_SECRET: 'test-api-secret',
      DEFAULT_AVATAR_URL: 'http://images.test/default-avatar.png',
      DEFAULT_AVATAR_PUBLIC_ID: 'default-avatar'
    },
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      reporter: ['text', 'html']
    }
  }
})
