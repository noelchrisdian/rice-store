import type { HydratedDocument, InferSchemaType, Types } from 'mongoose'

import type { ObjectId } from '../../shared/types/id_schema.type.ts'
import type { OrderSchemaModel } from './order.model.ts'
import type { Page } from '../../shared/types/pagination.type.ts'
import type { Product } from '../product/product.type.ts'

type Order = InferSchemaType<typeof OrderSchemaModel>
type OrderDocument = HydratedDocument<Order>

type OrderPopulatedDetail = {
  user: (OrderMidtransUser & { _id: Types.ObjectId }) | null
  products: {
    _id: Types.ObjectId
    product: (Pick<Product, 'name' | 'image' | 'weightPerUnit'> & { _id: Types.ObjectId }) | null
    quantity: number
    name?: string | null
    price?: number | null
    weightPerUnit?: number | null
    reviewed: boolean
  }[]
}

type OrderDetail = Omit<Order, keyof OrderPopulatedDetail> &
  OrderPopulatedDetail & { _id: Types.ObjectId }

type OrderSnap = {
  token: string
  redirect_url: string
}

type OrderCreateResponse = {
  orderID: Types.ObjectId
  snap: OrderSnap
}

type OrderPaginationResponse = {
  orders: Order[]
  meta: Page
}

type OrderPopulatedProduct = {
  _id: Types.ObjectId
  name: string
  price: number
  weightPerUnit: number
}

type OrderPopulatedItem = {
  product: OrderPopulatedProduct | null
  quantity: number
}

type OrderPopulatedCart = {
  _id: Types.ObjectId
  products: { product: OrderPopulatedProduct; quantity: number }[]
}

type OrderSnapInput = {
  _id: Types.ObjectId
  totalPrice: number
  expiryTime: Date
  items: { product: Types.ObjectId; name: string; price: number; quantity: number }[]
}

type OrderMidtransUser = {
  name: string
  email: string
  phoneNumber: string
  address: string
}

type OrderIdParams = {
  id: ObjectId
}

export type {
  Order,
  OrderCreateResponse,
  OrderDetail,
  OrderDocument,
  OrderIdParams,
  OrderMidtransUser,
  OrderPaginationResponse,
  OrderPopulatedCart,
  OrderPopulatedDetail,
  OrderPopulatedItem,
  OrderSnap,
  OrderSnapInput
}
