import { describe, expect, it } from 'vitest'

import { AddressModel as Addresses } from '../../src/api/address/address.model.ts'
import { BODY, PATH } from './support.ts'
import { CreateAddress, CreateUser } from '../support/data.ts'
import { Request } from '../support/request.ts'

const REACHED = { data: null, code: 400, message: 'ADDRESS LIMIT REACHED' }

const CreateUserWith = async (total: number) => {
  const user = await CreateUser()
  const addresses = []
  for (let index = 0; index < total; index++) {
    addresses.push(await CreateAddress(user, { default: index === 0 }))
  }
  return { user, addresses }
}

describe('address limit', () => {
  it('accepts 10 addresses and rejects the 11th', async () => {
    const user = await CreateUser()

    for (let index = 0; index < 10; index++) {
      expect((await Request('POST', PATH, { user, body: BODY })).status).toBe(201)
    }
    const { status, body } = await Request('POST', PATH, { user, body: BODY })

    expect(status).toBe(400)
    expect(body).toEqual(REACHED)
    expect(await Addresses.countDocuments({ user: user._id })).toBe(10)
  })

  it('does not count the addresses of another customer', async () => {
    await CreateUserWith(10)

    const { status } = await Request('POST', PATH, { user: await CreateUser(), body: BODY })

    expect(status).toBe(201)
  })

  it('has room again after a delete', async () => {
    const { user, addresses } = await CreateUserWith(10)

    await Request('DELETE', `${PATH}/${addresses[1]!._id}`, { user })
    const { status } = await Request('POST', PATH, { user, body: BODY })

    expect(status).toBe(201)
    expect(await Addresses.countDocuments({ user: user._id })).toBe(10)
  })

  it('accepts only one of 5 simultaneous creates for the last place', async () => {
    const { user } = await CreateUserWith(9)

    const replies = await Promise.all(
      Array.from({ length: 5 }, () => Request('POST', PATH, { user, body: BODY }))
    )

    expect(replies.map(({ status }) => status).sort()).toEqual([201, 400, 400, 400, 400])
    expect(replies.filter(({ status }) => status === 400).map(({ body }) => body)).toEqual(
      Array(4).fill(REACHED)
    )
    expect(await Addresses.countDocuments({ user: user._id })).toBe(10)
  })
})
