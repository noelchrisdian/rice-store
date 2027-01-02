import type { ClientSession, Types } from 'mongoose'
import dayjs from 'dayjs'
import midtransClient from 'midtrans-client'
import mongoose from 'mongoose'
import utc from 'dayjs/plugin/utc.js'

import type { MidtransCore, MidtransSnap } from '../../shared/types/midtrans.type.ts'
import type {
  Order,
  OrderDocument,
  OrderMidtransUser,
  OrderPopulatedCart,
  OrderPopulatedItem,
  OrderSnap,
  OrderSnapInput
} from './order.type.ts'
import type { UserAuthentication } from '../../shared/types/user.type.ts'
import { CartModel as Carts } from '../cart/cart.model.ts'
import { CLIENT_ORIGIN, MIDTRANS_CONFIG } from '../../core/config.ts'
import { InventoryModel as Inventories } from '../inventory/inventory.model.ts'
import { ErrorResponse } from '../../shared/error/error_response.ts'
import { GetIO } from '../../shared/service/socket_io.service.ts'
import { LogError } from '../../shared/service/error_log.service.ts'
import { OrderModel as Orders } from './order.model.ts'

dayjs.extend(utc)

type OrderEventType = 'PAID' | 'CANCELLED' | 'LATE_PAYMENT' | 'PAYMENT_REVERSED'
type MidtransStatus = Record<string, any>

const InitializeMidtransClient = (): MidtransCore => {
  const core = new midtransClient.CoreApi({
    isProduction: false,
    serverKey: MIDTRANS_CONFIG.SERVER_KEY,
    clientKey: MIDTRANS_CONFIG.CLIENT_KEY
  }) as MidtransCore
  core.httpClient.http_client.defaults.timeout = 10_000

  return core
}

// *************** GET ORDERS HELPER ***************
const OrderFilterOptions = (range?: string, status?: string): Record<string, unknown> => {
  const filter: Record<string, unknown> = {}
  if (status) {
    switch (status) {
      case 'pending':
        filter['payment.status'] = 'pending'
        filter['payment.method'] = { $ne: 'cod' }
        break
      case 'failed':
        filter['payment.status'] = { $in: ['deny', 'cancel', 'failure', 'expire'] }
        break
      case 'processing':
      case 'shipped':
      case 'delivered':
        filter['payment.status'] = { $in: ['settlement', 'capture', 'pending'] }
        filter['shipping.status'] = status
        break
    }
  }

  if (range) {
    let startDate
    const today = dayjs.utc().add(7, 'hour').startOf('day').subtract(7, 'hour')
    const endDate = today.add(1, 'day').subtract(1, 'ms').toDate()

    switch (range) {
      case 'today':
        startDate = today.toDate()
        break
      case '7d':
        startDate = today.subtract(6, 'day').toDate()
        break
      case '30d':
        startDate = today.subtract(29, 'day').toDate()
        break
      case '90d':
        startDate = today.subtract(89, 'day').toDate()
        break
      default:
        break
    }

    if (startDate) {
      filter.createdAt = { $gte: startDate, $lte: endDate }
    }
  }

  return filter
}

// *************** CREATE ORDER HELPERS ***************
const GetCheckoutCart = async (
  user: UserAuthentication,
  session: ClientSession
): Promise<OrderPopulatedCart> => {
  const cart = await Carts.findOne({ user: user.id })
    .populate<{ products: OrderPopulatedItem[] }>({
      path: 'products.product',
      select: 'name sizes'
    })
    .session(session)
  if (!cart || cart.products.length === 0) throw new ErrorResponse(400, 'Keranjang Anda kosong')

  const products = cart.products.map((item) => {
    const size = item.product?.sizes.find(
      ({ weightPerUnit }) => weightPerUnit === item.weightPerUnit
    )
    if (!item.product || !size) {
      throw new ErrorResponse(
        400,
        'Ada produk di keranjang yang sudah tidak tersedia. Muat ulang keranjang, lalu coba lagi'
      )
    }
    return {
      product: item.product,
      weightPerUnit: size.weightPerUnit,
      price: size.price,
      quantity: item.quantity
    }
  })

  return { _id: cart._id, products }
}

