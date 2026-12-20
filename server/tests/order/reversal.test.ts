import { describe, expect, it, vi } from 'vitest'

import { CreateReservedOrder, Notify } from './support.ts'
import { events } from '../support/events.ts'
import { InventoryModel as Inventories } from '../../src/api/inventory/inventory.model.ts'
import { OrderModel as Orders } from '../../src/api/order/order.model.ts'

const PAID_AT = new Date('2026-03-10T05:00:00Z')
const LATER = new Date('2026-03-10T06:00:00Z')

describe('a payment on a closed order', () => {
  it.each(['cancel', 'expire'])('is flagged once and keeps the status %s', async (state) => {
    const { order, inventory } = await CreateReservedOrder()
    await Notify(order, state, 'old-attempt')
    vi.useFakeTimers({ toFake: ['Date'], now: PAID_AT })

    expect((await Notify(order, 'settlement', 'late-payment')).status).toBe(200)
    vi.setSystemTime(LATER)
    expect((await Notify(order, 'settlement', 'late-payment')).status).toBe(200)

    const saved = await Orders.findById(order._id).lean()
    expect(saved).toMatchObject({
      payment: {
        status: state,
        latePaymentAt: PAID_AT,
        midtransTransactionID: 'late-payment',
        history: [
          { status: state, transactionID: 'old-attempt' },
          { status: 'settlement', transactionID: 'late-payment', recordedAt: PAID_AT }
        ]
      },
      shipping: { status: 'cancelled' }
    })
    expect(saved!.payment!.paidAt).toBeUndefined()
    expect((await Inventories.findById(inventory._id))!.remaining).toBe(100)
    expect(events.map(({ data }) => data.type)).toEqual(['CANCELLED', 'LATE_PAYMENT'])
  })

  it('can be reversed without restoring stock again', async () => {
    const { order, inventory } = await CreateReservedOrder()
    await Notify(order, 'expire')
    await Notify(order, 'settlement', 'late-payment')

    await Notify(order, 'deny', 'late-payment')

    expect((await Orders.findById(order._id))!.payment!.reversedAt).toBeInstanceOf(Date)
    expect((await Inventories.findById(inventory._id))!.remaining).toBe(100)
    expect(events.at(-1)!.data.type).toBe('PAYMENT_REVERSED')
  })
})

describe('a reversed payment', () => {
  it('cancels an order that is not shipped, restores stock and keeps the history', async () => {
    const { order, inventory } = await CreateReservedOrder()
    vi.useFakeTimers({ toFake: ['Date'], now: PAID_AT })
    await Notify(order, 'settlement')
    const paid = await Orders.findById(order._id).lean()
    vi.setSystemTime(LATER)

    expect((await Notify(order, 'deny')).status).toBe(200)

    expect(await Orders.findById(order._id).lean()).toMatchObject({
      reservedStocks: [],
      payment: {
        status: 'deny',
        paidAt: PAID_AT,
        reversedAt: LATER,
        history: [
          paid!.payment!.history[0],
          { status: 'deny', transactionID: 'transaction-1', recordedAt: LATER }
        ]
      },
      shipping: { status: 'cancelled' }
    })
    expect((await Inventories.findById(inventory._id))!.remaining).toBe(100)
    expect(events.map(({ data }) => data.type)).toEqual(['PAID', 'PAYMENT_REVERSED'])
  })

  it.each(['shipped', 'delivered'])('does not restore the stock of a %s order', async (state) => {
    const { order, inventory } = await CreateReservedOrder({
      payment: { status: 'settlement', paidAt: PAID_AT, midtransTransactionID: 'transaction-1' },
      shipping: { status: state }
    })

    await Notify(order, 'deny')

    expect(await Orders.findById(order._id).lean()).toMatchObject({
      payment: { status: 'deny', paidAt: PAID_AT, reversedAt: expect.any(Date) },
      shipping: { status: state }
    })
    expect((await Inventories.findById(inventory._id))!.remaining).toBe(95)
    expect(events.map(({ data }) => data.type)).toEqual(['PAYMENT_REVERSED'])
  })

  it('is recorded once when the webhook is sent again', async () => {
    const { order, inventory } = await CreateReservedOrder()
    await Notify(order, 'settlement')
    await Notify(order, 'deny')
    const before = await Orders.findById(order._id).lean()

    await Notify(order, 'deny')

    expect(await Orders.findById(order._id).lean()).toEqual(before)
    expect((await Inventories.findById(inventory._id))!.remaining).toBe(100)
    expect(events).toHaveLength(2)
  })

  it.each([
    ['a deny of another transaction', 'deny', 'other-attempt'],
    ['a refund', 'refund', 'transaction-1'],
    ['a partial refund', 'partial_refund', 'transaction-1']
  ])('is not the result of %s', async (_name, state, transactionID) => {
    const { order, inventory } = await CreateReservedOrder()
    await Notify(order, 'settlement')
    const before = await Orders.findById(order._id).lean()

    expect((await Notify(order, state, transactionID)).status).toBe(200)

    expect(await Orders.findById(order._id).lean()).toEqual(before)
    expect((await Inventories.findById(inventory._id))!.remaining).toBe(95)
    expect(events).toHaveLength(1)
  })
})
