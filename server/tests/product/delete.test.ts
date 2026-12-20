import { describe, expect, it, vi } from 'vitest'

import {
  CreateCart,
  CreateInventory,
  CreateOrder,
  CreateProduct,
  CreateReview,
  CreateUser
} from '../support/data.ts'
import { CartModel as Carts } from '../../src/api/cart/cart.model.ts'
import { images } from '../support/cloudinary.ts'
import { InventoryModel as Inventories } from '../../src/api/inventory/inventory.model.ts'
import { OrderModel as Orders } from '../../src/api/order/order.model.ts'
import { ProductModel as Products } from '../../src/api/product/product.model.ts'
import { Request } from '../support/request.ts'
import { ReviewModel as Reviews } from '../../src/api/review/review.model.ts'

describe('DELETE /admin/products/:id', () => {
  it('deletes the product with its batches, reviews, cart lines and image only', async () => {
    const user = await CreateUser({ role: 'admin' })
    const first = await CreateUser()
    const second = await CreateUser()
    const product = await CreateProduct({ name: 'Beras Merah' })
    const other = await CreateProduct()
    await CreateInventory(product)
    await CreateInventory(product, { expiredAt: new Date('2020-01-01') })
    const otherInventory = await CreateInventory(other)
    await CreateReview(first, product)
    await CreateReview(second, product, { deleted: true })
    const otherReview = await CreateReview(first, other)
    await CreateCart(first, [
      { product, quantity: 1 },
      { product: other, quantity: 3 }
    ])
    await CreateCart(second, [{ product, quantity: 2 }])

    const { status, body } = await Request('DELETE', `/admin/products/${product._id}`, { user })

    expect(status).toBe(200)
    expect(body.message).toBe('Beras Merah has been deleted')
    expect(body.data._id).toBe(String(product._id))
    expect(await Products.distinct('_id')).toEqual([other._id])
    expect(await Inventories.distinct('_id')).toEqual([otherInventory._id])
    expect(await Reviews.distinct('_id')).toEqual([otherReview._id])
    expect((await Carts.findOne({ user: first._id }).lean())!.products).toEqual([
      expect.objectContaining({ product: other._id, quantity: 3 })
    ])
    expect((await Carts.findOne({ user: second._id }).lean())!.products).toEqual([])
    expect(images.destroy).toHaveBeenCalledExactlyOnceWith(product.image!.imagePublicID)
  })

  it('keeps existing orders with the name and price of the product', async () => {
    const user = await CreateUser({ role: 'admin' })
    const product = await CreateProduct({ name: 'Beras Merah', price: 70_000 })
    const order = await CreateOrder(await CreateUser(), product)
    const before = await Orders.findById(order._id).lean()

    const { status } = await Request('DELETE', `/admin/products/${product._id}`, { user })

    expect(status).toBe(200)
    const after = await Orders.findById(order._id).lean()
    expect(after).toEqual(before)
    expect(after!.products).toMatchObject([{ name: 'Beras Merah', price: 70_000 }])
  })

  it('keeps everything, including the image, when the last step fails', async () => {
    const user = await CreateUser({ role: 'admin' })
    const product = await CreateProduct()
    await CreateInventory(product)
    await CreateReview(user, product)
    await CreateCart(user, [{ product, quantity: 1 }])
    const updateMany = vi.spyOn(Carts, 'updateMany').mockImplementationOnce(() => {
      throw new Error('Database is down')
    })

    const { status } = await Request('DELETE', `/admin/products/${product._id}`, { user })

    expect(status).toBe(500)
    expect(updateMany).toHaveBeenCalledOnce()
    expect(await Products.countDocuments()).toBe(1)
    expect(await Inventories.countDocuments()).toBe(1)
    expect(await Reviews.countDocuments()).toBe(1)
    expect((await Carts.findOne().lean())!.products).toHaveLength(1)
    expect(images.destroy).not.toHaveBeenCalled()
  })

  it('succeeds when Cloudinary cannot delete the image', async () => {
    const user = await CreateUser({ role: 'admin' })
    const product = await CreateProduct()
    images.destroy.mockRejectedValueOnce(new Error('Cloudinary is down'))

    const { status } = await Request('DELETE', `/admin/products/${product._id}`, { user })

    expect(status).toBe(200)
    expect(images.destroy).toHaveBeenCalledOnce()
    expect(await Products.countDocuments()).toBe(0)
  })

  it('succeeds once for simultaneous requests, and the others give a 404', async () => {
    const user = await CreateUser({ role: 'admin' })
    const product = await CreateProduct()
    await CreateInventory(product)

    const replies = await Promise.all(
      [1, 2, 3].map(() => Request('DELETE', `/admin/products/${product._id}`, { user }))
    )

    expect(replies.map(({ status }) => status).sort()).toEqual([200, 404, 404])
    expect(images.destroy).toHaveBeenCalledOnce()
    expect(await Products.countDocuments()).toBe(0)
    expect(await Inventories.countDocuments()).toBe(0)
  })
})
