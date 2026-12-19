import type { NextFunction, Request, Response } from 'express'

import type { UserRequest } from '../../shared/types/user.type.ts'
import {
  CancelOrderHelper,
  CreateOrderHelper,
  FindOrderHelper,
  GetOrdersHelper,
  MidtransWebhookHelper
} from './order.helper.ts'
import { ObjectIdSchema } from '../../shared/types/id_schema.type.ts'
import { PaginationSchema } from '../../shared/types/pagination.type.ts'
import { SendSuccess } from '../../shared/utils/response.utils.ts'
import { ValidationInput } from '../../shared/utils/input_validation.utils.ts'

const GetOrders = async (req: UserRequest, res: Response, next: NextFunction) => {
  try {
    const { limit, page } = await ValidationInput(PaginationSchema, {
      limit: req.query.limit,
      page: req.query.page
    })
    const { range, status } = req.query
    const orders = await GetOrdersHelper(
      limit,
      page,
      typeof range === 'string' ? range : '',
      typeof status === 'string' ? status : '',
      req.user!
    )
    SendSuccess(res, orders, 'Orders fetched successfully')
  } catch (error) {
    next(error)
  }
}

const FindOrder = async (req: UserRequest, res: Response, next: NextFunction) => {
  try {
    const id = await ValidationInput(ObjectIdSchema, req.params.id)
    const order = await FindOrderHelper(id, req.user!)
    SendSuccess(res, order, 'Order fetched successfully')
  } catch (error) {
    next(error)
  }
}

const CreateOrder = async (req: UserRequest, res: Response, next: NextFunction) => {
  try {
    const order = await CreateOrderHelper(req.user!)
    SendSuccess(res, order, 'Order has been created', 201)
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

const MidtransWebhook = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const order = await MidtransWebhookHelper(req.body)
    SendSuccess(res, order, 'Payment successful')
  } catch (error) {
    next(error)
  }
}

export { CancelOrder, CreateOrder, FindOrder, GetOrders, MidtransWebhook }
