import type { InferSchemaType, Types } from 'mongoose'
import { z } from 'zod'

import type { Image } from '../../shared/service/image.service.ts'
import { CartSchemaModel } from './cart.model.ts'
import { CartSchema } from './cart.schema.ts'

type Cart = InferSchemaType<typeof CartSchemaModel>
type CartRequest = z.infer<typeof CartSchema>

type CartPopulatedInventory = {
  _id: Types.ObjectId
  remaining: number
}

type CartPopulatedProduct = {
  _id: Types.ObjectId
  stockKg: number
  name: string
  slug: string
  sizes: { weightPerUnit: number; price: number }[]
  images: Image[]
  inventories: CartPopulatedInventory[]
}

type PopulatedCartItem = {
  _id: Types.ObjectId
  product: CartPopulatedProduct | null
  weightPerUnit: number
  quantity: number
  addedAt: Date
}

type CartProductResponse = {
  _id: string
  stockKg: number
  name: string
  slug: string
  images: Image[]
  inventories: {
    _id: string
    remaining: number
  }[]
}

type CartItemResponse = {
  _id: string
  product: CartProductResponse
  weightPerUnit: number
  price: number
  quantity: number
  addedAt: string
}

type CartResponse = {
  _id?: string
  user: string
  products: CartItemResponse[]
  createdAt?: string
  updatedAt?: string
  total: number
}

export type { Cart, CartRequest, CartResponse, PopulatedCartItem }
