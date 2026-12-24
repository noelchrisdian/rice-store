import dayjs from 'dayjs'
import mongoose from 'mongoose'

import type { Inventory, InventoryPaginationResponse, InventoryRequest } from './inventory.type.ts'
import type { UserAuthentication } from '../../shared/types/user.type.ts'
import { CompareValues, LogActivity } from '../activity/activity.utils.ts'
import { ErrorResponse } from '../../shared/error/error_response.ts'
import { InventoryModel as Inventories } from './inventory.model.ts'
import { ProductModel as Products } from '../product/product.model.ts'

const INVENTORY_FIELDS = ['quantity', 'remaining', 'receivedAt']

const GetInventoriesHelper = async (
  limit: number,
  page: number,
  productId: string
): Promise<InventoryPaginationResponse> => {
  const product = await Products.findOne({ _id: productId })
  if (!product) throw new ErrorResponse(404, 'PRODUCT NOT FOUND')

  const skip = (page - 1) * limit

  const [inventories, total] = await Promise.all([
    Inventories.find({ product: productId }).sort({ receivedAt: 1 }).skip(skip).limit(limit).lean(),
    Inventories.countDocuments({ product: productId })
  ])

  const totalPages = Math.ceil(total / limit)
  return {
    inventories,
    meta: {
      total,
      page,
      limit,
      totalPages
    }
  }
}

const FindInventoryHelper = async (inventoryId: string, productId: string): Promise<Inventory> => {
  const product = await Products.findById(productId)
  if (!product) throw new ErrorResponse(404, 'PRODUCT NOT FOUND')

  const inventory = await Inventories.findOne({
    _id: inventoryId,
    product: productId
  }).lean()
  if (!inventory) throw new ErrorResponse(404, 'INVENTORY NOT FOUND')

  return inventory
}

const CreateInventoryHelper = async (
  data: InventoryRequest,
  productId: string,
  user: UserAuthentication
): Promise<Inventory> => {
  const session = await mongoose.startSession()

  try {
    return await session.withTransaction(async () => {
      const product = await Products.findOne({ _id: productId }).session(session)
      if (!product) throw new ErrorResponse(404, 'PRODUCT NOT FOUND')

      const [inventory] = await Inventories.create(
        [
          {
            product: productId,
            quantity: data.quantity,
            remaining: data.quantity,
            receivedAt: data.receivedAt,
            expiredAt: dayjs(data.receivedAt).add(1, 'year').toDate()
          }
        ],
        { session }
      )
      if (!inventory) throw new ErrorResponse(500, 'FAILED TO CREATE INVENTORY')

      product.inventories.push(inventory._id)
      await product.save({ session })
      await LogActivity(
        {
          type: 'inventory',
          action: 'created',
          item: { id: inventory._id, name: product.name },
          changes: CompareValues({}, inventory, INVENTORY_FIELDS)
        },
        user,
        session
      )

      return inventory
    })
  } finally {
    await session.endSession()
  }
}

const UpdateInventoryHelper = async (
  data: InventoryRequest,
  inventoryId: string,
  productId: string,
  user: UserAuthentication
): Promise<Inventory> => {
  const session = await mongoose.startSession()

  try {
    return await session.withTransaction(async () => {
      const product = await Products.findOne({ _id: productId }).session(session)
      if (!product) throw new ErrorResponse(404, 'PRODUCT NOT FOUND')

      const existing = await Inventories.findOne({ _id: inventoryId, product: productId }).session(
        session
      )
      if (!existing) throw new ErrorResponse(404, 'INVENTORY NOT FOUND')

      const consumed = existing.quantity - existing.remaining
      const remaining = data.quantity - consumed
      if (remaining < 0)
        throw new ErrorResponse(400, 'REMAINING STOCK SHOULD NOT BE NEGATIVE NUMBER')

      const inventory = await Inventories.findOneAndUpdate(
        { _id: inventoryId, product: productId },
        {
          quantity: data.quantity,
          remaining,
          receivedAt: data.receivedAt,
          expiredAt: dayjs(data.receivedAt).add(1, 'year').toDate()
        },
        { new: true, runValidators: true, session }
      )
      if (!inventory) throw new ErrorResponse(500, 'FAILED TO UPDATE INVENTORY')

      await inventory.save({ session })
      await LogActivity(
        {
          type: 'inventory',
          action: 'updated',
          item: { id: inventory._id, name: product.name },
          changes: CompareValues(existing, inventory, INVENTORY_FIELDS)
        },
        user,
        session
      )

      return inventory
    })
  } finally {
    await session.endSession()
  }
}

export { CreateInventoryHelper, FindInventoryHelper, GetInventoriesHelper, UpdateInventoryHelper }
