import type { NextFunction, Response } from 'express'

import type { UserRequest } from '../../shared/types/user.type.ts'
import { AddItemHelper, GetCartHelper, UpdateCartHelper } from './cart.helper.ts'
import { AddItemSchema, CartSchema } from './cart.schema.ts'
import { SendSuccess } from '../../shared/utils/response.utils.ts'
import { ValidationInput } from '../../shared/utils/input_validation.utils.ts'

const GetCart = async (req: UserRequest, res: Response, next: NextFunction) => {
  try {
    const data = await GetCartHelper(req.user!)
    SendSuccess(res, data, 'Cart fetched successfully')
  } catch (error) {
    next(error)
  }
}

const AddItem = async (req: UserRequest, res: Response, next: NextFunction) => {
  try {
    const data = await ValidationInput(AddItemSchema, req.body)
    const cart = await AddItemHelper(data, req.user!)
    SendSuccess(res, cart, `${cart.products.length > 1 ? 'Items' : 'Item'} added to cart`)
  } catch (error) {
    next(error)
  }
}

const UpdateCart = async (req: UserRequest, res: Response, next: NextFunction) => {
  try {
    const data = await ValidationInput(CartSchema, req.body)
    const cart = await UpdateCartHelper(data, req.user!)
    SendSuccess(res, cart, `${cart.products.length > 1 ? 'Items' : 'Item'} quantity has updated`)
  } catch (error) {
    next(error)
  }
}

export { AddItem, GetCart, UpdateCart }
