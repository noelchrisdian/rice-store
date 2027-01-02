import { describe, expect, it, vi } from 'vitest'

import { ActivityModel as Activities } from '../../src/api/activity/activity.model.ts'
import { CreateInventory, CreateProduct, CreateReview, CreateUser } from '../support/data.ts'
import { CreateReservedOrder } from '../order/support.ts'
import { Form, ImagesForm, Request } from '../support/request.ts'
import { InventoryModel as Inventories } from '../../src/api/inventory/inventory.model.ts'
import { OrderModel as Orders } from '../../src/api/order/order.model.ts'
import { ProductModel as Products } from '../../src/api/product/product.model.ts'

const PRODUCT = {
  name: 'Beras Merah',
  sizes: '[{"weightPerUnit":10,"price":70000}]',
  description: 'Pulen'
}
const SHIPPING = {
  deliveryMethod: 'courier',
  courier: 'JNE',
  fee: '15000',
  trackingNumber: 'JNE-12345',
  shippedAt: '2026-03-10'
}
const PAID = { payment: { status: 'settlement' }, shipping: { status: 'processing' } }
const SHIPPED = {
  payment: { status: 'settlement' },
  shipping: {
    ...SHIPPING,
    status: 'shipped',
    fee: 15_000,
    shippedAt: new Date('2026-03-10'),
    proofImage: { imageURL: 'http://images.test/old.png', imagePublicID: 'old-proof' }
  }
}
const IMAGES = ['a', 'b'].map((id) => ({ imageURL: `http://images.test/${id}`, imagePublicID: id }))

const Admin = async () => await CreateUser({ role: 'admin', name: 'Noel' })

const Entries = async () =>
  (await Activities.find().sort({ createdAt: 1 }).select('-_id -__v').lean()).map(
    ({ createdAt: _, ...entry }) => entry
  )

