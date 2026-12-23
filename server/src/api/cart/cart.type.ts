import type { InferSchemaType, Types } from 'mongoose'
import { z } from 'zod'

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
  stock: number
  name: string
  slug: string
  price: number
  weightPerUnit: number
  image: {
    imageURL: string
    imagePublicID: string
  }
  inventories: CartPopulatedInventory[]
}

type PopulatedCartItem = {
  _id: Types.ObjectId
  product: CartPopulatedProduct | null
  quantity: number
  addedAt: Date
}

type CartProductResponse = {
  _id: string
  stock: number
  name: string
  slug: string
  price: number
  weightPerUnit: number
  image: {
    imageURL: string
    imagePublicID: string
  } | null
  inventories: {
    _id: string
    remaining: number
  }[]
}

type CartItemResponse = {
  _id: string
  product: CartProductResponse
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
