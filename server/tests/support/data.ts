import { hash } from 'bcrypt'
import dayjs from 'dayjs'
import { Types } from 'mongoose'

import { AddressModel as Addresses } from '../../src/api/address/address.model.ts'
import { CartModel as Carts } from '../../src/api/cart/cart.model.ts'
import { CreateProductSlug } from '../../src/api/product/product.utils.ts'
import { InventoryModel as Inventories } from '../../src/api/inventory/inventory.model.ts'
import { OrderModel as Orders } from '../../src/api/order/order.model.ts'
import { ProductModel as Products } from '../../src/api/product/product.model.ts'
import { ReviewModel as Reviews } from '../../src/api/review/review.model.ts'
import { UserModel as Users } from '../../src/api/users/user.model.ts'

type Fields = Record<string, any>
type TestProduct = {
  _id: Types.ObjectId
  name: string
  sizes: { weightPerUnit: number; price: number }[]
}

const PASSWORD = 'correct-password'

let count = 0

const CreateUser = async (fields: Fields = {}) => {
  count++
  return await Users.create({
    name: `Customer ${count}`,
    phoneNumber: `+62812${String(count).padStart(7, '0')}`,
    email: `customer${count}@example.com`,
    password: await hash(PASSWORD, 4),
    avatar: { imageURL: 'http://images.test/avatar.png', imagePublicID: `avatar-${count}` },
    ...fields
  })
}

const CreateAddress = async (user: { _id: Types.ObjectId }, fields: Fields = {}) =>
  await Addresses.create({
    user: user._id,
    label: 'Home',
    recipientName: 'Budi',
    phoneNumber: '+6281234567890',
    fullAddress: 'Jalan Contoh 1',
    latitude: -7.506,
    longitude: 110.208,
    notes: 'Pagar hijau',
    default: false,
    ...fields
  })

const CreateProduct = async (fields: Fields = {}) => {
  count++
  const { price = 50_000, weightPerUnit = 5, ...rest } = fields
  const name = fields.name ?? `Beras ${count}`
  return await Products.create({
    name,
    slug: CreateProductSlug(name),
    sizes: [{ weightPerUnit, price }],
    images: [{ imageURL: 'http://images.test/product.png', imagePublicID: `product-${count}` }],
    ...rest
  })
}

const CreateInventory = async (product: { _id: Types.ObjectId }, fields: Fields = {}) => {
  const quantity = fields.quantity ?? 100
  const inventory = await Inventories.create({
    product: product._id,
    quantity,
    remaining: quantity,
    receivedAt: dayjs().subtract(1, 'day').toDate(),
    expiredAt: dayjs().add(1, 'year').toDate(),
    ...fields
  })
  await Products.updateOne({ _id: product._id }, { $push: { inventories: inventory._id } })
  return inventory
}

const CreateCart = async (
  user: { _id: Types.ObjectId },
  lines: { product: TestProduct; weightPerUnit?: number; quantity: number }[]
) =>
  await Carts.create({
    user: user._id,
    products: lines.map(({ product, weightPerUnit, quantity }) => ({
      product: product._id,
      weightPerUnit: weightPerUnit ?? product.sizes[0]!.weightPerUnit,
      quantity
    }))
  })

const CreateOrder = async (
  user: { _id: Types.ObjectId },
  product: TestProduct,
  fields: Fields = {}
) => {
  const { payment, shipping, ...rest } = fields
  const _id = new Types.ObjectId()
  return await Orders.create({
    _id,
    user: user._id,
    products: [
      {
        product: product._id,
        name: product.name,
        price: product.sizes[0]!.price,
        weightPerUnit: product.sizes[0]!.weightPerUnit,
        quantity: 1
      }
    ],
    totalPrice: product.sizes[0]!.price,
    payment: {
      status: 'pending',
      expiryTime: dayjs().add(24, 'hour').toDate(),
      midtransOrderID: String(_id),
      midtransTransactionID: `snap-${_id}`,
      ...payment
    },
    shipping: {
      status: 'pending',
      address: {
        recipientName: 'Budi',
        phoneNumber: '+6281234567890',
        fullAddress: 'Jalan Contoh 1',
        latitude: -7.506,
        longitude: 110.208,
        notes: 'Pagar hijau'
      },
      ...shipping
    },
    ...rest
  })
}

const CreateReview = async (
  user: { _id: Types.ObjectId },
  product: { _id: Types.ObjectId },
  fields: Fields = {}
) =>
  await Reviews.create({
    user: user._id,
    product: product._id,
    order: new Types.ObjectId(),
    rating: 5,
    comment: 'Beras enak',
    ...fields
  })

export {
  CreateAddress,
  CreateCart,
  CreateInventory,
  CreateOrder,
  CreateProduct,
  CreateReview,
  CreateUser,
  PASSWORD
}
