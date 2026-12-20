import type * as Bcrypt from 'bcrypt'
import { getRounds, hash } from 'bcrypt'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { CreateUser, PASSWORD } from '../support/data.ts'
import { Form, Request } from '../support/request.ts'
import { UserModel as Users } from '../../src/api/users/user.model.ts'

const comparedHashes = vi.hoisted(() => [] as string[])
vi.mock('bcrypt', async (importOriginal) => {
  const bcrypt = await importOriginal<typeof Bcrypt>()
  return {
    ...bcrypt,
    compare: (password: string, savedHash: string) => {
      comparedHashes.push(savedHash)
      return bcrypt.compare(password, savedHash)
    }
  }
})

const PHONE_NUMBER = '+6281234567890'

beforeEach(() => {
  comparedHashes.length = 0
})

describe('POST /sign-in', () => {
  it('replies with only the name, role and avatar', async () => {
    await CreateUser({ name: 'Budi Santoso', phoneNumber: PHONE_NUMBER })

    const { status, body } = await Request('POST', '/sign-in', {
      body: { phoneNumber: PHONE_NUMBER, password: PASSWORD }
    })

    expect(status).toBe(200)
    expect(body).toEqual({
      data: {
        name: 'Budi Santoso',
        role: 'customer',
        avatar: { imageURL: 'http://images.test/avatar.png' }
      },
      code: 200,
      message: 'Sign in successful'
    })
  })

  it.each(['admin', 'customer'])('sets a cookie that signs in the %s for 6 hours', async (role) => {
    const signedInAt = Date.parse('2026-03-15T03:00:00.000Z')
    vi.useFakeTimers({ toFake: ['Date'], now: signedInAt })
    const user = await CreateUser({ role, phoneNumber: PHONE_NUMBER })

    const { headers } = await Request('POST', '/sign-in', {
      body: { phoneNumber: PHONE_NUMBER, password: PASSWORD }
    })
    const [cookie, ...attributes] = headers.getSetCookie()[0]!.split('; ')

    expect(attributes).toEqual(
      expect.arrayContaining(['Max-Age=21600', 'Path=/', 'HttpOnly', 'SameSite=Lax'])
    )

    vi.setSystemTime(signedInAt + 6 * 60 * 60 * 1000 - 1000)
    const before = await Request('GET', '/me', { headers: { cookie: cookie! } })
    expect(before.status).toBe(200)
    expect(before.body).toEqual({ id: String(user._id), role })

    vi.setSystemTime(signedInAt + 6 * 60 * 60 * 1000)
    expect((await Request('GET', '/me', { headers: { cookie: cookie! } })).status).toBe(401)
  })

  it('does not show if the phone number or the password is wrong', async () => {
    const password = 'sign-up-password'
    await Request('POST', '/sign-up', {
      body: Form(
        {
          name: 'Budi Santoso',
          phoneNumber: PHONE_NUMBER,
          email: 'budi@example.com',
          password,
          confirmPassword: password,
          address: 'Jalan Melati 1'
        },
        null
      )
    })
    const user = await Users.findOne({ phoneNumber: PHONE_NUMBER }).orFail()

    const wrongPassword = await Request('POST', '/sign-in', {
      body: { phoneNumber: PHONE_NUMBER, password: 'wrong-password' }
    })
    const unknownNumber = await Request('POST', '/sign-in', {
      body: { phoneNumber: '+6281234567899', password }
    })

    expect(wrongPassword.status).toBe(401)
    expect(wrongPassword.body).toEqual({
      data: null,
      code: 401,
      message: 'INCORRECT PHONE NUMBER OR PASSWORD'
    })
    expect(unknownNumber.status).toBe(401)
    expect(JSON.stringify(unknownNumber.body)).toBe(JSON.stringify(wrongPassword.body))
    expect(wrongPassword.headers.get('etag')).toEqual(expect.any(String))
    expect(unknownNumber.headers.get('etag')).toBe(wrongPassword.headers.get('etag'))
    expect(wrongPassword.headers.getSetCookie()).toEqual([])
    expect(unknownNumber.headers.getSetCookie()).toEqual([])

    const [realHash, dummyHash] = comparedHashes
    expect(comparedHashes).toHaveLength(2)
    expect(realHash).toBe(user.password)
    expect(dummyHash).toMatch(/^\$2b\$\d{2}\$[./A-Za-z0-9]{53}$/)
    expect(getRounds(dummyHash!)).toBe(getRounds(user.password))
  })

  it('checks the letter case of the password', async () => {
    await CreateUser({ phoneNumber: PHONE_NUMBER })

    const { status } = await Request('POST', '/sign-in', {
      body: { phoneNumber: PHONE_NUMBER, password: PASSWORD.toUpperCase() }
    })

    expect(status).toBe(401)
  })

  it.each([
    ['a phone number without a country code', { phoneNumber: '081234567890' }],
    ['a phone number with spaces', { phoneNumber: '+62 812 3456 7890' }],
    ['a missing phone number', { phoneNumber: undefined }],
    ['a query object as phone number', { phoneNumber: { $ne: null } }],
    ['a password of 4 characters', { password: 'abcd' }],
    ['a missing password', { password: undefined }],
    ['a query object as password', { password: { $ne: null } }],
    ['an unknown field', { role: 'admin' }]
  ])('rejects %s', async (_name, fields) => {
    await CreateUser({ phoneNumber: PHONE_NUMBER })

    const { status, headers, body } = await Request('POST', '/sign-in', {
      body: { phoneNumber: PHONE_NUMBER, password: PASSWORD, ...fields }
    })

    expect(status).toBe(400)
    expect(body.message).toBe('INVALID DATA TYPE')
    expect(headers.getSetCookie()).toEqual([])
  })

  it('accepts a password of 5 characters', async () => {
    await CreateUser({ phoneNumber: PHONE_NUMBER, password: await hash('abcde', 4) })

    const { status } = await Request('POST', '/sign-in', {
      body: { phoneNumber: PHONE_NUMBER, password: 'abcde' }
    })

    expect(status).toBe(200)
  })
})

describe('POST /sign-out', () => {
  it('clears the cookie', async () => {
    const user = await CreateUser()

    const { status, headers, body } = await Request('POST', '/sign-out', { user })

    expect(status).toBe(200)
    expect(body).toEqual({ data: {}, code: 200, message: 'Sign out successful' })
    expect(headers.getSetCookie()[0]!.split('; ')).toEqual(
      expect.arrayContaining([
        'token=',
        'Path=/',
        'Expires=Thu, 01 Jan 1970 00:00:00 GMT',
        'HttpOnly',
        'SameSite=Lax'
      ])
    )
  })

  it('also works without a sign-in', async () => {
    expect((await Request('POST', '/sign-out')).status).toBe(200)
  })
})
