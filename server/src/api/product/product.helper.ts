import mongoose from 'mongoose'
import { v2 as cloudinary } from 'cloudinary'
import type { UploadApiResponse } from 'cloudinary'

import type { ProductDocument, ProductRequest } from './product.type.ts'
import { CartModel as Carts } from '../cart/cart.model.ts'
import { CloudinaryUploader } from '../../shared/service/multer.service.ts'
import { CreateProductSlug } from './product.utils.ts'
import { ErrorResponse } from '../../shared/error/error_response.ts'
import { InventoryModel as Inventories } from '../inventory/inventory.model.ts'
import { ProductModel as Products } from './product.model.ts'
import { ReviewModel as Reviews } from '../review/review.model.ts'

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
  file?: Express.Multer.File
): Promise<ProductDocument> => {
  if (!file) throw new ErrorResponse(400, 'IMAGE IS REQUIRED')
  const slug = CreateProductSlug(data.name)
  let uploadImage: UploadApiResponse | undefined

  try {
    const check = await Products.findOne({ slug })
    if (check) throw new ErrorResponse(400, 'PRODUCT NAME EXISTED')

    uploadImage = await CloudinaryUploader(file.buffer, 'products')

    return await Products.create({
      name: data.name,
      slug,
      price: data.price,
      image: {
        imageURL: uploadImage.secure_url,
        imagePublicID: uploadImage.public_id
      },
      description: data.description,
      unit: 'package',
      weightPerUnit: data.weightPerUnit,
      inventories: []
    })
  } catch (error) {
    if (uploadImage?.public_id) {
      await cloudinary.uploader
        .destroy(uploadImage.public_id)
        .catch((error) => console.error(`FAILED TO DELETE IMAGE : ${error}`))
    }
    throw error
  }
}

const UpdateProductHelper = async (
  data: ProductRequest,
  id: string,
  file?: Express.Multer.File
): Promise<ProductDocument> => {
  const product = await Products.findOne({ _id: id })
  if (!product) throw new ErrorResponse(404, 'PRODUCT NOT FOUND')

  const slug = CreateProductSlug(data.name)
  const check = await Products.findOne({ slug, _id: { $ne: id } })
  if (check) throw new ErrorResponse(400, 'PRODUCT NAME EXISTED')

  let uploadImage: UploadApiResponse | undefined
  try {
    const updateData: ProductRequest & { slug: string; image?: ProductDocument['image'] } = {
      ...data,
      slug
    }
    if (file) {
      uploadImage = await CloudinaryUploader(file.buffer, 'products')
      updateData.image = {
        imageURL: uploadImage.secure_url,
        imagePublicID: uploadImage.public_id
      }
    }

    const updated = await Products.findOneAndUpdate({ _id: id }, updateData, { new: true })
    if (!updated) throw new ErrorResponse(404, 'PRODUCT NOT FOUND')

    if (file && product.image?.imagePublicID) {
      await cloudinary.uploader
        .destroy(product.image.imagePublicID)
        .catch((error) => console.error(`FAILED TO DELETE IMAGE : ${error}`))
    }

    return updated
  } catch (error) {
    if (uploadImage?.public_id) {
      await cloudinary.uploader
        .destroy(uploadImage.public_id)
        .catch((error) => console.error(`FAILED TO DELETE IMAGE : ${error}`))
    }
    throw error
  }
}

const DeleteProductHelper = async (id: string): Promise<ProductDocument> => {
  const session = await mongoose.startSession()
  let product: ProductDocument

  try {
    product = await session.withTransaction(async () => {
      const deleted = await Products.findOneAndDelete({ _id: id }).session(session)
      if (!deleted) throw new ErrorResponse(404, 'PRODUCT NOT FOUND')

      await Inventories.deleteMany({ product: deleted._id }).session(session)
      await Reviews.deleteMany({ product: deleted._id }).session(session)
      await Carts.updateMany(
        { 'products.product': deleted._id },
        { $pull: { products: { product: deleted._id } } }
      ).session(session)

      return deleted
    })
  } finally {
    await session.endSession()
  }

  if (product.image?.imagePublicID) {
    await cloudinary.uploader
      .destroy(product.image.imagePublicID)
      .catch((error) => console.error(`FAILED TO DELETE IMAGE : ${error}`))
  }

  return product
}

export {
  CreateProductHelper,
  DeleteProductHelper,
  FindProductHelper,
  GetProductsHelper,
  UpdateProductHelper
}
