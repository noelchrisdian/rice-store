import { Types } from 'mongoose'
import { describe, expect, it } from 'vitest'

import { CreateOrder, CreateProduct, CreateUser } from '../support/data.ts'
import { ProductModel as Products } from '../../src/api/product/product.model.ts'
import { Request } from '../support/request.ts'
import { UserModel as Users } from '../../src/api/users/user.model.ts'

describe.each([
  ['/customers/orders/:id', 'customer'],
  ['/customers/orders/:id/invoice', 'customer'],
  ['/admin/orders/:id', 'admin'],
  ['/admin/orders/:id/invoice', 'admin']
])('GET %s', (route, role) => {
  it('returns the order with its product and customer, without the password', async () => {
    const customer = await CreateUser({ name: 'Budi' })
    const user = role === 'admin' ? await CreateUser({ role }) : customer
    const product = await CreateProduct({ name: 'Beras Pandan', price: 70_000 })
    const order = await CreateOrder(customer, product)

    const { status, body } = await Request('GET', route.replace(':id', String(order._id)), { user })

    expect(status).toBe(200)
    expect(body.message).toBe('Order fetched successfully')
    expect(body.data).toMatchObject({
      _id: String(order._id),
      totalPrice: 70_000,
      products: [
        {
          name: 'Beras Pandan',
          price: 70_000,
          quantity: 1,
          product: {
            _id: String(product._id),
            slug: 'beras-pandan',
            images: [{ imageURL: product.images[0]!.imageURL }]
          }
        }
      ]
    })
    expect(body.data.user).toEqual({
      _id: String(customer._id),
      name: 'Budi',
      phoneNumber: customer.phoneNumber,
      email: customer.email
    })
  })

  it('keeps the order line when the product was deleted', async () => {
    const customer = await CreateUser()
    const user = role === 'admin' ? await CreateUser({ role }) : customer
    const product = await CreateProduct({ name: 'Beras Hilang', price: 70_000 })
    const order = await CreateOrder(customer, product)
    await Products.deleteOne({ _id: product._id })

    const { status, body } = await Request('GET', route.replace(':id', String(order._id)), { user })

    expect(status).toBe(200)
    expect(body.data.products).toMatchObject([
      { product: null, name: 'Beras Hilang', price: 70_000, weightPerUnit: 5, quantity: 1 }
    ])
  })

  it('gives 404 for an unknown order', async () => {
    const user = await CreateUser({ role })
    const path = route.replace(':id', String(new Types.ObjectId()))

    const { status, body } = await Request('GET', path, { user })

    expect(status).toBe(404)
    expect(body).toEqual({ data: null, code: 404, message: 'ORDER NOT FOUND' })
  })
})

describe('access to the data of an order', () => {
  it.each(['', '/invoice'])(
    'does not show the order of another customer: /:id%s',
    async (suffix) => {
      const order = await CreateOrder(await CreateUser(), await CreateProduct())
      const path = `/customers/orders/${order._id}${suffix}`

      const { status, body } = await Request('GET', path, { user: await CreateUser() })

      expect(status).toBe(403)
      expect(body).toEqual({ data: null, code: 403, message: 'USER NOT AUTHORIZED' })
    }
  )

  it('shows the order of a deleted customer to an admin', async () => {
    const customer = await CreateUser()
    const order = await CreateOrder(customer, await CreateProduct())
    await Users.deleteOne({ _id: customer._id })
    const user = await CreateUser({ role: 'admin' })

    const { status, body } = await Request('GET', `/admin/orders/${order._id}`, { user })

    expect(status).toBe(200)
    expect(body.data).toMatchObject({ _id: String(order._id), user: null })
  })

  it('does not show passwords in the admin order list', async () => {
    await CreateOrder(await CreateUser({ name: 'Budi' }), await CreateProduct())
    const user = await CreateUser({ role: 'admin' })

    const { body } = await Request('GET', '/admin/orders', { user })

    expect(body.data.orders[0].user.name).toBe('Budi')
    expect(body.data.orders[0].user).not.toHaveProperty('password')
  })
})

describe('a malformed order ID', () => {
  it.each([
    ['GET', '/customers/orders/abc', 'customer'],
    ['GET', '/customers/orders/abc/invoice', 'customer'],
    ['POST', '/customers/orders/abc/cancel-order', 'customer'],
    ['GET', '/admin/orders/abc', 'admin'],
    ['GET', '/admin/orders/abc/invoice', 'admin'],
    ['PATCH', '/admin/orders/abc/shipped', 'admin'],
    ['PATCH', '/admin/orders/abc/edit-shipping', 'admin'],
    ['PATCH', '/admin/orders/abc/delivered', 'admin']
  ])('is rejected by %s %s', async (method, path, role) => {
    const { status, body } = await Request(method, path, { user: await CreateUser({ role }) })

    expect(status).toBe(400)
    expect(body.errors).toEqual(['Invalid ID format'])
  })
})
