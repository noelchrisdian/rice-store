import { Types } from 'mongoose'
import { describe, expect, it, vi } from 'vitest'

import { CreateReservedOrder, Notify } from './support.ts'
import { ErrorLogModel as ErrorLogs } from '../../src/shared/service/error_log.service.ts'
import { events } from '../support/events.ts'
import { InventoryModel as Inventories } from '../../src/api/inventory/inventory.model.ts'
import { midtrans, WebhookBody } from '../support/midtrans.ts'
import { OrderModel as Orders } from '../../src/api/order/order.model.ts'
import { Request } from '../support/request.ts'

type Body = Record<string, unknown>

describe('the signature of POST /midtrans-notification', () => {
  it.each<[string, (body: Body) => unknown]>([
    ['another amount', (body) => ({ ...body, gross_amount: '1.00' })],
    [
      'a signature with the server key',
      ({ order_id }) =>
        WebhookBody(String(order_id), 'transaction-1', 1, process.env.MIDTRANS_SERVER_KEY)
    ],
    [
      'a signature with an empty key',
      ({ order_id }) => WebhookBody(String(order_id), 'transaction-1', 1, '')
    ],
    ['a shortened signature', (body) => ({ ...body, signature_key: 'ab' })],
    ['no signature', ({ signature_key: _, ...body }) => body],
    ['an empty signature', (body) => ({ ...body, signature_key: '' })],
    ['a number as signature', (body) => ({ ...body, signature_key: 123 })],
    ['an object as signature', (body) => ({ ...body, signature_key: { $ne: '' } })],
    ['null as signature', (body) => ({ ...body, signature_key: null })],
    ['an empty object', () => ({})],
    ['no body', () => undefined]
  ])('rejects %s without a call to Midtrans', async (_name, change) => {
    const print = vi.spyOn(console, 'error')
    const { order } = await CreateReservedOrder()

    const { status, body } = await Request('POST', '/midtrans-notification', {
      body: change(WebhookBody(String(order._id), 'transaction-1', order.totalPrice))
    })

    expect(status).toBe(403)
    expect(body).toEqual({ data: null, code: 403, message: 'INVALID SIGNATURE' })
    expect(midtrans.status).not.toHaveBeenCalled()
    expect((await Orders.findById(order._id))!.payment!.status).toBe('pending')
    expect(print).not.toHaveBeenCalled()
  })
})

describe('a payment', () => {
  it.each(['settlement', 'capture'])('marks the order as paid after a %s', async (state) => {
    const { order, inventory } = await CreateReservedOrder()

    const { status, body } = await Notify(order, state)

    expect(status).toBe(200)
    expect(body).toEqual({ data: null, code: 200, message: 'Notification received' })
    expect(midtrans.status).toHaveBeenCalledExactlyOnceWith('transaction-1')
    expect(await Orders.findById(order._id).lean()).toMatchObject({
      payment: {
        status: state,
        paidAt: expect.any(Date),
        midtransTransactionID: 'transaction-1',
        history: [{ status: state, transactionID: 'transaction-1', recordedAt: expect.any(Date) }]
      },
      shipping: { status: 'processing' }
    })
    expect((await Inventories.findById(inventory._id))!.remaining).toBe(95)
    expect(events).toEqual([
      { room: 'admin', name: 'orders:event', data: { orderID: String(order._id), type: 'PAID' } }
    ])
  })

  it('uses the state from Midtrans and not the state in the body', async () => {
    const { order } = await CreateReservedOrder()
    const order_id = String(order._id)
    midtrans.status.mockResolvedValue({
      order_id,
      transaction_id: 'transaction-1',
      transaction_status: 'pending'
    })

    const { status } = await Request('POST', '/midtrans-notification', {
      body: {
        ...WebhookBody(order_id, 'transaction-1', order.totalPrice),
        transaction_status: 'settlement',
        fraud_status: 'accept'
      }
    })

    expect(status).toBe(200)
    expect((await Orders.findById(order._id))!.payment!.status).toBe('pending')
    expect(events).toEqual([])
  })

  it.each([
    ['pending', 'accept'],
    ['capture', 'challenge'],
    ['deny', 'deny']
  ])('keeps the order open after %s with fraud status %s', async (state, fraud) => {
    const { order, inventory } = await CreateReservedOrder()

    expect((await Notify(order, state, 'transaction-1', fraud)).status).toBe(200)

    expect(await Orders.findById(order._id).lean()).toEqual(order.toObject())
    expect((await Inventories.findById(inventory._id))!.remaining).toBe(95)
    expect(events).toEqual([])
  })

  it('is accepted after a denied attempt', async () => {
    const { order } = await CreateReservedOrder()
    await Notify(order, 'deny', 'denied-attempt')

    await Notify(order, 'settlement', 'second-attempt')

    expect(await Orders.findById(order._id).lean()).toMatchObject({
      payment: { status: 'settlement', midtransTransactionID: 'second-attempt' },
      shipping: { status: 'processing' }
    })
    expect(events.map(({ data }) => data.type)).toEqual(['PAID'])
  })

  it('changes nothing when the webhook is sent again', async () => {
    const { order } = await CreateReservedOrder()
    await Notify(order, 'settlement')
    const before = await Orders.findById(order._id).lean()

    expect((await Notify(order, 'settlement')).status).toBe(200)

    expect(await Orders.findById(order._id).lean()).toEqual(before)
    expect(events).toHaveLength(1)
  })

  it('counts once when two webhooks arrive at the same time', async () => {
    const { order } = await CreateReservedOrder()

    const replies = await Promise.all([Notify(order, 'settlement'), Notify(order, 'settlement')])

    expect(replies.map(({ status }) => status)).toEqual([200, 200])
    expect((await Orders.findById(order._id))!.payment!.history).toHaveLength(1)
    expect(events.map(({ data }) => data.type)).toEqual(['PAID'])
  })
})

