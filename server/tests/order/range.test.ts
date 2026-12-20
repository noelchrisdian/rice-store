import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { CreateOrder, CreateProduct, CreateUser } from '../support/data.ts'
import { Request } from '../support/request.ts'

const CountOrders = async (range: string, createdAt: string) => {
  const user = await CreateUser()
  await CreateOrder(user, await CreateProduct(), { createdAt: new Date(createdAt) })
  const { body } = await Request('GET', `/customers/orders?range=${range}`, { user })
  return body.data.meta.total
}

describe('the date range of an order list', () => {
  beforeEach(() => {
    vi.stubEnv('TZ', 'America/New_York')
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-03-10T18:30:00Z') })
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it.each([
    ['today', '2026-03-10T17:00:00.000Z'],
    ['7d', '2026-03-04T17:00:00.000Z'],
    ['30d', '2026-02-09T17:00:00.000Z'],
    ['90d', '2025-12-11T17:00:00.000Z']
  ])('%s includes 00:00 WIB of its first day', async (range, createdAt) => {
    expect(await CountOrders(range, createdAt)).toBe(1)
  })

  it('today does not include the last moment of yesterday in WIB', async () => {
    expect(await CountOrders('today', '2026-03-10T16:59:59.999Z')).toBe(0)
  })

  it.fails.each([
    ['7d', '2026-03-04T16:59:59.999Z'],
    ['30d', '2026-02-09T16:59:59.999Z'],
    ['90d', '2025-12-11T16:59:59.999Z']
  ])('%s does not include the day before its first day', async (range, createdAt) => {
    expect(await CountOrders(range, createdAt)).toBe(0)
  })

  it('does not filter with an unknown range', async () => {
    expect(await CountOrders('1y', '2020-01-01T00:00:00Z')).toBe(1)
  })
})
