import dayjs from 'dayjs'

import type {
  AdminRecentOrder,
  AdminRecentUser,
  AdminTodayOrdersResponse,
  AdminUserStatsResponse
} from './admin.type.ts'
import type { ProductDocument } from '../../product/product.type.ts'
import { OrderModel as Orders } from '../../order/order.model.ts'
import { ProductModel as Products } from '../../product/product.model.ts'
import { UserModel as Users } from '../user.model.ts'

const GetTodayOrdersHelper = async (): Promise<AdminTodayOrdersResponse> => {
  const start = dayjs().startOf('day').toDate()
  const end = dayjs().endOf('day').toDate()
  const orders = await Orders.aggregate<{ income: number; totalOrders: number }>([
    {
      $match: {
        createdAt: { $gte: start, $lte: end },
        'payment.status': { $in: ['capture', 'settlement'] }
      }
    },
    {
      $group: {
        _id: null,
        income: { $sum: '$totalPrice' },
        totalOrders: { $sum: 1 }
      }
    }
  ])

  return {
    income: orders[0]?.income || 0,
    orders: orders[0]?.totalOrders || 0
  }
}

const GetRecentOrdersHelper = async (): Promise<AdminRecentOrder[]> => {
  return await Orders.find()
    .sort({ createdAt: -1 })
    .select('user products totalPrice payment.status shipping.status')
    .populate<Pick<AdminRecentOrder, 'user'>>({ path: 'user', select: 'name' })
    .limit(5)
    .lean()
}

const GetRecentProductsHelper = async (): Promise<ProductDocument[]> => {
  return await Products.find()
    .sort({ createdAt: -1 })
    .populate('inventories', 'remaining expiredAt')
    .limit(3)
}

const GetRecentUsersHelper = async (): Promise<AdminRecentUser[]> => {
  return await Users.find({ role: 'customer' })
    .sort({ createdAt: -1 })
    .select('name phoneNumber avatar')
    .limit(5)
    .lean()
}

const GetUserStatsHelper = async (): Promise<AdminUserStatsResponse> => {
  const start = dayjs().startOf('month').toDate()

  const [total, newThisMonth] = await Promise.all([
    Users.countDocuments({ role: 'customer' }),
    Users.countDocuments({ role: 'customer', createdAt: { $gte: start } })
  ])

  return {
    newThisMonth,
    total
  }
}

export {
  GetRecentProductsHelper,
  GetRecentOrdersHelper,
  GetRecentUsersHelper,
  GetTodayOrdersHelper,
  GetUserStatsHelper
}
