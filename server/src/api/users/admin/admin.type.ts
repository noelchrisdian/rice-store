import type { Types } from 'mongoose'
import { z } from 'zod'

import type { Image } from '../../../shared/service/image.service.ts'
import type { Order } from '../../order/order.type.ts'
import type { Page } from '../../../shared/types/pagination.type.ts'
import type { Product } from '../../product/product.type.ts'
import type { Review } from '../../review/review.type.ts'
import type { User } from '../user.type.ts'
import { OrderDeliveredSchema, OrderShippedSchema } from './admin.order.schema.ts'

type OrderDeliveredRequest = z.infer<typeof OrderDeliveredSchema>
type OrderShippedRequest = z.infer<typeof OrderShippedSchema>

type AdminUser = Omit<User, 'password'> & { _id: Types.ObjectId }

type AdminOrder = Omit<Order, 'user'> & {
  _id: Types.ObjectId
  user: AdminUser | null
}

type AdminOrdersResponse = {
  orders: AdminOrder[]
  meta: Page
}

type AdminRecentOrder = Pick<Order, 'products' | 'totalPrice' | 'payment' | 'shipping'> & {
  _id: Types.ObjectId
  user: Pick<AdminUser, '_id' | 'name'> | null
}

type AdminTodayOrdersResponse = {
  income: number
  orders: number
}

type AdminRecentUser = Pick<AdminUser, '_id' | 'name' | 'phoneNumber' | 'avatar'>

type AdminUsersResponse = {
  users: Pick<AdminUser, '_id' | 'name' | 'phoneNumber' | 'email' | 'createdAt'>[]
  meta: Page
}

type AdminUserStatsResponse = {
  newThisMonth: number
  total: number
}

type ReviewStatistic = {
  average: number
  total: number
  star5: number
  star4: number
  star3: number
  star2: number
  star1: number
}

type ReviewAnalyticsResponse = Omit<ReviewStatistic, 'average'> & { average: string | number }

type AdminReviewsResponse = {
  reviews: (Pick<Review, 'rating' | 'comment' | 'createdAt' | 'deleted'> & {
    images: Image[]
    _id: Types.ObjectId
    user: Pick<AdminUser, '_id' | 'name' | 'avatar'> | null
  })[]
  analytics: ReviewAnalyticsResponse
  meta: Page
}

type AdminReviewReferences = {
  product: (Pick<Product, 'name'> & { _id: Types.ObjectId }) | null
  user: Pick<AdminUser, '_id' | 'name'> | null
}

type AdminReview = Omit<Review, keyof AdminReviewReferences> &
  AdminReviewReferences & { _id: Types.ObjectId }

export type {
  AdminOrder,
  AdminOrdersResponse,
  AdminRecentOrder,
  AdminRecentUser,
  AdminReview,
  AdminReviewReferences,
  AdminReviewsResponse,
  AdminTodayOrdersResponse,
  AdminUser,
  AdminUsersResponse,
  AdminUserStatsResponse,
  OrderDeliveredRequest,
  OrderShippedRequest,
  ReviewAnalyticsResponse,
  ReviewStatistic
}