describe('an expired or cancelled payment', () => {
  it.each(['expire', 'cancel'])('closes the order and restores the stock: %s', async (state) => {
    const { order, inventory } = await CreateReservedOrder()

    expect((await Notify(order, state)).status).toBe(200)

    expect(await Orders.findById(order._id).lean()).toMatchObject({
      reservedStocks: [],
      payment: { status: state, history: [{ status: state, transactionID: 'transaction-1' }] },
      shipping: { status: 'cancelled' }
    })
    expect((await Inventories.findById(inventory._id))!.remaining).toBe(100)
    expect(events.map(({ data }) => data.type)).toEqual(['CANCELLED'])
  })

  it('restores the stock once when the webhook is sent again', async () => {
    const { order, inventory } = await CreateReservedOrder()
    await Notify(order, 'expire')

    expect((await Notify(order, 'expire')).status).toBe(200)

    expect((await Inventories.findById(inventory._id))!.remaining).toBe(100)
    expect(events).toHaveLength(1)
  })

  it('restores the stock once when two webhooks arrive at the same time', async () => {
    const { order, inventory } = await CreateReservedOrder()

    const replies = await Promise.all([Notify(order, 'expire'), Notify(order, 'expire')])

    expect(replies.map(({ status }) => status)).toEqual([200, 200])
    expect((await Inventories.findById(inventory._id))!.remaining).toBe(100)
    expect(events).toHaveLength(1)
  })

  it('marks restored stock as expired when the batch expired meanwhile', async () => {
    const { order, inventory } = await CreateReservedOrder()
    await Inventories.updateOne({ _id: inventory._id }, { expiredAt: new Date('2020-01-01') })

    await Notify(order, 'expire')

    expect(await Inventories.findById(inventory._id).lean()).toMatchObject({
      remaining: 100,
      status: 'expired'
    })
  })
})

describe('a webhook that cannot be processed', () => {
  it('gets 404 for an unknown order', async () => {
    const unknown = { _id: new Types.ObjectId(), totalPrice: 50_000 }

    const { status, body } = await Notify(unknown, 'settlement')

    expect(status).toBe(404)
    expect(body).toEqual({ data: null, code: 404, message: 'ORDER NOT FOUND' })
    await vi.waitFor(async () =>
      expect(await ErrorLogs.find({ reference: String(unknown._id) }).lean()).toMatchObject([
        { source: 'WEBHOOK', message: 'ORDER NOT FOUND' }
      ])
    )
  })

  it('gets 500 and changes nothing when Midtrans does not answer', async () => {
    const print = vi.spyOn(console, 'error')
    const { order } = await CreateReservedOrder()
    midtrans.status.mockRejectedValue(new Error('timeout'))

    const { status, body } = await Request('POST', '/midtrans-notification', {
      body: WebhookBody(String(order._id), 'transaction-1', order.totalPrice)
    })

    expect(status).toBe(500)
    expect(print).toHaveBeenCalledOnce()
    await vi.waitFor(async () =>
      expect(await ErrorLogs.findOne({ errorID: body.errorID }).lean()).toMatchObject({
        source: 'WEBHOOK',
        reference: String(order._id),
        message: 'timeout'
      })
    )
    expect(await Orders.findById(order._id).lean()).toEqual(order.toObject())
    expect(events).toEqual([])
  })
})
