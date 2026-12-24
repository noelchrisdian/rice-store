import { Router } from 'express'

import {
  CreateProduct,
  DeleteProduct,
  FindProduct,
  GetProducts,
  UpdateProduct
} from './product.controller.ts'
import { GetReviews, UpdateReviewStatus } from '../users/admin/admin.controller.ts'
import { router as InventoryRouter } from '../inventory/inventory.router.ts'
import { MAX_PRODUCT_IMAGES } from './product.utils.ts'
import { ReceiveImages } from '../../shared/service/multer.service.ts'

const router: Router = Router()

router
  .get('/', GetProducts)
  .get('/:id', FindProduct)
  .post('/', ReceiveImages(MAX_PRODUCT_IMAGES), CreateProduct)
  .put('/:id', ReceiveImages(MAX_PRODUCT_IMAGES), UpdateProduct)
  .delete('/:id', DeleteProduct)

  .get('/:id/reviews', GetReviews)
  .patch('/:id/reviews/:reviewId', UpdateReviewStatus)

  .use('/', InventoryRouter)

export { router }