const CreateReservedStocks = async (
  cart: OrderPopulatedCart,
  session: ClientSession
): Promise<{ inventory: Types.ObjectId; quantity: number }[]> => {
  const productIds = cart.products.map((item) => item.product._id)
  const inventories = await Inventories.find({
    product: { $in: productIds },
    remaining: { $gt: 0 },
    expiredAt: { $gt: new Date() }
  })
    .sort({ receivedAt: 1 })
    .session(session)
  const inventoriesMap: Record<string, typeof inventories> = {}
  for (const inventory of inventories) {
    const key = String(inventory.product)
    if (!inventoriesMap[key]) inventoriesMap[key] = []
    inventoriesMap[key].push(inventory)
  }

  const reservedStocks = []
  const products = new Map(cart.products.map(({ product }) => [String(product._id), product]))
  for (const [id, product] of products) {
    const productInventories = inventoriesMap[id] || []
    let requiredKg = cart.products
      .filter((item) => String(item.product._id) === id)
      .reduce((acc, item) => acc + item.quantity * item.weightPerUnit, 0)
    const totalStock = productInventories.reduce((acc, inventory) => acc + inventory.remaining, 0)

    if (requiredKg > totalStock)
      throw new ErrorResponse(400, `Stok tidak mencukupi untuk ${product.name}`)

    for (const inventory of productInventories) {
      if (requiredKg <= 0) break

      const take = Math.min(inventory.remaining, requiredKg)
      if (take <= 0) continue

      const updated = await Inventories.findOneAndUpdate(
        { _id: inventory._id, remaining: { $gte: take } },
        {
          $inc: { remaining: -take },
          $set: { status: inventory.remaining - take <= 0 ? 'depleted' : 'available' }
        },
        { session, new: true }
      )

      if (!updated) {
        throw new ErrorResponse(400, `Stok tidak mencukupi untuk ${product.name}`)
      }

      requiredKg -= take
      reservedStocks.push({
        inventory: inventory._id,
        quantity: take
      })
    }
  }

  return reservedStocks
}

const CreateMidtransSnap = async (
  order: OrderSnapInput,
  user: OrderMidtransUser
): Promise<OrderSnap> => {
  const snap = new midtransClient.Snap({
    isProduction: false,
    serverKey: MIDTRANS_CONFIG.SERVER_KEY,
    clientKey: MIDTRANS_CONFIG.CLIENT_KEY
  }) as MidtransSnap
  snap.httpClient.http_client.defaults.timeout = 10_000

  const clientURL = `${CLIENT_ORIGIN}/pesanan/konfirmasi?order_id=${order._id}`
  const startTime = dayjs().utcOffset(7).format('YYYY-MM-DD HH:mm:ss ZZ')
  const duration = Math.max(1, Math.ceil(dayjs(order.expiryTime).diff(dayjs(), 'minute', true)))
  const codes = {
    qris: 'other_qris',
    gopay: 'gopay',
    shopeepay: 'shopeepay',
    bca: 'bca_va',
    bri: 'bri_va',
    bni: 'bni_va',
    mandiri: 'echannel'
  }
  const parameter = {
    enabled_payments: [codes[order.paymentMethod]],
    transaction_details: {
      order_id: String(order._id),
      gross_amount: order.totalPrice + order.fee
    },
    customer_details: {
      first_name: user.name.slice(0, 30),
      email: user.email,
      phone: user.phoneNumber,
      billing_address: {
        first_name: user.name.slice(0, 30),
        email: user.email,
        phone: user.phoneNumber,
        address: order.address.fullAddress
      },
      shipping_address: {
        first_name: order.address.recipientName.slice(0, 30),
        email: user.email,
        phone: order.address.phoneNumber,
        address: order.address.fullAddress
      }
    },
    item_details: [
      ...order.items.map(({ product, weightPerUnit, price, quantity }) => {
        const size = ` ${weightPerUnit} kg`
        return {
          id: `${product._id}-${weightPerUnit}`,
          name: product.name.slice(0, 50 - size.length) + size,
          quantity,
          price,
          merchant_name: 'Toko Beras AD'
        }
      }),
      { id: 'shipping', name: 'Ongkos kirim', quantity: 1, price: order.fee }
    ],
    expiry: { start_time: startTime, unit: 'minutes', duration },
    page_expiry: { unit: 'minutes', duration },
    callbacks: {
      finish: clientURL
    },
    ...(order.paymentMethod === 'gopay' && {
      gopay: { enable_callback: true, callback_url: clientURL }
    }),
    ...(order.paymentMethod === 'shopeepay' && {
      shopeepay: { callback_url: clientURL }
    })
  }

  try {
    return await snap.createTransaction(parameter)
  } catch (error) {
    LogError(error, { source: 'PAYMENT CREATION', reference: String(order._id) })
    throw new ErrorResponse(400, 'Pembayaran gagal diproses. Silakan coba lagi')
  }
}

