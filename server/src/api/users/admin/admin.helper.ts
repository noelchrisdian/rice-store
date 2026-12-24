import { v2 as cloudinary } from 'cloudinary'
import type { UploadApiResponse } from 'cloudinary'
import dayjs from 'dayjs'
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
import type { OrderDetail, OrderDocument, OrderPopulatedDetail } from '../../order/order.type.ts'
import type { UserAuthentication } from '../../../shared/types/user.type.ts'
import { CloudinaryUploader } from '../../../shared/service/multer.service.ts'
import { ErrorResponse } from '../../../shared/error/error_response.ts'
import { escape } from '../../../shared/utils/escape_characters.utils.ts'
import { LogError } from '../../../shared/service/error_log.service.ts'
import { OrderFilterOptions } from '../../order/order.utils.ts'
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

const UpdateOrderShippedHelper = async (
  data: OrderShippedRequest,
  id: string,
  file?: Express.Multer.File
): Promise<OrderDocument> => {
  if (!file) throw new ErrorResponse(400, 'IMAGE IS REQUIRED')
  let uploadImage: UploadApiResponse | undefined

  try {
    const order = await Orders.findById(id)
    if (!order) throw new ErrorResponse(404, 'ORDER NOT FOUND')
    if (order.shipping?.status !== 'processing')
      throw new ErrorResponse(400, 'ONLY ORDERS WITH STATUS PROCESSING CAN BE MARKED AS SHIPPED')

    uploadImage = await CloudinaryUploader(file.buffer, 'deliveries')

    const updated = await Orders.findOneAndUpdate(
      { _id: id, 'shipping.status': 'processing' },
      {
        $set: {
          'shipping.status': 'shipped',
          'shipping.courier': data.courier,
          'shipping.fee': data.fee,
          'shipping.trackingNumber': data.trackingNumber,
          'shipping.shippedAt': data.shippedAt,
          'shipping.proofImage': {
            imageURL: uploadImage.secure_url,
            imagePublicID: uploadImage.public_id
          }
        }
      },
      { new: true }
    )
    if (!updated)
      throw new ErrorResponse(400, 'ONLY ORDERS WITH STATUS PROCESSING CAN BE MARKED AS SHIPPED')

    return updated
  } catch (error) {
    if (uploadImage?.public_id) {
      await cloudinary.uploader
        .destroy(uploadImage.public_id)
        .catch((error) =>
          LogError(error, { source: 'IMAGE DELETION', reference: uploadImage?.public_id })
        )
    }
    throw error
  }
}

const UpdateOrderShippedInfoHelper = async (
  data: OrderShippedRequest,
  id: string
): Promise<OrderDocument> => {
  const order = await Orders.findById(id)
  if (!order) throw new ErrorResponse(404, 'ORDER NOT FOUND')

  if (order.shipping?.status !== 'shipped') {
    throw new ErrorResponse(400, 'SHIPPING INFO CAN ONLY BE EDITED FOR SHIPPED ORDERS')
  }

  const updated = await Orders.findOneAndUpdate(
    { _id: id, 'shipping.status': 'shipped' },
    {
      $set: {
        'shipping.courier': data.courier,
        'shipping.fee': data.fee,
        'shipping.trackingNumber': data.trackingNumber,
        'shipping.shippedAt': data.shippedAt
      }
    },
    { new: true }
  )
  if (!updated) {
    throw new ErrorResponse(400, 'SHIPPING INFO CAN ONLY BE EDITED FOR SHIPPED ORDERS')
  }

  return updated
}

const UpdateOrderDeliveredHelper = async (
  data: OrderDeliveredRequest,
  id: string,
  file?: Express.Multer.File
): Promise<OrderDocument> => {
  if (!file) throw new ErrorResponse(400, 'IMAGE IS REQUIRED')
  let uploadImage: UploadApiResponse | undefined

  try {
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

    uploadImage = await CloudinaryUploader(file.buffer, 'deliveries')
    const oldPublicID = order.shipping.proofImage?.imagePublicID
    const updated = await Orders.findOneAndUpdate(
      { _id: id, 'shipping.status': 'shipped' },
      {
        $set: {
          'shipping.status': 'delivered',
          'shipping.deliveredAt': data.deliveredAt,
          'shipping.proofImage': {
            imageURL: uploadImage.secure_url,
            imagePublicID: uploadImage.public_id
          }
        }
      },
      { new: true }
    )

    if (!updated) {
      throw new ErrorResponse(400, 'ONLY ORDERS WITH STATUS SHIPPED CAN BE MARKED AS DELIVERED')
    }

    if (oldPublicID) {
      await cloudinary.uploader
        .destroy(oldPublicID)
        .catch((error) => LogError(error, { source: 'IMAGE DELETION', reference: oldPublicID }))
    }

    return updated
  } catch (error) {
    if (uploadImage?.public_id) {
      await cloudinary.uploader
        .destroy(uploadImage.public_id)
        .catch((error) =>
          LogError(error, { source: 'IMAGE DELETION', reference: uploadImage?.public_id })
        )
    }
    throw error
  }
}

const UpdateReviewStatusHelper = async (
  reviewId: string,
  productId: string
): Promise<AdminReview> => {
  const review = await Reviews.findOneAndUpdate(
    { _id: reviewId, product: productId },
    [{ $set: { deleted: { $not: '$deleted' } } }],
    { new: true }
  )
    .populate<Pick<AdminReviewReferences, 'product'>>('product', 'name')
    .populate<Pick<AdminReviewReferences, 'user'>>('user', 'name')
  if (!review) throw new ErrorResponse(404, 'REVIEW NOT FOUND')

  return review
}

export {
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
