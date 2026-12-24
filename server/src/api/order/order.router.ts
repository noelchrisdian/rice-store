import { Router } from 'express'

import { CancelOrder, CreateOrder, FindOrder, GetOrders } from './order.controller.ts'
import { CreateReview } from '../review/review.controller.ts'
import { ReceiveImages } from '../../shared/service/multer.service.ts'

const router: Router = Router()

router
  .get('/', GetOrders)
  .get('/:id', FindOrder)
  .get('/:id/invoice', FindOrder)
  .post('/', CreateOrder)
  .post('/:id/cancel-order', CancelOrder)

  .post('/:orderId/products/:productId/review', ReceiveImages(3), CreateReview)

export { router }
