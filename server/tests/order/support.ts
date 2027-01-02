import { CartModel as Carts } from '../../src/api/cart/cart.model.ts'
import {
  CreateAddress,
  CreateInventory,
  CreateOrder,
  CreateProduct,
  CreateUser
} from '../support/data.ts'
import { images } from '../support/cloudinary.ts'
import { midtrans, WebhookBody } from '../support/midtrans.ts'
import { Request } from '../support/request.ts'

const SHIPPED = {
  payment: {
    status: 'settlement',
    paidAt: new Date('2026-03-09'),
    midtransTransactionID: 'transaction-1'
  },
  shipping: {
    status: 'shipped',
    deliveryMethod: 'courier',
    courier: 'JNE',
    fee: 15_000,
    trackingNumber: 'JNE-12345',
    shippedAt: new Date('2026-03-10T05:00:00Z'),
    proofImage: { imageURL: 'http://images.test/old.png', imagePublicID: 'old-image' }
  }
}

const CreateReservedOrder = async (fields: Record<string, any> = {}) => {
  const user = await CreateUser()
  const product = await CreateProduct()
  const inventory = await CreateInventory(product, { quantity: 100, remaining: 95 })
  const order = await CreateOrder(user, product, {
    reservedStocks: [{ inventory: inventory._id, quantity: 5 }],
    ...fields
  })
  return { user, product, inventory, order }
}

const Checkout = async (
  user: Awaited<ReturnType<typeof CreateUser>>,
  fields: Record<string, unknown> = {}
) => {
  const address = await CreateAddress(user)
  const cart = await Carts.findOne({ user: user._id })
    .populate<{
      products: {
        product: { sizes: { weightPerUnit: number; price: number }[] } | null
        weightPerUnit: number
        quantity: number
      }[]
    }>('products.product', 'sizes')
    .lean()
  const total = (cart?.products ?? []).reduce(
    (sum, { product, weightPerUnit, quantity }) =>
      sum +
      (product?.sizes.find((size) => size.weightPerUnit === weightPerUnit)?.price ?? 0) * quantity,
    5_000
  )
  return await Request('POST', '/customers/orders', {
    user,
    body: { address: String(address._id), paymentMethod: 'qris', total, ...fields }
  })
}

const Notify = async (
  order: { _id: unknown; totalPrice: number },
  transaction_status: string,
  transaction_id = 'transaction-1',
  fraud_status = 'accept'
) => {
  const order_id = String(order._id)
  midtrans.status.mockResolvedValue({ order_id, transaction_id, transaction_status, fraud_status })
  return await Request('POST', '/midtrans-notification', {
    body: WebhookBody(order_id, transaction_id, order.totalPrice)
  })
}

const HoldUploads = () => {
  const { promise, resolve } = Promise.withResolvers<void>()
  let count = 0
  images.upload.mockImplementation(async (folder) => {
    count += 1
    const public_id = `${folder}/race-${count}`
    if (count === 2) resolve()
    await promise
    return { secure_url: `http://images.test/${public_id}.png`, public_id }
  })
}

export { Checkout, CreateReservedOrder, HoldUploads, Notify, SHIPPED }
