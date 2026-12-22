import { Router } from 'express'

import { FindUser } from '../admin/admin.controller.ts'
import { router as AddressRouter } from '../../address/address.router.ts'
import { router as CartRouter } from '../../cart/cart.router.ts'
import { router as OrderRouter } from '../../order/order.router.ts'

const router: Router = Router()

router
  .get('/user', FindUser)
  .use('/addresses', AddressRouter)
  .use('/cart', CartRouter)
  .use('/orders', OrderRouter)

export { router }
