import {
  FindOrderHelper,
  FindUserHelper,
  GetOrdersHelper,
  GetReviewsHelper,
  GetUsersHelper,
  UpdateOrderDeliveredHelper,
  UpdateOrderShippedHelper,
  UpdateOrderShippedInfoHelper,
  UpdateReviewStatusHelper
} from './admin.helper.js'
import {
  GetRecentOrdersHelper,
  GetRecentProductsHelper,
  GetRecentUsersHelper,
  GetTodayOrdersHelper,
  GetUserStatsHelper
} from './admin.dashboard.helper.js'
import { ObjectIdSchema } from '../../../shared/types/id_schema.type.ts'
import { OrderDeliveredSchema, OrderShippedSchema } from './admin.order.schema.js'
import { PaginationSchema } from '../../../shared/types/pagination.type.ts'
import { SendSuccess } from '../../../shared/utils/response.utils.ts'
import { ValidationInput } from '../../../shared/utils/input_validation.utils.ts'

// Query values that are missing or repeated must not become the text 'undefined'
const OnlyString = (value) => (typeof value === 'string' ? value : undefined)

const GetOrders = async (req, res, next) => {
  try {
    const { limit, page } = await ValidationInput(PaginationSchema, {
      limit: req.query.limit,
      page: req.query.page
    })
    const result = await GetOrdersHelper({
      limit,
      page,
      range: OnlyString(req.query.range),
      search: OnlyString(req.query.search),
      status: OnlyString(req.query.status)
    })
    SendSuccess(res, result, 'Orders fetched successfully')
  } catch (error) {
    next(error)
  }
}

const GetTodayOrders = async (req, res, next) => {
  try {
    const orders = await GetTodayOrdersHelper()
    SendSuccess(res, orders, 'Orders fetched successfully')
  } catch (error) {
    next(error)
  }
}

const FindOrder = async (req, res, next) => {
  try {
    const id = await ValidationInput(ObjectIdSchema, req.params.id)
    const order = await FindOrderHelper(id)
    SendSuccess(res, order, 'Order fetched successfully')
  } catch (error) {
    next(error)
  }
}

const GetReviews = async (req, res, next) => {
  try {
    const id = await ValidationInput(ObjectIdSchema, req.params.id)
    const { limit, page } = await ValidationInput(PaginationSchema, {
      limit: req.query.limit,
      page: req.query.page
    })
    const result = await GetReviewsHelper({ id, limit, page })
    SendSuccess(res, result, 'Reviews fetched successfully')
  } catch (error) {
    next(error)
  }
}

const GetUsers = async (req, res, next) => {
  try {
    const { limit, page } = await ValidationInput(PaginationSchema, {
      limit: req.query.limit,
      page: req.query.page
    })
    const result = await GetUsersHelper({ limit, page, search: OnlyString(req.query.search) })
    SendSuccess(res, result, 'Users fetched successfully')
  } catch (error) {
    next(error)
  }
}

const FindUser = async (req, res, next) => {
  try {
    const user = await FindUserHelper({ reqUser: req.user })
    SendSuccess(res, user, 'User fetched successfully')
  } catch (error) {
    next(error)
  }
}

const UpdateShipped = async (req, res, next) => {
  try {
    const id = await ValidationInput(ObjectIdSchema, req.params.id)
    const data = await ValidationInput(OrderShippedSchema, req.body)
    const order = await UpdateOrderShippedHelper({
      data,
      file: req.file,
      id
    })
    SendSuccess(res, order, 'Order updated successfully')
  } catch (error) {
    next(error)
  }
}

const UpdateShippedInfo = async (req, res, next) => {
  try {
    const id = await ValidationInput(ObjectIdSchema, req.params.id)
    const data = await ValidationInput(OrderShippedSchema, req.body)
    const order = await UpdateOrderShippedInfoHelper({
      data,
      id
    })
    SendSuccess(res, order, 'Order updated successfully')
  } catch (error) {
    next(error)
  }
}

const UpdateDelivered = async (req, res, next) => {
  try {
    const id = await ValidationInput(ObjectIdSchema, req.params.id)
    const data = await ValidationInput(OrderDeliveredSchema, req.body)
    const order = await UpdateOrderDeliveredHelper({
      data,
      file: req.file,
      id
    })
    SendSuccess(res, order, 'Order updated successfully')
  } catch (error) {
    next(error)
  }
}

const UpdateReviewStatus = async (req, res, next) => {
  try {
    const reviewId = await ValidationInput(ObjectIdSchema, req.params.reviewId)
    const review = await UpdateReviewStatusHelper({ reviewId })
    SendSuccess(
      res,
      review,
      review.deleted
        ? `Review by ${review.user.name} on ${review.product.name} has been deleted`
        : `Review by ${review.user.name} on ${review.product.name} has been restored`
    )
  } catch (error) {
    next(error)
  }
}

const GetRecentOrders = async (req, res, next) => {
  try {
    const orders = await GetRecentOrdersHelper()
    SendSuccess(res, orders, 'Orders fetched successfully')
  } catch (error) {
    next(error)
  }
}

const GetRecentProducts = async (req, res, next) => {
  try {
    const products = await GetRecentProductsHelper()
    SendSuccess(res, products, 'Products fetched successfully')
  } catch (error) {
    next(error)
  }
}

const GetRecentUsers = async (req, res, next) => {
  try {
    const users = await GetRecentUsersHelper()
    SendSuccess(res, users, 'Users fetched successfully')
  } catch (error) {
    next(error)
  }
}

const GetUserStats = async (req, res, next) => {
  try {
    const user = await GetUserStatsHelper()
    SendSuccess(res, user, 'User fetched successfully')
  } catch (error) {
    next(error)
  }
}

export {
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