describe('the activity log of a product', () => {
  it('has the values of a new product', async () => {
    const user = await Admin()

    const { status, body } = await Request('POST', '/admin/products', {
      user,
      body: ImagesForm(PRODUCT, ['a', 'b'])
    })

    expect(status).toBe(201)
    expect(await Entries()).toEqual([
      {
        admin: { id: user._id, name: 'Noel' },
        type: 'product',
        action: 'created',
        item: { id: expect.anything(), name: 'Beras Merah' },
        changes: [
          { field: 'name', to: 'Beras Merah' },
          { field: 'sizes', to: [{ weightPerUnit: 10, price: 70_000 }] },
          { field: 'description', to: 'Pulen' },
          { field: 'unit', to: 'package' },
          { field: 'images', to: 2 }
        ]
      }
    ])
    expect(String((await Activities.findOne().orFail()).item!.id)).toBe(body.data._id)
  })

  it('has only the changed fields of an edit', async () => {
    const user = await Admin()
    const product = await CreateProduct({ name: 'Beras Putih', price: 50_000, weightPerUnit: 10 })

    await Request('PUT', `/admin/products/${product._id}`, {
      user,
      body: ImagesForm({ ...PRODUCT, name: 'Beras Putih' }, [])
    })

    expect(await Entries()).toMatchObject([
      {
        action: 'updated',
        item: { id: product._id, name: 'Beras Putih' },
        changes: [
          {
            field: 'sizes',
            from: [{ weightPerUnit: 10, price: 50_000 }],
            to: [{ weightPerUnit: 10, price: 70_000 }]
          },
          { field: 'description', to: 'Pulen' }
        ]
      }
    ])
  })

  it('shows the complete old and new list when a size is added', async () => {
    const user = await Admin()
    const product = await CreateProduct({
      name: PRODUCT.name,
      price: 70_000,
      weightPerUnit: 10,
      description: 'Pulen'
    })
    const sizes = [
      { weightPerUnit: 5, price: 35_000 },
      { weightPerUnit: 10, price: 70_000 }
    ]

    await Request('PUT', `/admin/products/${product._id}`, {
      user,
      body: ImagesForm({ ...PRODUCT, sizes: JSON.stringify(sizes) }, [])
    })

    expect((await Entries()).map(({ changes }) => changes)).toEqual([
      [{ field: 'sizes', from: [{ weightPerUnit: 10, price: 70_000 }], to: sizes }]
    ])
  })

  it.each([
    ['an added image', undefined, ['c'], [{ field: 'images', from: 2, to: 3 }]],
    ['a removed image', ['a'], [], [{ field: 'images', from: 2, to: 1 }]],
    ['a replaced image', ['a', 'new'], ['c'], [{ field: 'images', from: 2, to: 2 }]],
    ['another image order', ['b', 'a'], [], [{ field: 'imageOrder' }]]
  ])('shows %s', async (_name, imageOrder, files, changes) => {
    const user = await Admin()
    const product = await CreateProduct({
      name: PRODUCT.name,
      price: 70_000,
      weightPerUnit: 10,
      description: 'Pulen',
      images: IMAGES
    })

    const { status } = await Request('PUT', `/admin/products/${product._id}`, {
      user,
      body: ImagesForm(
        { ...PRODUCT, ...(imageOrder && { imageOrder: JSON.stringify(imageOrder) }) },
        files
      )
    })

    expect(status).toBe(200)
    expect((await Entries()).map((entry) => entry.changes)).toEqual([changes])
  })

  it('has the last values, the stock and the number of reviews of a deleted product', async () => {
    const user = await Admin()
    const product = await CreateProduct({ name: 'Beras Putih', images: IMAGES })
    await CreateInventory(product, { quantity: 100, remaining: 40 })
    await CreateInventory(product, { quantity: 30 })
    await CreateReview(user, product)
    await CreateReview(user, product, { deleted: true })

    await Request('DELETE', `/admin/products/${product._id}`, { user })

    expect(await Entries()).toEqual([
      {
        admin: { id: user._id, name: 'Noel' },
        type: 'product',
        action: 'deleted',
        item: { id: product._id, name: 'Beras Putih' },
        changes: [
          { field: 'name', from: 'Beras Putih' },
          { field: 'sizes', from: [{ weightPerUnit: 5, price: 50_000 }] },
          { field: 'unit', from: 'package' },
          { field: 'images', from: 2 },
          { field: 'stock', from: 70 },
          { field: 'reviews', from: 2 }
        ]
      }
    ])
  })

  it('keeps the old names after a rename and a deletion', async () => {
    const user = await Admin()
    const product = await CreateProduct({ name: 'Beras Putih' })
    const path = `/admin/products/${product._id}`

    await Request('PUT', path, { user, body: ImagesForm({ ...PRODUCT, name: 'Beras Baru' }, []) })
    await user.updateOne({ name: 'Other name' })
    await Request('PUT', path, { user, body: ImagesForm(PRODUCT, []) })
    await Request('DELETE', path, { user })

    expect((await Entries()).map(({ admin, item }) => [admin!.name, item!.name])).toEqual([
      ['Noel', 'Beras Baru'],
      ['Other name', 'Beras Merah'],
      ['Other name', 'Beras Merah']
    ])
  })
})

