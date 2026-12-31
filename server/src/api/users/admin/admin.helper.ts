import type { UpdateQuery } from 'mongoose'
import dayjs from 'dayjs'
import mongoose from 'mongoose'
import utc from 'dayjs/plugin/utc.js'

import type {
  AdminOrder,
  AdminOrdersResponse,
  AdminReview,
  AdminReviewReferences,
  AdminReviewsResponse,
  AdminUser,
  AdminUsersResponse,
  OrderDeliveredRequest,
  OrderShippedRequest
} from './admin.type.ts'
import type { Activity } from '../../activity/activity.type.ts'
import type {
  Order,
  OrderDetail,
  OrderDocument,
  OrderPopulatedDetail
} from '../../order/order.type.ts'
import type { UserAuthentication } from '../../../shared/types/user.type.ts'
import { CompareValues, LogActivity } from '../../activity/activity.utils.ts'
import {
  DeleteImages,
  ImageCleanupModel as ImageCleanups,
  UploadImages
} from '../../../shared/service/image.service.ts'
import { ErrorResponse } from '../../../shared/error/error_response.ts'
import { escape } from '../../../shared/utils/escape_characters.utils.ts'
import { OrderFilterOptions, RestoreReservedStocks } from '../../order/order.utils.ts'
import { OrderModel as Orders } from '../../order/order.model.ts'
import { ProductModel as Products } from '../../product/product.model.ts'
import { ReviewAnalytics } from './admin.utils.ts'
import { ReviewModel as Reviews } from '../../review/review.model.ts'
import { UserModel as Users } from '../user.model.ts'

dayjs.extend(utc)

const GetOrdersHelper = async (
  limit: number,
  page: number,
  range?: string,
  search?: string,
  status?: string
): Promise<AdminOrdersResponse> => {
  const skip = (page - 1) * limit
  const filter = OrderFilterOptions(range, status)
  if (search) {
    filter.user = {
      $in: await Users.distinct('_id', { name: { $regex: escape(search.trim()), $options: 'i' } })
    }
  }

  const [orders, total] = await Promise.all([
    Orders.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate<Pick<AdminOrder, 'user'>>('user', '-password')
      .lean(),
    Orders.countDocuments(filter)
  ])

  return {
    orders,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    }
  }
}

const FindOrderHelper = async (id: string): Promise<OrderDetail> => {
  const order = await Orders.findById(id)
    .populate<
      Pick<OrderPopulatedDetail, 'products'>
    >('products.product', 'name slug images weightPerUnit')
    .populate<Pick<OrderPopulatedDetail, 'user'>>('user', 'name phoneNumber email')
    .lean()
  if (!order) throw new ErrorResponse(404, 'ORDER NOT FOUND')

  return order
}

const GetReviewsHelper = async (
  limit: number,
  page: number,
  productId: string
): Promise<AdminReviewsResponse> => {
  const product = await Products.findById(productId)
  if (!product) throw new ErrorResponse(404, 'PRODUCT NOT FOUND')

  const skip = (page - 1) * limit

  const [reviews, total, analytics] = await Promise.all([
    Reviews.find({ product: productId })
      .select('user rating comment images createdAt deleted')
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 })
      .populate<Pick<AdminReviewsResponse['reviews'][number], 'user'>>('user', 'name avatar')
      .lean(),
    Reviews.countDocuments({ product: productId }),
    ReviewAnalytics(productId)
  ])

  const totalPages = Math.ceil(total / limit)

  return {
    reviews,
    analytics,
    meta: {
      total,
      page,
      limit,
      totalPages
    }
  }
}

