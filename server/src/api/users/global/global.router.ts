import { Router } from 'express'

import {
  FindGlobalProduct,
  GetGlobalProducts,
  GetGlobalProductReviews,
  GetGlobalReviews
} from './global.controller.ts'

const router: Router = Router()

router
  .get('/products', GetGlobalProducts)
  .get('/products/:slug', FindGlobalProduct)
  .get('/products/:slug/reviews', GetGlobalProductReviews)
  .get('/reviews', GetGlobalReviews)

export { router }
