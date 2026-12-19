import { Router } from 'express'

import { AddItem, GetCart, UpdateCart } from './cart.controller.ts'
import { CartLimiter } from '../../shared/middleware/limiter.middleware.ts'

const router: Router = Router()

router
    .get('/', GetCart)
    .post('/', AddItem)
    .patch('/', CartLimiter, UpdateCart)

export { router }
