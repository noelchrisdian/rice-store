import dayjs from 'dayjs'
import mongoose from 'mongoose'

import type { UserAuthentication } from '../../shared/types/user.type.ts'
import type {
  OrderCreateResponse,
  OrderDetail,
  OrderDocument,
  OrderPaginationResponse,
  OrderPopulatedDetail
} from './order.type.ts'
import { CartModel as Carts } from '../cart/cart.model.ts'
import {
  ApplyMidtransStatus,
  CancelOrderLocally,
  CancelSnapSession,
  CloseMidtransPayment,
  CreateMidtransSnap,
  CreateReservedStocks,
  EmitOrderEvent,
  GetCart,
  InitializeMidtransClient,
  OrderFilterOptions
} from './order.utils.ts'
import { ErrorResponse } from '../../shared/error/error_response.ts'
import { OrderModel as Orders } from './order.model.ts'
import { UserModel as Users } from '../users/user.model.ts'

const GetOrdersHelper = async (
  limit: number,
  page: number,
  range: string,
  status: string,
  user: UserAuthentication
): Promise<OrderPaginationResponse> => {
  const filter = OrderFilterOptions(range, status, user)
  const skip = (page - 1) * limit

  const [orders, total] = await Promise.all([
    Orders.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('-__v')
      .populate('products.product', 'name image')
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
    .populate<Pick<OrderPopulatedDetail, 'products'>>(
      'products.product',
      'name image weightPerUnit'
    )
    .populate<Pick<OrderPopulatedDetail, 'user'>>('user', 'name phoneNumber email address')
    .lean()
  if (!order) throw new ErrorResponse(404, `ORDER NOT EXIST`)
  if (String(order.user?._id) !== user.id) throw new ErrorResponse(403, 'USER NOT AUTHORIZED')

  return order
}

const CreateOrderHelper = async (reqUser: UserAuthentication): Promise<OrderCreateResponse> => {
  const user = await Users.findById(reqUser.id).lean()
  if (!user) throw new ErrorResponse(404, `USER NOT FOUND`)

  const session = await mongoose.startSession()
  let created
  try {
    created = await session.withTransaction(async () => {
      const cart = await GetCart(reqUser, session)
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
              expiry_time: dayjs().add(24, 'hour').toDate(),
              midtransOrderID: String(_id)
            },
            shipping: {
              status: 'pending'
            }
          }
        ],
        { session }
      )
      if (!order) throw new ErrorResponse(500, 'FAILED TO CREATE ORDER')

      await Carts.updateOne({ _id: cart._id }, { $set: { products: [] } }, { session })
      return order
    })
  } finally {
    await session.endSession()
  }

  const order = created
  let snap
  try {
    snap = await CreateMidtransSnap(
      {
        _id: order._id,
        totalPrice: order.totalPrice,
        expiryTime: order.payment?.expiry_time ?? new Date(),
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
      console.error(`ORDER UNDO ERROR: ${undoError}`)
    )
    throw error
  }

  const saved = await Orders.updateOne(
    { _id: order._id, 'payment.status': 'pending' },
    { $set: { 'payment.midtransTransactionID': snap?.token } }
  )
  if (saved.matchedCount === 0) {
    await CancelSnapSession(snap?.token).catch((cancelError) =>
      console.error(`SNAP CANCEL ERROR: ${cancelError}`)
    )
    throw new ErrorResponse(400, 'ORDER IS NO LONGER PENDING')
  }

  EmitOrderEvent(order._id, 'CREATED')

  return {
    orderID: order._id,
    snap
  }
}

const MidtransWebhookHelper = async (data: Record<string, unknown>): Promise<OrderDocument> => {
  try {
    const client = InitializeMidtransClient()
    const statusResponse = await client.transaction.notification(data)
    return await ApplyMidtransStatus(statusResponse)
  } catch (error) {
    console.error(`WEBHOOK ERROR: ${error}`)
    throw error
  }
}

const CancelOrderHelper = async (id: string, user: UserAuthentication): Promise<OrderDocument> => {
  const order = await Orders.findById(id)
  if (!order) throw new ErrorResponse(404, 'ORDER NOT FOUND')
  if (!order.payment || !order.shipping) throw new ErrorResponse(500, 'INVALID ORDER STATE')
  if (!order.user.equals(user.id)) throw new ErrorResponse(403, 'USER NOT AUTHORIZED')
  if (order.payment.status !== 'pending')
    throw new ErrorResponse(400, `ONLY PENDING ORDERS CAN BE CANCELLED`)

  const paid = await CloseMidtransPayment(String(order._id), order.payment.midtransTransactionID)
  if (paid) {
    await ApplyMidtransStatus(paid)
    throw new ErrorResponse(400, 'ORDER IS ALREADY PAID')
  }

  const cancelled = await CancelOrderLocally(id, 'cancel')
  if (!cancelled) throw new ErrorResponse(400, `ONLY PENDING ORDERS CAN BE CANCELLED`)

  EmitOrderEvent(cancelled._id, 'CANCELLED')

  return cancelled
}

const ExpireOrdersHelper = async (): Promise<void> => {
  const orders = await Orders.find({
    'payment.status': 'pending',
    'payment.expiry_time': { $lte: new Date() }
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
      if (expired) EmitOrderEvent(expired._id, 'CANCELLED')
    } catch (error) {
      console.error(`ORDER EXPIRY ERROR (${order._id}): ${error}`)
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
      console.error(`ORDER EXPIRY JOB ERROR: ${error}`)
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
