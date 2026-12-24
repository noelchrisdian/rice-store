import type { NextFunction, Request, Response } from 'express'

import type { UserRequest } from '../../shared/types/user.type.ts'
import {
  CreateProductHelper,
  DeleteProductHelper,
  FindProductHelper,
  GetProductsHelper,
  UpdateProductHelper
} from './product.helper.ts'
import { ObjectIdSchema } from '../../shared/types/id_schema.type.ts'
import { ProductSchema, UpdateProductSchema } from './product.schema.ts'
import { SendSuccess } from '../../shared/utils/response.utils.ts'
import { ValidationInput } from '../../shared/utils/input_validation.utils.ts'

const GetProducts = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const products = await GetProductsHelper()
    SendSuccess(res, products, 'Products fetched successfully')
  } catch (error) {
    next(error)
  }
}

const FindProduct = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = await ValidationInput(ObjectIdSchema, req.params.id)
    const product = await FindProductHelper(id)
    SendSuccess(res, product, `${product.name} fetched successfully`)
  } catch (error) {
    next(error)
  }
}

const CreateProduct = async (req: UserRequest, res: Response, next: NextFunction) => {
  try {
    const data = await ValidationInput(ProductSchema, req.body)
    const product = await CreateProductHelper(
      data,
      req.user!,
      (req.files ?? []) as Express.Multer.File[]
    )
    SendSuccess(res, product, `${product.name} has been created`, 201)
  } catch (error) {
    next(error)
  }
}

const UpdateProduct = async (req: UserRequest, res: Response, next: NextFunction) => {
  try {
    const id = await ValidationInput(ObjectIdSchema, req.params.id)
    const data = await ValidationInput(UpdateProductSchema, req.body)
    const product = await UpdateProductHelper(
      data,
      id,
      req.user!,
      (req.files ?? []) as Express.Multer.File[]
    )
    SendSuccess(res, product, `${product.name} has been updated`)
  } catch (error) {
    next(error)
  }
}

const DeleteProduct = async (req: UserRequest, res: Response, next: NextFunction) => {
  try {
    const id = await ValidationInput(ObjectIdSchema, req.params.id)
    const product = await DeleteProductHelper(id, req.user!)
    SendSuccess(res, product, `${product.name} has been deleted`)
  } catch (error) {
    next(error)
  }
}

export { CreateProduct, DeleteProduct, FindProduct, GetProducts, UpdateProduct }
