import type { NextFunction, Request, Response } from 'express'

import type { UserRequest } from '../../../shared/types/user.type.ts'
import {
  CancelOrderHelper,
  FindOrderHelper,
  FindUserHelper,
  GetOrdersHelper,
  GetReviewsHelper,
  GetUsersHelper,
  UpdateOrderDeliveredHelper,
  UpdateOrderShippedHelper,
  UpdateOrderShippedInfoHelper,
  UpdateReviewStatusHelper
} from './admin.helper.ts'
import {
  GetRecentOrdersHelper,
  GetRecentProductsHelper,
  GetRecentUsersHelper,
  GetTodayOrdersHelper,
  GetUserStatsHelper
} from './admin.dashboard.helper.ts'
import { ObjectIdSchema } from '../../../shared/types/id_schema.type.ts'
import { OrderDeliveredSchema, OrderShippedSchema } from './admin.order.schema.ts'
import { PaginationSchema } from '../../../shared/types/pagination.type.ts'
import { SendSuccess } from '../../../shared/utils/response.utils.ts'
import { ValidationInput } from '../../../shared/utils/input_validation.utils.ts'

const GetOrders = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { limit, page } = await ValidationInput(PaginationSchema, {
      limit: req.query.limit,
      page: req.query.page
    })
    const { range, search, status } = req.query
    const result = await GetOrdersHelper(
      limit,
      page,
      typeof range === 'string' ? range : undefined,
      typeof search === 'string' ? search : undefined,
      typeof status === 'string' ? status : undefined
    )
    SendSuccess(res, result, 'Orders fetched successfully')
  } catch (error) {
    next(error)
  }
}

const GetTodayOrders = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const orders = await GetTodayOrdersHelper()
    SendSuccess(res, orders, 'Orders fetched successfully')
  } catch (error) {
    next(error)
  }
}

const FindOrder = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = await ValidationInput(ObjectIdSchema, req.params.id)
    const order = await FindOrderHelper(id)
    SendSuccess(res, order, 'Order fetched successfully')
  } catch (error) {
    next(error)
  }
}

const GetReviews = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = await ValidationInput(ObjectIdSchema, req.params.id)
    const { limit, page } = await ValidationInput(PaginationSchema, {
      limit: req.query.limit,
      page: req.query.page
    })
    const result = await GetReviewsHelper(limit, page, id)
    SendSuccess(res, result, 'Reviews fetched successfully')
  } catch (error) {
    next(error)
  }
}

const GetUsers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { limit, page } = await ValidationInput(PaginationSchema, {
      limit: req.query.limit,
      page: req.query.page
    })
    const { search } = req.query
    const result = await GetUsersHelper(
      limit,
      page,
      typeof search === 'string' ? search : undefined
    )
    SendSuccess(res, result, 'Users fetched successfully')
  } catch (error) {
    next(error)
  }
}

const FindUser = async (req: UserRequest, res: Response, next: NextFunction) => {
  try {
    const user = await FindUserHelper(req.user!)
    SendSuccess(res, user, 'User fetched successfully')
  } catch (error) {
    next(error)
  }
}

const UpdateShipped = async (req: UserRequest, res: Response, next: NextFunction) => {
  try {
    const id = await ValidationInput(ObjectIdSchema, req.params.id)
    const data = await ValidationInput(OrderShippedSchema, req.body)
    const order = await UpdateOrderShippedHelper(data, id, req.user!, req.file)
    SendSuccess(res, order, 'Order updated successfully')
  } catch (error) {
    next(error)
  }
}

const UpdateShippedInfo = async (req: UserRequest, res: Response, next: NextFunction) => {
  try {
    const id = await ValidationInput(ObjectIdSchema, req.params.id)
    const data = await ValidationInput(OrderShippedSchema, req.body)
    const order = await UpdateOrderShippedInfoHelper(data, id, req.user!)
    SendSuccess(res, order, 'Order updated successfully')
  } catch (error) {
    next(error)
  }
}

const UpdateDelivered = async (req: UserRequest, res: Response, next: NextFunction) => {
  try {
    const id = await ValidationInput(ObjectIdSchema, req.params.id)
    const data = await ValidationInput(OrderDeliveredSchema, req.body)
    const order = await UpdateOrderDeliveredHelper(data, id, req.user!, req.file)
    SendSuccess(res, order, 'Order updated successfully')
  } catch (error) {
    next(error)
  }
}

const CancelOrder = async (req: UserRequest, res: Response, next: NextFunction) => {
  try {
    const id = await ValidationInput(ObjectIdSchema, req.params.id)
    const order = await CancelOrderHelper(id, req.user!)
    SendSuccess(res, order, 'Order has been cancelled')
  } catch (error) {
    next(error)
  }
}

const UpdateReviewStatus = async (req: UserRequest, res: Response, next: NextFunction) => {
  try {
    const reviewId = await ValidationInput(ObjectIdSchema, req.params.reviewId)
    const productId = await ValidationInput(ObjectIdSchema, req.params.id)
    const review = await UpdateReviewStatusHelper(reviewId, productId, req.user!)
    const userName = review.user?.name ?? 'deleted user'
    const productName = review.product?.name ?? 'deleted product'
    SendSuccess(
      res,
      review,
      `Review by ${userName} on ${productName} has been ${review.deleted ? 'deleted' : 'restored'}`
    )
  } catch (error) {
    next(error)
  }
}

const GetRecentOrders = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const orders = await GetRecentOrdersHelper()
    SendSuccess(res, orders, 'Orders fetched successfully')
  } catch (error) {
    next(error)
  }
}

const GetRecentProducts = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const products = await GetRecentProductsHelper()
    SendSuccess(res, products, 'Products fetched successfully')
  } catch (error) {
    next(error)
  }
}

const GetRecentUsers = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const users = await GetRecentUsersHelper()
    SendSuccess(res, users, 'Users fetched successfully')
  } catch (error) {
    next(error)
  }
}

const GetUserStats = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await GetUserStatsHelper()
    SendSuccess(res, user, 'User fetched successfully')
  } catch (error) {
    next(error)
  }
}

export {
  CancelOrder,
  FindOrder,
  FindUser,
  GetOrders,
  GetReviews,
  GetRecentOrders,
  GetRecentProducts,
  GetRecentUsers,
  GetUsers,
  GetUserStats,
  GetTodayOrders,
  UpdateDelivered,
  UpdateReviewStatus,
  UpdateShipped,
  UpdateShippedInfo
}
