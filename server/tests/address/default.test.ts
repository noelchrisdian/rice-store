import { describe, expect, it } from 'vitest'

import { AddressModel as Addresses } from '../../src/api/address/address.model.ts'
import { BODY, PATH } from './support.ts'
import { CreateAddress, CreateUser } from '../support/data.ts'
import { Request } from '../support/request.ts'

const DefaultIDs = async (user: { _id: unknown }) =>
  (await Addresses.find({ user: user._id, default: true })).map(({ _id }) => String(_id))

const CreateThree = async () => {
  const user = await CreateUser()
  const first = await CreateAddress(user, { default: true, createdAt: new Date('2026-01-01') })
  const newest = await CreateAddress(user, { createdAt: new Date('2026-01-03') })
  const middle = await CreateAddress(user, { createdAt: new Date('2026-01-02') })
  return { user, first, middle, newest }
}

describe('default address', () => {
  it('is the first address, not a later one', async () => {
    const user = await CreateUser()

    await Request('POST', PATH, { user, body: BODY })
    const first = await Addresses.findOne()
    await Request('POST', PATH, { user, body: BODY })

    expect(await Addresses.countDocuments()).toBe(2)
    expect(await DefaultIDs(user)).toEqual([String(first?._id)])
  })

  it('moves to the chosen address without touching other customers', async () => {
    const { user, middle } = await CreateThree()
    const other = await CreateUser()
    const otherAddress = await CreateAddress(other, { default: true })

    const { status, body } = await Request('PATCH', `${PATH}/${middle._id}/default`, { user })

    expect(status).toBe(200)
    expect(body).toMatchObject({ code: 200, message: 'Default address has been updated' })
    expect(await DefaultIDs(user)).toEqual([String(middle._id)])
    expect(await DefaultIDs(other)).toEqual([String(otherAddress._id)])
  })

  it('goes to the newest remaining address when the default is deleted', async () => {
    const { user, first, newest } = await CreateThree()

    await Request('DELETE', `${PATH}/${first._id}`, { user })

    expect(await DefaultIDs(user)).toEqual([String(newest._id)])
  })

  it('stays when another address is deleted', async () => {
    const { user, first, newest } = await CreateThree()

    await Request('DELETE', `${PATH}/${newest._id}`, { user })

    expect(await DefaultIDs(user)).toEqual([String(first._id)])
  })

  it('leaves an empty list when the last address is deleted', async () => {
    const user = await CreateUser()
    const address = await CreateAddress(user, { default: true })

    await Request('DELETE', `${PATH}/${address._id}`, { user })
    const { body } = await Request('GET', PATH, { user })

    expect(body.data).toEqual([])
  })

  it('does not change when the current default is set again', async () => {
    const { user, first } = await CreateThree()

    const { status } = await Request('PATCH', `${PATH}/${first._id}/default`, { user })

    expect(status).toBe(200)
    expect(await DefaultIDs(user)).toEqual([String(first._id)])
  })
})

describe('default address with simultaneous requests', () => {
  it('has one default after two first creates', async () => {
    const user = await CreateUser()

    const replies = await Promise.all([
      Request('POST', PATH, { user, body: BODY }),
      Request('POST', PATH, { user, body: BODY })
    ])

    expect(replies.map(({ status }) => status)).toEqual([201, 201])
    expect(await Addresses.countDocuments()).toBe(2)
    expect(await DefaultIDs(user)).toHaveLength(1)
  })

  it('has one default after two default changes', async () => {
    const { user, middle, newest } = await CreateThree()

    const replies = await Promise.all(
      [middle, newest].map(({ _id }) => Request('PATCH', `${PATH}/${_id}/default`, { user }))
    )

    expect(replies.map(({ status }) => status)).toEqual([200, 200])
    expect(await DefaultIDs(user)).toHaveLength(1)
  })

  it('has one default after a delete of the only address and a create', async () => {
    for (let attempt = 0; attempt < 10; attempt++) {
      const user = await CreateUser()
      const address = await CreateAddress(user, { default: true })

      const replies = await Promise.all([
        Request('DELETE', `${PATH}/${address._id}`, { user }),
        Request('POST', PATH, { user, body: BODY })
      ])

      expect(replies.map(({ status }) => status)).toEqual([200, 201])
      const saved = await Addresses.find({ user: user._id })
      expect(saved.map((item) => item.default)).toEqual([true])
    }
  })
})