// *************** MIDTRANS PAYMENT HELPERS ***************
const UnclearPayment = (reason: unknown): ErrorResponse => {
  const error = new ErrorResponse(
    502,
    'Status pembayaran belum dapat dipastikan. Silakan coba lagi nanti'
  )
  error.cause = reason instanceof Error ? reason : new Error(String(reason))
  Error.captureStackTrace(error, UnclearPayment)
  return error
}

const CancelSnapSession = async (token: string): Promise<boolean> => {
  const auth = Buffer.from(`${MIDTRANS_CONFIG.SERVER_KEY}:`).toString('base64')
  let response: Response
  let body: { error_messages?: string[] } = {}
  try {
    const url = `https://app.sandbox.midtrans.com/snap/v1/transactions/${token}/cancel`
    response = await fetch(url, {
      method: 'POST',
      headers: { Accept: 'application/json', Authorization: `Basic ${auth}` },
      signal: AbortSignal.timeout(10_000)
    })
    body = await response.json().catch(() => ({}))
  } catch (error) {
    throw UnclearPayment(error)
  }

  const messages = (body.error_messages ?? []).map((message) => message.toLowerCase())
  const closed = messages.some((m) => m.includes('already canceled') || m.includes('not found'))
  if (response.ok || closed) return false
  if (messages.some((m) => m.includes('on progress'))) return true

  throw UnclearPayment(`snap cancel ${response.status} ${messages.join(', ')}`)
}

const GetMidtransStatus = async (orderId: string): Promise<MidtransStatus | null> => {
  try {
    return await InitializeMidtransClient().transaction.status(orderId)
  } catch (error) {
    if (String((error as { httpStatusCode?: unknown }).httpStatusCode) === '404') return null
    throw UnclearPayment(error)
  }
}

const CloseMidtransPayment = async (
  orderId: string,
  token?: string | null
): Promise<MidtransStatus | null> => {
  const onProgress = token ? await CancelSnapSession(token) : false

  const status = await GetMidtransStatus(orderId)
  if (!status) {
    if (onProgress) throw UnclearPayment('on progress but no transaction')
    return null
  }

  if (
    status.transaction_status === 'settlement' ||
    (status.transaction_status === 'capture' && status.fraud_status === 'accept')
  ) {
    return status
  }
  if (status.transaction_status === 'capture') throw UnclearPayment('capture is under challenge')
  if (['cancel', 'deny', 'expire', 'failure'].includes(status.transaction_status)) return null

  try {
    await InitializeMidtransClient().transaction.cancel(orderId)
  } catch (error) {
    throw UnclearPayment(error)
  }

  return null
}

