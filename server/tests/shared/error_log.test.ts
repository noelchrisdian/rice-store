import { describe, expect, it, vi } from 'vitest'

import { CreateInventory, CreateProduct, CreateUser } from '../support/data.ts'
import { CreateReservedOrder } from '../order/support.ts'
import {
  ErrorLogModel as ErrorLogs,
  HandleCrash,
  LogError
} from '../../src/shared/service/error_log.service.ts'
import { InventoryModel as Inventories } from '../../src/api/inventory/inventory.model.ts'
import { midtrans } from '../support/midtrans.ts'
import { Request } from '../support/request.ts'
import { ReviewModel as Reviews } from '../../src/api/review/review.model.ts'
import { UserModel as Users } from '../../src/api/users/user.model.ts'

const Saved = (errorID: string) =>
  vi.waitFor(async () => (await ErrorLogs.findOne({ errorID }).orFail()).toObject())

const FailReviews = () =>
  vi.spyOn(Reviews, 'find').mockImplementationOnce(() => {
    throw new Error('find failed')
  })

describe('the log of a 5xx reply', () => {
  it('has the same ID as the reply, and shows where an unknown error happened', async () => {
    FailReviews()

    const { status, body } = await Request('GET', '/reviews')

    expect(status).toBe(500)
    const entry = await Saved(body.errorID)
    expect(entry).toMatchObject({
      message: 'find failed',
      function: 'GetGlobalReviewsHelper',
      location: expect.stringMatching(/^src\/api\/users\/global\/global\.helper\.ts:\d+$/),
      status: 500,
      method: 'GET',
      route: '/reviews',
      createdAt: expect.any(Date)
    })
    expect(entry.stack).toContain('Error: find failed\n    at ')
    expect(entry.user).toBeUndefined()
  })

  it('exists for an error of our own code inside a transaction, with the user', async () => {
    const user = await CreateUser({ role: 'admin' })
    const product = await CreateProduct()
    const inventory = await CreateInventory(product)
    vi.spyOn(Inventories, 'findOneAndUpdate').mockResolvedValueOnce(null)
    const path = `/admin/products/${product._id}/inventories/${inventory._id}`

    const { status, body } = await Request('PUT', path, {
      user,
      body: { quantity: 200, receivedAt: '2026-01-01' }
    })

    expect(status).toBe(500)
    expect(body.message).toBe('FAILED TO UPDATE INVENTORY')
    expect(await Saved(body.errorID)).toMatchObject({
      message: 'FAILED TO UPDATE INVENTORY',
      function: 'UpdateInventoryHelper',
      location: expect.stringMatching(/^src\/api\/inventory\/inventory\.helper\.ts:\d+$/),
      route: path,
      user: user._id
    })
  })

  it('shows the real reason and the caller of an unclear payment status', async () => {
    const print = vi.spyOn(console, 'error')
    const { user, order } = await CreateReservedOrder()
    midtrans.cancelSnap.mockRejectedValue(new Error('fetch failed'))

    const { status, body } = await Request('POST', `/customers/orders/${order._id}/cancel-order`, {
      user
    })

    expect(status).toBe(502)
    expect(await Saved(body.errorID)).toMatchObject({
      message: `${body.message}: fetch failed`,
      function: 'CancelSnapSession',
      status: 502
    })
    expect(print).toHaveBeenCalledOnce()
  })

  it('does not contain the body, the query text or the cookie', async () => {
    const print = vi.spyOn(console, 'error')
    vi.spyOn(Users, 'findOne').mockImplementationOnce(() => {
      throw new Error('find failed')
    })

    const { body } = await Request('POST', '/sign-in?search=query-text', {
      body: { phoneNumber: '+6281234567890', password: 'body-text' },
      headers: { cookie: 'token=cookie-text' }
    })

    const entry = await Saved(body.errorID)
    expect(entry.route).toBe('/sign-in')
    expect(JSON.stringify([entry, print.mock.calls])).not.toMatch(
      /query-text|body-text|cookie-text|81234567890/
    )
  })

  it('does not change the reply when it cannot be saved', async () => {
    const print = vi.spyOn(console, 'error')
    vi.spyOn(ErrorLogs, 'create').mockRejectedValueOnce(new Error('database is down'))
    FailReviews()

    const { status, body } = await Request('GET', '/reviews')

    expect(status).toBe(500)
    expect(body.message).toBe('INTERNAL SERVER ERROR')
    expect(JSON.parse(print.mock.calls[0]![0])).toMatchObject({
      level: 'error',
      errorID: body.errorID,
      message: 'find failed'
    })
    await vi.waitFor(() => expect(print).toHaveBeenCalledTimes(2))
  })
})

it('does not log a 4xx reply', async () => {
  const print = vi.spyOn(console, 'error')

  const { status, body } = await Request('GET', '/products/unknown')

  expect(status).toBe(404)
  expect(body).not.toHaveProperty('errorID')
  expect(print).not.toHaveBeenCalled()
})

describe('LogError', () => {
  it.each([
    ['an object without a trace', { message: 'plain object', http_code: 500 }, 'plain object'],
    ['a text', 'only text', 'only text'],
    ['nothing', undefined, 'undefined']
  ])('accepts %s', async (_name, error, message) => {
    const entry = await Saved(LogError(error))

    expect(entry.message).toBe(message)
    expect(entry.function).toBeUndefined()
    expect(entry.location).toBeUndefined()
  })

  it('makes one entry for the same error', () => {
    const print = vi.spyOn(console, 'error')
    const error = new Error('once')

    expect(LogError(error)).toBe(LogError(error))
    expect(print).toHaveBeenCalledOnce()
  })

  it('keeps an entry for 90 days', async () => {
    expect(await ErrorLogs.collection.indexes()).toContainEqual(
      expect.objectContaining({ key: { createdAt: 1 }, expireAfterSeconds: 7_776_000 })
    )
  })
})

it('stops the server 2 seconds after a crash', async () => {
  const exit = vi.spyOn(process, 'exit').mockImplementation(() => undefined as never)
  vi.useFakeTimers({ toFake: ['setTimeout'] })

  HandleCrash(new Error('crashed'))

  vi.advanceTimersByTime(1999)
  expect(exit).not.toHaveBeenCalled()
  vi.advanceTimersByTime(1)
  expect(exit).toHaveBeenCalledExactlyOnceWith(1)
  vi.useRealTimers()
  await vi.waitFor(async () =>
    expect(await ErrorLogs.find({ source: 'CRASH' }).lean()).toMatchObject([{ message: 'crashed' }])
  )
})