describe('the activity log of an inventory', () => {
  it('has the values of a new inventory', async () => {
    const user = await Admin()
    const product = await CreateProduct({ name: 'Beras Putih' })

    const { body } = await Request('POST', `/admin/products/${product._id}/inventories`, {
      user,
      body: { quantity: 100, receivedAt: '2026-01-01' }
    })

    const entries = await Entries()
    expect(entries).toMatchObject([
      {
        type: 'inventory',
        action: 'created',
        item: { name: 'Beras Putih' },
        changes: [
          { field: 'quantity', to: 100 },
          { field: 'remaining', to: 100 },
          { field: 'receivedAt', to: new Date('2026-01-01') }
        ]
      }
    ])
    expect(String(entries[0]!.item!.id)).toBe(body.data._id)
  })

  it('shows the quantity and the remaining stock of an edit', async () => {
    const user = await Admin()
    const product = await CreateProduct({ name: 'Beras Putih' })
    const receivedAt = new Date('2026-01-01')
    const inventory = await CreateInventory(product, { quantity: 100, remaining: 40, receivedAt })

    await Request('PUT', `/admin/products/${product._id}/inventories/${inventory._id}`, {
      user,
      body: { quantity: 120, receivedAt: '2026-01-01' }
    })

    expect(await Entries()).toEqual([
      {
        admin: { id: user._id, name: 'Noel' },
        type: 'inventory',
        action: 'updated',
        item: { id: inventory._id, name: 'Beras Putih' },
        changes: [
          { field: 'quantity', from: 100, to: 120 },
          { field: 'remaining', from: 40, to: 60 }
        ]
      }
    ])
  })

  it('continues from the first change in two simultaneous edits', async () => {
    const user = await Admin()
    const product = await CreateProduct()
    const receivedAt = new Date('2026-01-01')
    const inventory = await CreateInventory(product, { quantity: 100, receivedAt })
    const path = `/admin/products/${product._id}/inventories/${inventory._id}`

    await Promise.all(
      [200, 300].map((quantity) =>
        Request('PUT', path, { user, body: { quantity, receivedAt: '2026-01-01' } })
      )
    )

    const changes = (await Entries()).map((entry) => entry.changes[0]!)
    const first = changes.find(({ from }) => from === 100)!
    const second = changes.find(({ from }) => from !== 100)!
    expect(changes).toHaveLength(2)
    expect(second.from).toBe(first.to)
    expect((await Inventories.findById(inventory._id))!.quantity).toBe(second.to)
  })
})

describe('the activity log of an order', () => {
  it('shows the shipping details when the order is shipped', async () => {
    const user = await Admin()
    const { order } = await CreateReservedOrder(PAID)

    await Request('PATCH', `/admin/orders/${order._id}/shipped`, { user, body: Form(SHIPPING) })

    expect(await Entries()).toEqual([
      {
        admin: { id: user._id, name: 'Noel' },
        type: 'order',
        action: 'shipped',
        item: { id: order._id },
        changes: [
          { field: 'status', from: 'processing', to: 'shipped' },
          { field: 'deliveryMethod', to: 'courier' },
          { field: 'courier', to: 'JNE' },
          { field: 'trackingNumber', to: 'JNE-12345' },
          { field: 'shippedAt', to: new Date('2026-03-10') }
        ]
      }
    ])
  })

  it('shows the changed shipping details of an edit', async () => {
    const user = await Admin()
    const { order } = await CreateReservedOrder(SHIPPED)

    await Request('PATCH', `/admin/orders/${order._id}/edit-shipping`, {
      user,
      body: { ...SHIPPING, courier: 'SiCepat' }
    })

    expect(await Entries()).toMatchObject([
      { action: 'updated', changes: [{ field: 'courier', from: 'JNE', to: 'SiCepat' }] }
    ])
  })

  it('shows the removed courier when the order changes to self delivery', async () => {
    const user = await Admin()
    const { order } = await CreateReservedOrder(SHIPPED)

    await Request('PATCH', `/admin/orders/${order._id}/edit-shipping`, {
      user,
      body: { deliveryMethod: 'self-delivery', fee: 15_000, shippedAt: '2026-03-10' }
    })

    expect((await Entries()).map((entry) => entry.changes)).toEqual([
      [
        { field: 'deliveryMethod', from: 'courier', to: 'self-delivery' },
        { field: 'courier', from: 'JNE' },
        { field: 'trackingNumber', from: 'JNE-12345' }
      ]
    ])
  })

  it('has the value that another admin saved during the edit', async () => {
    const user = await Admin()
    const { order } = await CreateReservedOrder(SHIPPED)
    const update = Orders.findOneAndUpdate.bind(Orders) as (...values: unknown[]) => unknown
    vi.spyOn(Orders, 'findOneAndUpdate').mockImplementationOnce((async (...values: unknown[]) => {
      await Orders.updateOne({ _id: order._id }, { 'shipping.courier': 'TIKI' })
      return await update(...values)
    }) as never)

    await Request('PATCH', `/admin/orders/${order._id}/edit-shipping`, {
      user,
      body: { ...SHIPPING, courier: 'SiCepat' }
    })

    expect((await Entries()).map((entry) => entry.changes)).toEqual([
      [{ field: 'courier', from: 'TIKI', to: 'SiCepat' }]
    ])
  })

  it('shows the status and the date when the order is delivered', async () => {
    const user = await Admin()
    const { order } = await CreateReservedOrder(SHIPPED)

    await Request('PATCH', `/admin/orders/${order._id}/delivered`, {
      user,
      body: Form({ deliveredAt: '2026-03-12' })
    })

    expect(await Entries()).toMatchObject([
      {
        action: 'delivered',
        item: { id: order._id },
        changes: [
          { field: 'status', from: 'shipped', to: 'delivered' },
          { field: 'deliveredAt', to: new Date('2026-03-12') }
        ]
      }
    ])
  })
})