const ApplyMidtransStatus = async (status: MidtransStatus): Promise<void> => {
  const { fraud_status, order_id, transaction_id, transaction_status } = status
  const paid =
    transaction_status === 'settlement' ||
    (transaction_status === 'capture' && fraud_status === 'accept')

  const session = await mongoose.startSession()
  try {
    const event = await session.withTransaction(async () => {
      const order = await Orders.findById(order_id).session(session)
      if (!order) throw new ErrorResponse(404, 'ORDER NOT FOUND')
      if (!order.payment || !order.shipping) throw new ErrorResponse(500, 'INVALID ORDER STATE')

      let event: OrderEventType | null = null
      if (order.payment.status === 'pending') {
        if (paid) {
          order.payment.status = transaction_status
          order.payment.paidAt = new Date()
          order.payment.midtransTransactionID = transaction_id
          order.shipping.status = 'processing'
          event = 'PAID'
        } else if (['cancel', 'expire'].includes(transaction_status)) {
          if (order.reservedStocks.length > 0) await RestoreReservedStocks(order, session)
          if (transaction_status === 'cancel' && dayjs().isBefore(order.payment.expiryTime))
            await RestoreCart(order, session)
          order.payment.status = transaction_status
          order.payment.midtransTransactionID = transaction_id
          order.shipping.status = 'cancelled'
          event = 'CANCELLED'
        }
      } else if (
        paid &&
        ['cancel', 'expire', 'deny', 'failure'].includes(order.payment.status) &&
        !order.payment.latePaymentAt
      ) {
        order.payment.latePaymentAt = new Date()
        order.payment.midtransTransactionID = transaction_id
        event = 'LATE_PAYMENT'
      } else if (
        transaction_status === 'deny' &&
        transaction_id === order.payment.midtransTransactionID &&
        (order.payment.paidAt || order.payment.latePaymentAt) &&
        !order.payment.reversedAt
      ) {
        order.payment.reversedAt = new Date()
        if (order.payment.paidAt) order.payment.status = transaction_status
        if (order.shipping.status === 'processing') {
          await RestoreReservedStocks(order, session)
          order.shipping.status = 'cancelled'
        }
        event = 'PAYMENT_REVERSED'
      }

      if (event) {
        order.payment.history.push({
          status: transaction_status,
          transactionID: transaction_id,
          recordedAt: new Date()
        })
        await order.save({ session })
      }
      return event
    })

    if (event) GetIO().to('admin').emit('orders:event', { orderID: order_id, type: event })
  } finally {
    await session.endSession()
  }
}

// *************** CANCEL ORDER HELPERS ***************
const RestoreReservedStocks = async (order: Order, session: ClientSession): Promise<void> => {
  const now = new Date()
  for (const item of order.reservedStocks) {
    await Inventories.updateOne(
      { _id: item.inventory },
      [
        {
          $set: {
            remaining: { $add: ['$remaining', item.quantity] },
            status: { $cond: [{ $gt: ['$expiredAt', now] }, 'available', 'expired'] }
          }
        }
      ],
      { session }
    )
  }

  order.reservedStocks.splice(0, order.reservedStocks.length)
}

const RestoreCart = async (order: Order, session: ClientSession): Promise<void> => {
  for (const { product, weightPerUnit, quantity } of order.products) {
    const { matchedCount } = await Carts.updateOne(
      { user: order.user, products: { $elemMatch: { product, weightPerUnit } } },
      { $inc: { 'products.$.quantity': quantity } },
      { session }
    )
    if (matchedCount === 0) {
      await Carts.updateOne(
        { user: order.user },
        { $push: { products: { product, weightPerUnit, quantity } } },
        { session, upsert: true }
      )
    }
  }
}

const CancelOrderLocally = async (
  orderId: string,
  paymentStatus: 'cancel' | 'expire'
): Promise<OrderDocument | null> => {
  const session = await mongoose.startSession()
  try {
    return await session.withTransaction(async () => {
      const order = await Orders.findById(orderId).session(session)
      if (!order?.payment || !order.shipping || order.payment.status !== 'pending') return null
      if (order.shipping.status === 'shipped') return null

      await RestoreReservedStocks(order, session)
      order.payment.status = paymentStatus
      order.shipping.status = 'cancelled'
      await order.save({ session })

      if (paymentStatus === 'cancel') await RestoreCart(order, session)

      return order
    })
  } finally {
    await session.endSession()
  }
}

export {
  ApplyMidtransStatus,
  CancelOrderLocally,
  CancelSnapSession,
  CloseMidtransPayment,
  CreateMidtransSnap,
  CreateReservedStocks,
  GetCheckoutCart,
  GetMidtransStatus,
  InitializeMidtransClient,
  OrderFilterOptions,
  RestoreReservedStocks
}
