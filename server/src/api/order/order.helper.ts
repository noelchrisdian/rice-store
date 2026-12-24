import dayjs from 'dayjs'
import mongoose from 'mongoose'
import { createHash, timingSafeEqual } from 'node:crypto'

import type { UserAuthentication } from '../../shared/types/user.type.ts'
import type {
  OrderCreateResponse,
  OrderDetail,
  OrderDocument,
  OrderPaginationResponse,
  OrderPopulatedDetail,
  OrderRequest
} from './order.type.ts'
import { AddressModel as Addresses } from '../address/address.model.ts'
import { CalculateStoreDistance } from '../address/address.utils.ts'
import { CartModel as Carts } from '../cart/cart.model.ts'
import {
  ApplyMidtransStatus,
  CancelOrderLocally,
  CancelSnapSession,
  CloseMidtransPayment,
  CreateMidtransSnap,
  CreateReservedStocks,
  GetCheckoutCart,
  InitializeMidtransClient,
  OrderFilterOptions
} from './order.utils.ts'
import { ErrorResponse } from '../../shared/error/error_response.ts'
import { GetIO } from '../../shared/service/socket_io.service.ts'
import { LogError } from '../../shared/service/error_log.service.ts'
import { MIDTRANS_CONFIG, STORE } from '../../core/config.ts'
import { OrderModel as Orders } from './order.model.ts'
import { UserModel as Users } from '../users/user.model.ts'

const GetOrdersHelper = async (
  limit: number,
  page: number,
  range: string,
  status: string,
  user: UserAuthentication
): Promise<OrderPaginationResponse> => {
  const filter = { ...OrderFilterOptions(range, status), user: user.id }
  const skip = (page - 1) * limit

  const [orders, total] = await Promise.all([
    Orders.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('-__v')
      .populate('products.product', 'name images')
      .lean(),
    Orders.countDocuments(filter)
  ])

  const totalPages = Math.ceil(total / limit)
  return {
    orders,
    meta: {
      total,
      page,
      limit,
      totalPages
    }
  }
}

const FindOrderHelper = async (id: string, user: UserAuthentication): Promise<OrderDetail> => {
  const order = await Orders.findById(id)
    .populate<
      Pick<OrderPopulatedDetail, 'products'>
    >('products.product', 'name slug images weightPerUnit')
    .populate<Pick<OrderPopulatedDetail, 'user'>>('user', 'name phoneNumber email')
    .lean()
  if (!order) throw new ErrorResponse(404, 'ORDER NOT FOUND')
  if (String(order.user?._id) !== user.id) throw new ErrorResponse(403, 'USER NOT AUTHORIZED')

  return order
}

const CreateOrderHelper = async (
  data: OrderRequest,
  reqUser: UserAuthentication
): Promise<OrderCreateResponse> => {
  const user = await Users.findById(reqUser.id).lean()
  if (!user) throw new ErrorResponse(404, 'USER NOT FOUND')

  const session = await mongoose.startSession()
  let created
  try {
    created = await session.withTransaction(async () => {
      const address = await Addresses.findById(data.address).session(session).lean()
      if (!address) throw new ErrorResponse(404, 'Alamat pengiriman tidak ditemukan')
      if (String(address.user) !== reqUser.id) throw new ErrorResponse(403, 'USER NOT AUTHORIZED')
      if (CalculateStoreDistance(address.latitude, address.longitude) > STORE.DELIVERY_RADIUS_KM)
        throw new ErrorResponse(400, 'Alamat pengiriman berada di luar jangkauan pengiriman')

      const cart = await GetCheckoutCart(reqUser, session)
      const reservedStocks = await CreateReservedStocks(cart, session)

      const items = cart.products.map((item) => ({
        product: item.product._id,
        name: item.product.name,
        price: item.product.price,
        weightPerUnit: item.product.weightPerUnit,
        quantity: item.quantity
      }))
      const _id = new mongoose.Types.ObjectId()
      const [order] = await Orders.create(
        [
          {
            _id,
            user: reqUser.id,
            products: items,
            reservedStocks,
            totalPrice: items.reduce((acc, item) => acc + item.price * item.quantity, 0),
            payment: {
              method: 'midtrans',
              status: 'pending',
              expiryTime: dayjs().add(24, 'hour').toDate(),
              midtransOrderID: String(_id)
            },
            shipping: {
              status: 'pending',
              address: {
                recipientName: address.recipientName,
                phoneNumber: address.phoneNumber,
                fullAddress: address.fullAddress,
                latitude: address.latitude,
                longitude: address.longitude,
                notes: address.notes
              }
            }
          }
        ],
        { session }
      )
      if (!order) throw new ErrorResponse(500, 'FAILED TO CREATE ORDER')

      await Carts.updateOne({ _id: cart._id }, { $set: { products: [] } }, { session })
      return { order, address }
    })
  } finally {
    await session.endSession()
  }

  const { order, address } = created
  let snap
  try {
    snap = await CreateMidtransSnap(
      {
        _id: order._id,
        totalPrice: order.totalPrice,
        expiryTime: order.payment?.expiryTime ?? new Date(),
        address,
        items: order.products.map((item) => ({
          product: item.product,
          name: item.name ?? '',
          price: item.price ?? 0,
          quantity: item.quantity
        }))
      },
      user
    )
  } catch (error) {
    await CancelOrderLocally(String(order._id), 'cancel', true).catch((undoError) =>
      LogError(undoError, { source: 'ORDER UNDO', reference: String(order._id) })
    )
    throw error
  }

  const saved = await Orders.updateOne(
    { _id: order._id, 'payment.status': 'pending' },
    { $set: { 'payment.midtransTransactionID': snap.token } }
  )
  if (saved.matchedCount === 0) {
    await CancelSnapSession(snap.token).catch((cancelError) =>
      LogError(cancelError, { source: 'SNAP CANCEL', reference: String(order._id) })
    )
    throw new ErrorResponse(400, 'Pesanan sudah tidak menunggu pembayaran')
  }

  GetIO().to('admin').emit('orders:event', { orderID: order._id, type: 'CREATED' })

  return {
    orderID: order._id,
    snap
  }
}

