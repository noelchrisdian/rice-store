import { describe, expect, it, vi } from 'vitest'

import type * as Config from '../../src/core/config.ts'
import { CreateUser, PASSWORD } from '../support/data.ts'
import { Request } from '../support/request.ts'

vi.mock('../../src/core/config.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof Config>()),
  NODE_ENV: 'production'
}))

describe('the cookie in production', () => {
  it('is set and cleared for another site, over HTTPS only', async () => {
    const user = await CreateUser()

    const signIn = await Request('POST', '/sign-in', {
      body: { phoneNumber: user.phoneNumber, password: PASSWORD }
    })
    const signOut = await Request('POST', '/sign-out')

    const attributes = expect.arrayContaining(['HttpOnly', 'Secure', 'SameSite=None'])
    expect(signIn.headers.getSetCookie()[0]!.split('; ')).toEqual(attributes)
    expect(signOut.headers.getSetCookie()[0]!.split('; ')).toEqual(attributes)
  })
})
