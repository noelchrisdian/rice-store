import type { HydratedDocument, InferSchemaType, Types } from 'mongoose'
import type { z } from 'zod'

import type { Address } from '../address/address.type.ts'
import type { Image } from '../../shared/service/image.service.ts'
import type { OrderSchema } from './order.schema.ts'
import type { OrderSchemaModel } from './order.model.ts'
import type { Page } from '../../shared/types/pagination.type.ts'
import type { Product } from '../product/product.type.ts'

type Order = InferSchemaType<typeof OrderSchemaModel>
type OrderDocument = HydratedDocument<Order>

type OrderRequest = z.infer<typeof OrderSchema>

type OrderPopulatedDetail = {
  user: (OrderMidtransUser & { _id: Types.ObjectId }) | null
  products: {
    _id: Types.ObjectId
    product: (Pick<Product, 'name' | 'slug' | 'weightPerUnit'> & {
      _id: Types.ObjectId
      images: Image[]
    }) | null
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
  snap?: OrderSnap
}

type OrderPaginationResponse = {
  orders: Order[]
  meta: Page
}

type OrderPopulatedProduct = {
  _id: Types.ObjectId
  name: string
  price: number
  slug: string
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
  fee: number
  paymentMethod: Exclude<OrderRequest['paymentMethod'], 'cod'>
  expiryTime: Date
  address: Pick<Address, 'recipientName' | 'phoneNumber' | 'fullAddress'>
  items: OrderPopulatedCart['products']
}

type OrderMidtransUser = {
  name: string
  email: string
  phoneNumber: string
}

export type {
  Order,
  OrderCreateResponse,
  OrderDetail,
  OrderDocument,
  OrderMidtransUser,
  OrderPaginationResponse,
  OrderPopulatedCart,
  OrderPopulatedDetail,
  OrderPopulatedItem,
  OrderRequest,
  OrderSnap,
  OrderSnapInput
}
