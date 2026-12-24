import mongoose from 'mongoose'

import type { ProductDocument, ProductRequest, UpdateProductRequest } from './product.type.ts'
import type { UserAuthentication } from '../../shared/types/user.type.ts'
import { ArrangeImages, CreateProductSlug } from './product.utils.ts'
import { CartModel as Carts } from '../cart/cart.model.ts'
import { CompareValues, LogActivity } from '../activity/activity.utils.ts'
import {
  DeleteImages,
  ImageCleanupModel as ImageCleanups,
  UploadImages
} from '../../shared/service/image.service.ts'
import { ErrorResponse } from '../../shared/error/error_response.ts'
import { InventoryModel as Inventories } from '../inventory/inventory.model.ts'
import { ProductModel as Products } from './product.model.ts'
import { ReviewModel as Reviews } from '../review/review.model.ts'

const PRODUCT_FIELDS = ['name', 'price', 'description', 'unit', 'weightPerUnit']

const GetProductsHelper = async (): Promise<ProductDocument[]> => {
  return await Products.find().populate('inventories', 'remaining expiredAt')
}

const FindProductHelper = async (id: string): Promise<ProductDocument> => {
  const product = await Products.findById(id).populate({
    path: 'inventories',
    select: 'product quantity remaining receivedAt expiredAt'
  })

  if (!product) throw new ErrorResponse(404, 'PRODUCT NOT FOUND')

  return product
}

const CreateProductHelper = async (
  data: ProductRequest,
  user: UserAuthentication,
  files: Express.Multer.File[]
): Promise<ProductDocument> => {
  if (files.length === 0) throw new ErrorResponse(400, 'IMAGE IS REQUIRED')

  const slug = CreateProductSlug(data.name)
  const check = await Products.findOne({ slug })
  if (check) throw new ErrorResponse(400, 'PRODUCT NAME EXISTED')

  const images = await UploadImages(files, 'products')
  const session = await mongoose.startSession()
  try {
    return await session.withTransaction(async () => {
      const [product] = await Products.create(
        [
          {
            name: data.name,
            slug,
            price: data.price,
            images,
            description: data.description,
            unit: 'package',
            weightPerUnit: data.weightPerUnit,
            inventories: []
          }
        ],
        { session }
      )
      if (!product) throw new ErrorResponse(500, 'FAILED TO CREATE PRODUCT')

      await LogActivity(
        {
          type: 'product',
          action: 'created',
          item: { id: product._id, name: product.name },
          changes: [
            ...CompareValues({}, product, PRODUCT_FIELDS),
            { field: 'images', to: images.length }
          ]
        },
        user,
        session
      )

      return product
    })
  } catch (error) {
    await DeleteImages(images.map((image) => image.imagePublicID))
    throw error
  } finally {
    await session.endSession()
  }
}

const UpdateProductHelper = async (
  data: UpdateProductRequest,
  id: string,
  user: UserAuthentication,
  files: Express.Multer.File[]
): Promise<ProductDocument> => {
  const { imageOrder, ...fields } = data
  const product = await Products.findOne({ _id: id })
  if (!product) throw new ErrorResponse(404, 'PRODUCT NOT FOUND')

  const slug = CreateProductSlug(data.name)
  const check = await Products.findOne({ slug, _id: { $ne: id } })
  if (check) throw new ErrorResponse(400, 'PRODUCT NAME EXISTED')

  ArrangeImages(product.images, files, imageOrder)

  const uploaded = await UploadImages(files, 'products')
  const session = await mongoose.startSession()
  let result: { updated: ProductDocument; removed: string[] }
  try {
    result = await session.withTransaction(async () => {
      const current = await Products.findOne({ _id: id }).session(session)
      if (!current) throw new ErrorResponse(404, 'PRODUCT NOT FOUND')

      const images = ArrangeImages(current.images, uploaded, imageOrder)
      const removed = current.images
        .map((image) => image.imagePublicID)
        .filter((imageID) => !images.some((image) => image.imagePublicID === imageID))
      await ImageCleanups.insertMany(
        removed.map((_id) => ({ _id })),
        { session }
      )

      const updated = await Products.findOneAndUpdate(
        { _id: id },
        { ...fields, slug, images },
        { new: true, session }
      )
      if (!updated) throw new ErrorResponse(404, 'PRODUCT NOT FOUND')

      const changes = CompareValues(current, updated, PRODUCT_FIELDS)
      if (uploaded.length > 0 || removed.length > 0) {
        changes.push({ field: 'images', from: current.images.length, to: images.length })
      } else if (
        images.some((image, index) => image.imagePublicID !== current.images[index]?.imagePublicID)
      ) {
        changes.push({ field: 'imageOrder' })
      }
      await LogActivity(
        {
          type: 'product',
          action: 'updated',
          item: { id: updated._id, name: updated.name },
          changes
        },
        user,
        session
      )

      return { updated, removed }
    })
  } catch (error) {
    await DeleteImages(uploaded.map((image) => image.imagePublicID))
    throw error
  } finally {
    await session.endSession()
  }

  await DeleteImages(result.removed)

  return result.updated
}

const DeleteProductHelper = async (
  id: string,
  user: UserAuthentication
): Promise<ProductDocument> => {
  const session = await mongoose.startSession()
  let result: { product: ProductDocument; imageIDs: string[] }

  try {
    result = await session.withTransaction(async () => {
      const deleted = await Products.findOneAndDelete({ _id: id }).session(session)
      if (!deleted) throw new ErrorResponse(404, 'PRODUCT NOT FOUND')

      const reviews = await Reviews.find({ product: deleted._id }).select('images').session(session)
      const imageIDs = [deleted, ...reviews].flatMap(({ images }) =>
        images.map((image) => image.imagePublicID)
      )
      await ImageCleanups.insertMany(
        imageIDs.map((_id) => ({ _id })),
        { session }
      )
      const inventories = await Inventories.find({ product: deleted._id }).session(session)
      await Inventories.deleteMany({ product: deleted._id }).session(session)
      await Reviews.deleteMany({ product: deleted._id }).session(session)
      await Carts.updateMany(
        { 'products.product': deleted._id },
        { $pull: { products: { product: deleted._id } } }
      ).session(session)
      await LogActivity(
        {
          type: 'product',
          action: 'deleted',
          item: { id: deleted._id, name: deleted.name },
          changes: [
            ...CompareValues(deleted, {}, PRODUCT_FIELDS),
            { field: 'images', from: deleted.images.length },
            {
              field: 'stock',
              from: inventories.reduce((total, { remaining }) => total + remaining, 0)
            },
            { field: 'reviews', from: reviews.length }
          ]
        },
        user,
        session
      )

      return { product: deleted, imageIDs }
    })
  } finally {
    await session.endSession()
  }

  await DeleteImages(result.imageIDs)

  return result.product
}

export {
  CreateProductHelper,
  DeleteProductHelper,
  FindProductHelper,
  GetProductsHelper,
  UpdateProductHelper
}
