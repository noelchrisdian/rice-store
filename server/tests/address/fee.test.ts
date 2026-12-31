import { expect, it } from 'vitest'

import { CreateAddress, CreateUser } from '../support/data.ts'
import { PATH } from './support.ts'
import { Request } from '../support/request.ts'

const STORE = { latitude: -7.505165, longitude: 110.207374 }
const KM = 1 / 111.195

it.each([
  [0, 5_000],
  [0.8, 5_000],
  [2, 5_000],
  [2.1, 6_000],
  [3, 6_000],
  [3.04, 6_000],
  [3.06, 8_000],
  [3.1, 8_000],
  [9.99, 20_000]
])('an address at %d km has its distance and a fee of %d', async (km, fee) => {
  const user = await CreateUser()
  await CreateAddress(user, { ...STORE, latitude: STORE.latitude + km * KM })

  const { body } = await Request('GET', PATH, { user })

  expect(body.data).toHaveLength(1)
  expect(body.data[0].distance).toBeCloseTo(km, 2)
  expect(body.data[0].fee).toBe(fee)
})