const GetUsersHelper = async (
  limit: number,
  page: number,
  search?: string
): Promise<AdminUsersResponse> => {
  const skip = (page - 1) * limit
  const filter: Record<string, unknown> = { role: 'customer' }

  if (search) {
    const keyword = escape(search.trim())

    filter.$or = [
      { name: { $regex: keyword, $options: 'i' } },
      { email: { $regex: keyword, $options: 'i' } }
    ]
  }

  const [users, total] = await Promise.all([
    Users.find(filter)
      .select('name phoneNumber email createdAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Users.countDocuments(filter)
  ])

  const totalPages = Math.ceil(total / limit)
  return {
    users,
    meta: {
      total,
      page,
      limit,
      totalPages
    }
  }
}

const FindUserHelper = async (reqUser: UserAuthentication): Promise<AdminUser> => {
  const user = await Users.findById(reqUser.id).select('-password').lean()
  if (!user) throw new ErrorResponse(404, 'USER NOT FOUND')

  return user
}

const UpdateShipping = async (
  id: string,
  status: 'processing' | 'shipped',
  changes: UpdateQuery<Order>,
  action: Activity['action'],
  error: string,
  user: UserAuthentication
): Promise<OrderDocument> => {
  const session = await mongoose.startSession()

  try {
    return await session.withTransaction(async () => {
      const before = await Orders.findById(id).session(session)
      const updated = await Orders.findOneAndUpdate(
        { _id: id, 'shipping.status': status },
        changes,
        { new: true, session }
      )
      if (!before?.shipping || !updated?.shipping) throw new ErrorResponse(400, error)

      const oldImageID = before.shipping.proofImage?.imagePublicID
      if (oldImageID && oldImageID !== updated.shipping.proofImage?.imagePublicID)
        await ImageCleanups.create([{ _id: oldImageID }], { session })

      await LogActivity(
        {
          type: 'order',
          action,
          item: { id: updated._id },
          changes: CompareValues(before.shipping, updated.shipping, [
            'status',
            'deliveryMethod',
            'courier',
            'trackingNumber',
            'shippedAt',
            'deliveredAt'
          ])
        },
        user,
        session
      )

      return updated
    })
  } finally {
    await session.endSession()
  }
}

const UpdateOrderShippedHelper = async (
  data: OrderShippedRequest,
  id: string,
  user: UserAuthentication,
  file?: Express.Multer.File
): Promise<OrderDocument> => {
  if (!file) throw new ErrorResponse(400, 'IMAGE IS REQUIRED')

  const order = await Orders.findById(id)
  if (!order) throw new ErrorResponse(404, 'ORDER NOT FOUND')
  if (order.shipping?.status !== 'processing')
    throw new ErrorResponse(400, 'ONLY ORDERS WITH STATUS PROCESSING CAN BE MARKED AS SHIPPED')
  if (order.payment?.method === 'cod' && data.deliveryMethod === 'courier')
    throw new ErrorResponse(400, 'COD ORDERS NEED SELF DELIVERY')

  const images = await UploadImages([file], 'deliveries')
  try {
    return await UpdateShipping(
      id,
      'processing',
      {
        'shipping.status': 'shipped',
        'shipping.deliveryMethod': data.deliveryMethod,
        'shipping.courier': data.courier,
        'shipping.trackingNumber': data.trackingNumber,
        'shipping.shippedAt': data.shippedAt,
        'shipping.proofImage': images[0]
      },
      'shipped',
      'ONLY ORDERS WITH STATUS PROCESSING CAN BE MARKED AS SHIPPED',
      user
    )
  } catch (error) {
    await DeleteImages(images.map((image) => image.imagePublicID))
    throw error
  }
}

const UpdateOrderShippedInfoHelper = async (
  data: OrderShippedRequest,
  id: string,
  user: UserAuthentication
): Promise<OrderDocument> => {
  const order = await Orders.findById(id)
  if (!order) throw new ErrorResponse(404, 'ORDER NOT FOUND')

  if (order.shipping?.status !== 'shipped') {
    throw new ErrorResponse(400, 'SHIPPING INFO CAN ONLY BE EDITED FOR SHIPPED ORDERS')
  }
  if (order.payment?.method === 'cod' && data.deliveryMethod === 'courier')
    throw new ErrorResponse(400, 'COD ORDERS NEED SELF DELIVERY')

  return await UpdateShipping(
    id,
    'shipped',
    {
      'shipping.deliveryMethod': data.deliveryMethod,
      'shipping.courier': data.courier,
      'shipping.trackingNumber': data.trackingNumber,
      'shipping.shippedAt': data.shippedAt,
      ...(data.deliveryMethod === 'self-delivery' && {
        $unset: { 'shipping.courier': 1, 'shipping.trackingNumber': 1 }
      })
    },
    'updated',
    'SHIPPING INFO CAN ONLY BE EDITED FOR SHIPPED ORDERS',
    user
  )
}

const UpdateOrderDeliveredHelper = async (
  data: OrderDeliveredRequest,
  id: string,
  user: UserAuthentication,
  file?: Express.Multer.File
): Promise<OrderDocument> => {
  if (!file) throw new ErrorResponse(400, 'IMAGE IS REQUIRED')

  const order = await Orders.findById(id)
  if (!order) throw new ErrorResponse(404, 'ORDER NOT FOUND')

  if (order.shipping?.status !== 'shipped') {
    throw new ErrorResponse(400, 'ONLY ORDERS WITH STATUS SHIPPED CAN BE MARKED AS DELIVERED')
  }

  const deliveryDay = dayjs.utc(data.deliveredAt).add(7, 'hour')
  const { shippedAt } = order.shipping
  if (shippedAt && deliveryDay.isBefore(dayjs.utc(shippedAt).add(7, 'hour'), 'day')) {
    throw new ErrorResponse(400, 'DELIVERY DATE IS BEFORE THE SHIPPING DATE')
  }

  const images = await UploadImages([file], 'deliveries')
  let updated: OrderDocument
  try {
    updated = await UpdateShipping(
      id,
      'shipped',
      {
        'shipping.status': 'delivered',
        'shipping.deliveredAt': data.deliveredAt,
        'shipping.proofImage': images[0],
        ...(order.payment?.method === 'cod' && {
          'payment.status': 'settlement',
          'payment.paidAt': new Date()
        })
      },
      'delivered',
      'ONLY ORDERS WITH STATUS SHIPPED CAN BE MARKED AS DELIVERED',
      user
    )
  } catch (error) {
    await DeleteImages(images.map((image) => image.imagePublicID))
    throw error
  }

  const oldImageID = order.shipping.proofImage?.imagePublicID
  if (oldImageID) await DeleteImages([oldImageID])

  return updated
}

const CancelOrderHelper = async (id: string, user: UserAuthentication): Promise<OrderDocument> => {
  const session = await mongoose.startSession()

  try {
    return await session.withTransaction(async () => {
      const order = await Orders.findById(id).session(session)
      if (!order) throw new ErrorResponse(404, 'ORDER NOT FOUND')
      if (!order.shipping || order.payment?.method !== 'cod' || order.payment.status !== 'pending')
        throw new ErrorResponse(400, 'ONLY UNFINISHED COD ORDERS CAN BE CANCELLED')

      const from = order.shipping.status
      await RestoreReservedStocks(order, session)
      order.payment.status = 'cancel'
      order.shipping.status = 'cancelled'
      await order.save({ session })

      await LogActivity(
        {
          type: 'order',
          action: 'cancelled',
          item: { id: order._id },
          changes: [{ field: 'status', from, to: 'cancelled' }]
        },
        user,
        session
      )

      return order
    })
  } finally {
    await session.endSession()
  }
}

const UpdateReviewStatusHelper = async (
  reviewId: string,
  productId: string,
  user: UserAuthentication
): Promise<AdminReview> => {
  const session = await mongoose.startSession()

  try {
    return await session.withTransaction(async () => {
      const review = await Reviews.findOneAndUpdate(
        { _id: reviewId, product: productId },
        [{ $set: { deleted: { $not: '$deleted' } } }],
        { new: true, session }
      )
        .populate<Pick<AdminReviewReferences, 'product'>>('product', 'name')
        .populate<Pick<AdminReviewReferences, 'user'>>('user', 'name')
      if (!review) throw new ErrorResponse(404, 'REVIEW NOT FOUND')

      await LogActivity(
        {
          type: 'review',
          action: review.deleted ? 'hidden' : 'restored',
          item: { id: review._id, name: review.product?.name },
          changes: [{ field: 'deleted', from: !review.deleted, to: review.deleted }]
        },
        user,
        session
      )

      return review
    })
  } finally {
    await session.endSession()
  }
}

export {
  CancelOrderHelper,
  FindOrderHelper,
  GetOrdersHelper,
  GetReviewsHelper,
  FindUserHelper,
  GetUsersHelper,
  UpdateOrderDeliveredHelper,
  UpdateOrderShippedHelper,
  UpdateOrderShippedInfoHelper,
  UpdateReviewStatusHelper
}
