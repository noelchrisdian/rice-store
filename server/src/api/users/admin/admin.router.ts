import { Router } from 'express'

import {
  CancelOrder,
  FindOrder,
  FindUser,
  GetOrders,
  GetRecentOrders,
  GetRecentProducts,
  GetRecentUsers,
  GetTodayOrders,
  GetUsers,
  GetUserStats,
  UpdateDelivered,
  UpdateShipped,
  UpdateShippedInfo
} from './admin.controller.ts'
import { router as ActivityRouter } from '../../activity/activity.router.ts'
import { router as ProductRouter } from '../../product/product.router.ts'
import { upload } from '../../../shared/service/multer.service.ts'

const router: Router = Router()

router
  .get('/orders', GetOrders)
  .get('/orders/:id', FindOrder)
  .get('/orders/:id/invoice', FindOrder)
  .post('/orders/:id/cancel-order', CancelOrder)
  .patch('/orders/:id/delivered', upload.single('image'), UpdateDelivered)
  .patch('/orders/:id/shipped', upload.single('image'), UpdateShipped)
  .patch('/orders/:id/edit-shipping', UpdateShippedInfo)
  .get('/recent-orders', GetRecentOrders)
  .get('/recent-products', GetRecentProducts)
  .get('/recent-users', GetRecentUsers)
  .get('/user-stats', GetUserStats)
  .get('/today-orders', GetTodayOrders)
  .get('/users', GetUsers)
  .get('/user', FindUser)
  .use('/activities', ActivityRouter)
  .use('/products', ProductRouter)

export { router }