const MidtransWebhookHelper = async (data: Record<string, unknown> = {}): Promise<void> => {
  const { order_id, status_code, gross_amount, signature_key } = data
  const expected = createHash('sha512')
    .update(`${order_id}${status_code}${gross_amount}${MIDTRANS_CONFIG.SERVER_KEY}`)
    .digest()
  const received = Buffer.from(String(signature_key), 'hex')
  if (received.length !== expected.length || !timingSafeEqual(received, expected))
    throw new ErrorResponse(403, 'INVALID SIGNATURE')

  try {
    const client = InitializeMidtransClient()
    const statusResponse = await client.transaction.notification(data)
    await ApplyMidtransStatus(statusResponse)
  } catch (error) {
    LogError(error, { source: 'WEBHOOK', reference: String(order_id) })
    throw error
  }
}

const CancelOrderHelper = async (id: string, user: UserAuthentication): Promise<OrderDocument> => {
  const order = await Orders.findById(id)
  if (!order) throw new ErrorResponse(404, 'ORDER NOT FOUND')
  if (!order.payment || !order.shipping) throw new ErrorResponse(500, 'INVALID ORDER STATE')
  if (!order.user.equals(user.id)) throw new ErrorResponse(403, 'USER NOT AUTHORIZED')
  if (order.payment.status !== 'pending')
    throw new ErrorResponse(400, 'Hanya pesanan yang belum dibayar yang dapat dibatalkan')

  const paid = await CloseMidtransPayment(String(order._id), order.payment.midtransTransactionID)
  if (paid) {
    await ApplyMidtransStatus(paid)
    throw new ErrorResponse(400, 'Pesanan sudah dibayar')
  }

  const cancelled = await CancelOrderLocally(id, 'cancel')
  if (!cancelled) {
    const closed = await Orders.findById(id)
    if (closed?.payment && ['cancel', 'expire'].includes(closed.payment.status)) return closed

    throw new ErrorResponse(400, 'Hanya pesanan yang belum dibayar yang dapat dibatalkan')
  }

  GetIO().to('admin').emit('orders:event', { orderID: cancelled._id, type: 'CANCELLED' })

  return cancelled
}

const ExpireOrdersHelper = async (): Promise<void> => {
  const orders = await Orders.find({
    'payment.status': 'pending',
    'payment.expiryTime': { $lte: new Date() }
  })
    .select('payment.midtransTransactionID')
    .lean()

  for (const order of orders) {
    try {
      const id = String(order._id)
      const paid = await CloseMidtransPayment(id, order.payment?.midtransTransactionID)
      if (paid) {
        await ApplyMidtransStatus(paid)
        continue
      }

      const expired = await CancelOrderLocally(id, 'expire')
      if (expired) {
        GetIO().to('admin').emit('orders:event', { orderID: expired._id, type: 'CANCELLED' })
      }
    } catch (error) {
      LogError(error, { source: 'ORDER EXPIRY', reference: String(order._id) })
    }
  }
}

const StartOrderExpiryJob = (): NodeJS.Timeout => {
  let running = false
  const run = async () => {
    if (running) return
    running = true
    try {
      await ExpireOrdersHelper()
    } catch (error) {
      LogError(error, { source: 'ORDER EXPIRY' })
    } finally {
      running = false
    }
  }

  void run()
  return setInterval(run, 5 * 60 * 1000).unref()
}

export {
  CancelOrderHelper,
  CreateOrderHelper,
  ExpireOrdersHelper,
  FindOrderHelper,
  GetOrdersHelper,
  MidtransWebhookHelper,
  StartOrderExpiryJob
}
