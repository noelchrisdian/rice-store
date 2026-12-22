import { describe, expect, it } from 'vitest'

import { AddressModel as Addresses } from '../../src/api/address/address.model.ts'
import { BODY, PATH } from './support.ts'
import { CreateAddress, CreateUser } from '../support/data.ts'
import { Request } from '../support/request.ts'

describe('POST /customers/addresses', () => {
  it('saves all fields for the signed-in user', async () => {
    const user = await CreateUser()

    const { status, body } = await Request('POST', PATH, { user, body: BODY })

    expect(status).toBe(201)
    expect(body).toMatchObject({ code: 201, message: 'Address has been created' })
    const saved = await Addresses.find().lean()
    expect(saved).toEqual([expect.objectContaining({ ...BODY, user: user._id })])
  })

  it('accepts two addresses with the same label and phone number', async () => {
    const user = await CreateUser()
    await CreateAddress(user, { ...BODY, default: true })

    const { status } = await Request('POST', PATH, { user, body: BODY })

    expect(status).toBe(201)
    expect(await Addresses.countDocuments({ user: user._id, label: BODY.label })).toBe(2)
  })
})

describe('GET /customers/addresses', () => {
  it('lists own addresses, default first and then newest', async () => {
    const user = await CreateUser()
    const middle = await CreateAddress(user, { createdAt: new Date('2026-01-02') })
    const oldest = await CreateAddress(user, { default: true, createdAt: new Date('2026-01-01') })
    const newest = await CreateAddress(user, { createdAt: new Date('2026-01-03') })
    await CreateAddress(await CreateUser(), { default: true })

    const { status, body } = await Request('GET', PATH, { user })

    expect(status).toBe(200)
    expect(body).toMatchObject({ code: 200, message: 'Addresses fetched successfully' })
    expect(body.data.map((address: { _id: string }) => address._id)).toEqual(
      [oldest, newest, middle].map((address) => String(address._id))
    )
  })

  it('returns an empty list', async () => {
    const { status, body } = await Request('GET', PATH, { user: await CreateUser() })

    expect(status).toBe(200)
    expect(body).toEqual({ data: [], code: 200, message: 'Addresses fetched successfully' })
  })
})

describe('PATCH /customers/addresses/:id', () => {
  it.each([true, false])('edits an address and keeps default %s', async (selected) => {
    const user = await CreateUser()
    const address = await CreateAddress(user, { default: selected })

    const { status, body } = await Request('PATCH', `${PATH}/${address._id}`, { user, body: BODY })

    expect(status).toBe(200)
    expect(body).toMatchObject({ code: 200, message: 'Address has been updated' })
    expect(await Addresses.findById(address._id).lean()).toMatchObject({
      ...BODY,
      user: user._id,
      default: selected
    })
  })

  it.each([
    ['keeps the notes when they are missing', undefined, 'Pagar hijau'],
    ['clears the notes with empty text', '', '']
  ])('%s', async (_name, notes, expected) => {
    const user = await CreateUser()
    const address = await CreateAddress(user, { default: true })

    const { status } = await Request('PATCH', `${PATH}/${address._id}`, {
      user,
      body: { ...BODY, notes }
    })

    expect(status).toBe(200)
    expect((await Addresses.findById(address._id))?.notes).toBe(expected)
  })
})

describe('DELETE /customers/addresses/:id', () => {
  it('deletes the address and returns it', async () => {
    const user = await CreateUser()
    const address = await CreateAddress(user, { default: true })

    const { status, body } = await Request('DELETE', `${PATH}/${address._id}`, { user })

    expect(status).toBe(200)
    expect(body).toMatchObject({
      code: 200,
      message: 'Address has been deleted',
      data: { _id: String(address._id), label: 'Home' }
    })
    expect(await Addresses.countDocuments()).toBe(0)
  })
})

describe.each([
  ['PATCH', '', BODY],
  ['PATCH', '/default', undefined],
  ['DELETE', '', undefined]
])('%s /customers/addresses/:id%s errors', (method, suffix, requestBody) => {
  it.each([
    ['the address of another customer', 403, 'USER NOT AUTHORIZED'],
    ['an unknown ID', 404, 'ADDRESS NOT FOUND'],
    ['a malformed ID', 400, 'INVALID DATA TYPE']
  ])('rejects %s', async (_name, code, message) => {
    const user = await CreateUser()
    await CreateAddress(user, { default: true })
    const other = await CreateAddress(await CreateUser())
    const before = await Addresses.find().lean()
    const id = { 403: String(other._id), 404: '000000000000000000000000', 400: 'abc' }[code]

    const { status, body } = await Request(method, `${PATH}/${id}${suffix}`, {
      user,
      body: requestBody
    })

    expect(status).toBe(code)
    expect(body).toEqual({
      data: null,
      code,
      message,
      ...(code === 400 && { errors: expect.arrayContaining([expect.any(String)]) })
    })
    expect(await Addresses.find().lean()).toEqual(before)
  })
})
