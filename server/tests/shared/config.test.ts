import { afterEach, expect, it, vi } from 'vitest'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

it.each([
  ['its own key', 'signature-key', 'signature-key'],
  ['the server key when it is empty', '', 'test-server-key']
])('checks Midtrans notifications with %s', async (_name, value, expected) => {
  vi.stubEnv('MIDTRANS_SIGNATURE_KEY', value)
  vi.resetModules()

  const { MIDTRANS_CONFIG } = await import('../../src/core/config.ts')

  expect(MIDTRANS_CONFIG.SIGNATURE_KEY).toBe(expected)
})