it('shows when a review is hidden and restored', async () => {
  const user = await Admin()
  const product = await CreateProduct({ name: 'Beras Putih' })
  const review = await CreateReview(await CreateUser(), product)
  const path = `/admin/products/${product._id}/reviews/${review._id}`

  await Request('PATCH', path, { user })
  await Request('PATCH', path, { user })

  const entry = {
    admin: { id: user._id, name: 'Noel' },
    type: 'review',
    item: { id: review._id, name: 'Beras Putih' }
  }
  expect(await Entries()).toEqual([
    { ...entry, action: 'hidden', changes: [{ field: 'deleted', from: false, to: true }] },
    { ...entry, action: 'restored', changes: [{ field: 'deleted', from: true, to: false }] }
  ])
})

describe('no entry', () => {
  it('is made for an edit without a change', async () => {
    const user = await Admin()
    const product = await CreateProduct({
      name: PRODUCT.name,
      price: 70_000,
      weightPerUnit: 10,
      description: 'Pulen'
    })
    const receivedAt = new Date('2026-01-01')
    const inventory = await CreateInventory(product, { quantity: 100, receivedAt })
    const { order } = await CreateReservedOrder(SHIPPED)

    const replies = [
      await Request('PUT', `/admin/products/${product._id}`, {
        user,
        body: ImagesForm(PRODUCT, [])
      }),
      await Request('PUT', `/admin/products/${product._id}/inventories/${inventory._id}`, {
        user,
        body: { quantity: 100, receivedAt: '2026-01-01' }
      }),
      await Request('PATCH', `/admin/orders/${order._id}/edit-shipping`, { user, body: SHIPPING })
    ]

    expect(replies.map(({ status }) => status)).toEqual([200, 200, 200])
    expect(await Entries()).toEqual([])
  })

  it('is made for a rejected change', async () => {
    const user = await Admin()
    const product = await CreateProduct({ name: 'Beras Merah' })
    const { order } = await CreateReservedOrder(PAID)

    const replies = [
      await Request('POST', '/admin/products', { user, body: ImagesForm(PRODUCT) }),
      await Request('PUT', `/admin/products/${product._id}`, {
        user,
        body: ImagesForm({ ...PRODUCT, sizes: '[]' }, [])
      }),
      await Request('PATCH', `/admin/orders/${order._id}/edit-shipping`, { user, body: SHIPPING })
    ]

    expect(replies.map(({ status }) => status)).toEqual([400, 400, 400])
    expect(await Products.countDocuments()).toBe(2)
    expect(await Entries()).toEqual([])
  })
})
