import { describe, expect, it, vi } from 'vitest'

import { CartModel as Carts } from '../../src/api/cart/cart.model.ts'
import { CreateReservedOrder, Notify } from './support.ts'
import { ErrorLogModel as ErrorLogs } from '../../src/shared/service/error_log.service.ts'
import { events } from '../support/events.ts'
import { ExpireOrdersHelper, StartOrderExpiryJob } from '../../src/api/order/order.helper.ts'
import { InventoryModel as Inventories } from '../../src/api/inventory/inventory.model.ts'
import { midtrans, MidtransFailure } from '../support/midtrans.ts'
import { OrderModel as Orders } from '../../src/api/order/order.model.ts'

const PAST = new Date('2020-01-01')
const FIVE_MINUTES = 5 * 60 * 1000

describe('the expiry of unpaid orders', () => {
  it('closes an overdue order and its payment page, and restores the stock', async () => {
    const { order, inventory } = await CreateReservedOrder({ payment: { expiryTime: PAST } })

    await ExpireOrdersHelper()

    expect(await Orders.findById(order._id).lean()).toMatchObject({
      reservedStocks: [],
      payment: { status: 'expire' },
      shipping: { status: 'cancelled' }
    })
    expect((await Inventories.findById(inventory._id))!.remaining).toBe(100)
    expect(midtrans.cancelSnap).toHaveBeenCalledExactlyOnceWith(`snap-${order._id}`)
    expect(events).toEqual([
      {
        room: 'admin',
        name: 'orders:event',
        data: { orderID: String(order._id), type: 'CANCELLED' }
      }
    ])
  })

  it('does not fill the cart, also when Midtrans reports the cancellation first', async () => {
    const { order, inventory } = await CreateReservedOrder({ payment: { expiryTime: PAST } })
    midtrans.status.mockResolvedValue({ transaction_status: 'pending' })
    midtrans.cancel.mockImplementation(async () => {
      await Notify(order, 'cancel')
      return { transaction_status: 'cancel' }
    })

    await ExpireOrdersHelper()

    expect((await Orders.findById(order._id))!.shipping!.status).toBe('cancelled')
    expect((await Inventories.findById(inventory._id))!.remaining).toBe(100)
    expect(await Carts.countDocuments()).toBe(0)
  })

  it('closes an order that never got a payment page', async () => {
    const { order, inventory } = await CreateReservedOrder({
      payment: { expiryTime: PAST, midtransTransactionID: undefined }
    })

    await ExpireOrdersHelper()

    expect((await Orders.findById(order._id))!.payment!.status).toBe('expire')
    expect((await Inventories.findById(inventory._id))!.remaining).toBe(100)
    expect(midtrans.cancelSnap).not.toHaveBeenCalled()
  })

  it.each([
    ['1 ms after', '2026-03-10T04:59:59.999Z', 'expire'],
    ['1 ms before', '2026-03-10T05:00:00.001Z', 'pending']
  ])('follows the time limit: %s it, the status is %s', async (_name, expiryTime, expected) => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-03-10T05:00:00Z') })
    const { order } = await CreateReservedOrder({ payment: { expiryTime: new Date(expiryTime) } })

    await ExpireOrdersHelper()

    expect((await Orders.findById(order._id))!.payment!.status).toBe(expected)
  })

  it.each(['settlement', 'capture', 'cancel', 'deny'])(
    'does not change an order with payment status %s',
    async (status) => {
      const { order, inventory } = await CreateReservedOrder({
        payment: { status, expiryTime: PAST }
      })

      await ExpireOrdersHelper()

      expect(await Orders.findById(order._id).lean()).toEqual(order.toObject())
      expect((await Inventories.findById(inventory._id))!.remaining).toBe(95)
    }
  )

  it('applies a payment that was made just in time', async () => {
    const { order, inventory } = await CreateReservedOrder({ payment: { expiryTime: PAST } })
    midtrans.status.mockResolvedValue({
      order_id: String(order._id),
      transaction_id: 'transaction-1',
      transaction_status: 'settlement'
    })

    await ExpireOrdersHelper()

    expect(await Orders.findById(order._id).lean()).toMatchObject({
      payment: { status: 'settlement' },
      shipping: { status: 'processing' }
    })
    expect((await Inventories.findById(inventory._id))!.remaining).toBe(95)
    expect(events.map(({ data }) => data.type)).toEqual(['PAID'])
  })

  it('continues with the other orders when one fails', async () => {
    const first = await CreateReservedOrder({ payment: { expiryTime: PAST } })
    const failing = await CreateReservedOrder({ payment: { expiryTime: PAST } })
    const last = await CreateReservedOrder({ payment: { expiryTime: PAST } })
    midtrans.cancelSnap.mockImplementation(async (token) => {
      if (token === `snap-${failing.order._id}`) throw new Error('timeout')
      return { status: 200, body: {} }
    })

    await ExpireOrdersHelper()

    expect((await Orders.findById(first.order._id))!.payment!.status).toBe('expire')
    expect((await Orders.findById(last.order._id))!.payment!.status).toBe('expire')
    expect(await Orders.findById(failing.order._id).lean()).toEqual(failing.order.toObject())
    expect((await Inventories.findById(failing.inventory._id))!.remaining).toBe(95)
    await vi.waitFor(async () =>
      expect(
        await ErrorLogs.find({ reference: String(failing.order._id) }).lean()
      ).toMatchObject([
        {
          source: 'ORDER EXPIRY',
          message: expect.stringContaining('timeout'),
          function: 'CancelSnapSession'
        }
      ])
    )
  })
})

