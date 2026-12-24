import type { Request, Response, NextFunction } from 'express'

import type { UserRequest } from '../../shared/types/user.type.ts'
import {
  CreateInventoryHelper,
  GetInventoriesHelper,
  FindInventoryHelper,
  UpdateInventoryHelper
} from './inventory.helper.ts'
import { InventorySchema } from './inventory.schema.ts'
import { ObjectIdSchema } from '../../shared/types/id_schema.type.ts'
import { PaginationSchema } from '../../shared/types/pagination.type.ts'
import { SendSuccess } from '../../shared/utils/response.utils.ts'
import { ValidationInput } from '../../shared/utils/input_validation.utils.ts'

const GetInventories = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const productId = await ValidationInput(ObjectIdSchema, req.params.productId)
    const { limit, page } = await ValidationInput(PaginationSchema, {
      limit: req.query.limit,
      page: req.query.page
    })
    const inventories = await GetInventoriesHelper(limit, page, productId)
    SendSuccess(res, inventories, 'Inventories fetched successfully')
  } catch (error) {
    next(error)
  }
}

const FindInventory = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const inventoryId = await ValidationInput(ObjectIdSchema, req.params.inventoryId)
    const productId = await ValidationInput(ObjectIdSchema, req.params.productId)
    const inventory = await FindInventoryHelper(inventoryId, productId)
    SendSuccess(res, inventory, 'Inventory fetched successfully')
  } catch (error) {
    next(error)
  }
}

const CreateInventory = async (req: UserRequest, res: Response, next: NextFunction) => {
  try {
    const productId = await ValidationInput(ObjectIdSchema, req.params.productId)
    const data = await ValidationInput(InventorySchema, req.body)
    const inventory = await CreateInventoryHelper(data, productId, req.user!)
    SendSuccess(res, inventory, 'New inventory has been created', 201)
  } catch (error) {
    next(error)
  }
}

const UpdateInventory = async (req: UserRequest, res: Response, next: NextFunction) => {
  try {
    const inventoryId = await ValidationInput(ObjectIdSchema, req.params.inventoryId)
    const productId = await ValidationInput(ObjectIdSchema, req.params.productId)
    const data = await ValidationInput(InventorySchema, req.body)
    const inventory = await UpdateInventoryHelper(data, inventoryId, productId, req.user!)
    SendSuccess(res, inventory, 'Inventory has been updated')
  } catch (error) {
    next(error)
  }
}

export { CreateInventory, FindInventory, GetInventories, UpdateInventory }
