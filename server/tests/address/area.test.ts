import { describe, expect, it } from 'vitest'

import { AddressModel as Addresses } from '../../src/api/address/address.model.ts'
import { BODY, PATH } from './support.ts'
import { CreateAddress, CreateUser } from '../support/data.ts'
import { Request } from '../support/request.ts'

const STORE = { latitude: -7.505165, longitude: 110.207374 }

describe.each(['POST', 'PATCH'])('%s /customers/addresses delivery area', (method) => {
  const Send = async (coordinates: { latitude: number; longitude: number }) => {
    const user = await CreateUser()
    const address = await CreateAddress(user, { default: true })
    const before = await Addresses.find().lean()
    const path = method === 'POST' ? PATH : `${PATH}/${address._id}`
    const reply = await Request(method, path, { user, body: { ...BODY, ...coordinates } })
    return { ...reply, before }
  }

  it.each([
    ['north', { ...STORE, latitude: STORE.latitude + 0.0899 }],
    ['east', { ...STORE, longitude: STORE.longitude + 0.0907 }]
  ])('accepts a place just under 10 km to the %s', async (_name, coordinates) => {
    const { status } = await Send(coordinates)

    expect(status).toBe(method === 'POST' ? 201 : 200)
    expect(await Addresses.exists(coordinates)).not.toBeNull()
  })

  it.each([
    ['just over 10 km to the north', { ...STORE, latitude: STORE.latitude + 0.09 }],
    ['just over 10 km to the east', { ...STORE, longitude: STORE.longitude + 0.0908 }],
    ['in Jakarta', { latitude: -6.2, longitude: 106.8 }]
  ])('rejects a place %s', async (_name, coordinates) => {
    const { status, body, before } = await Send(coordinates)

    expect(status).toBe(400)
    expect(body).toEqual({ data: null, code: 400, message: 'ADDRESS OUTSIDE DELIVERY AREA' })
    expect(await Addresses.find().lean()).toEqual(before)
  })
})