describe('a notification that never arrived', () => {
  const FUTURE = new Date('2100-01-01')

  it('marks the order as paid before its time limit', async () => {
    const { order, inventory } = await CreateReservedOrder({ payment: { expiryTime: FUTURE } })
    midtrans.status.mockResolvedValue({
      order_id: String(order._id),
      transaction_id: 'transaction-1',
      transaction_status: 'settlement'
    })

    await ExpireOrdersHelper()

    expect(await Orders.findById(order._id).lean()).toMatchObject({
      payment: {
        status: 'settlement',
        paidAt: expect.any(Date),
        midtransTransactionID: 'transaction-1'
      },
      shipping: { status: 'processing' }
    })
    expect((await Inventories.findById(inventory._id))!.remaining).toBe(95)
    expect(midtrans.cancelSnap).not.toHaveBeenCalled()
    expect(events.map(({ data }) => data.type)).toEqual(['PAID'])
  })

  it.each<[string, (id: string) => void]>([
    [
      'the buyer has not chosen a payment yet',
      () => midtrans.status.mockRejectedValue(MidtransFailure('404' as never, 'Not found'))
    ],
    [
      'the payment is pending',
      (order_id) =>
        midtrans.status.mockResolvedValue({ order_id, transaction_status: 'pending' })
    ]
  ])('changes and logs nothing when %s', async (_name, answer) => {
    const { order } = await CreateReservedOrder({ payment: { expiryTime: FUTURE } })
    answer(String(order._id))
    const print = vi.spyOn(console, 'error')

    await ExpireOrdersHelper()

    expect(midtrans.status).toHaveBeenCalledExactlyOnceWith(String(order._id))
    expect(await Orders.findById(order._id).lean()).toEqual(order.toObject())
    expect(midtrans.cancelSnap).not.toHaveBeenCalled()
    expect(midtrans.cancel).not.toHaveBeenCalled()
    expect(print).not.toHaveBeenCalled()
  })

  it('does not ask Midtrans about a COD order', async () => {
    await CreateReservedOrder({ payment: { method: 'cod', expiryTime: undefined } })

    await ExpireOrdersHelper()

    expect(midtrans.status).not.toHaveBeenCalled()
  })
})

describe('StartOrderExpiryJob', () => {
  it('runs at the start and every 5 minutes, but never twice at the same time', async () => {
    await CreateReservedOrder({ payment: { expiryTime: PAST } })
    const { promise, resolve } = Promise.withResolvers<void>()
    midtrans.cancelSnap.mockImplementation(async () => {
      await promise
      return { status: 200, body: {} }
    })
    const find = vi.spyOn(Orders, 'find')
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })

    const job = StartOrderExpiryJob()
    try {
      expect(find).toHaveBeenCalledOnce()

      vi.advanceTimersByTime(FIVE_MINUTES)
      expect(find).toHaveBeenCalledOnce()

      resolve()
      while (events.length === 0) await new Promise((done) => setTimeout(done, 10))

      vi.advanceTimersByTime(FIVE_MINUTES)
      expect(find).toHaveBeenCalledTimes(2)
    } finally {
      clearInterval(job)
    }
  })
})
