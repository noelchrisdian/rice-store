import { describe, expect, it, vi } from 'vitest'

import { CreateInventory, CreateProduct, CreateUser } from '../support/data.ts'
import { ImagesForm, Request } from '../support/request.ts'
import { images } from '../support/cloudinary.ts'
import { ProductModel as Products } from '../../src/api/product/product.model.ts'

const NAME = 'Beras Merah'
const SIZES = [
  { weightPerUnit: 3, price: 54_000 },
  { weightPerUnit: 5, price: 85_000 },
  { weightPerUnit: 10, price: 160_000 }
]

describe('the sizes of a product', () => {
  it('are saved from the lightest to the heaviest', async () => {
    const user = await CreateUser({ role: 'admin' })
    const [small, medium, large] = SIZES

    const { status, body } = await Request('POST', '/admin/products', {
      user,
      body: ImagesForm({ name: NAME, sizes: JSON.stringify([large, small, medium]) })
    })

    expect(status).toBe(201)
    expect(body.data.sizes).toEqual(SIZES.map((size) => ({ ...size, stock: 0 })))
    expect((await Products.findOne().lean())!.sizes).toEqual(SIZES)
  })

  it('are replaced by the complete list of an edit', async () => {
    const user = await CreateUser({ role: 'admin' })
    const product = await CreateProduct({ sizes: SIZES })
    const sizes = [
      { weightPerUnit: 5, price: 90_000 },
      { weightPerUnit: 25, price: 400_000 }
    ]

    const { status } = await Request('PUT', `/admin/products/${product._id}`, {
      user,
      body: ImagesForm({ name: NAME, sizes: JSON.stringify(sizes) }, [])
    })

    expect(status).toBe(200)
    expect((await Products.findOne().lean())!.sizes).toEqual(sizes)
  })

  it('accept a weight of 1 kg and a price of Rp1, also as text', async () => {
    const user = await CreateUser({ role: 'admin' })

    const { status } = await Request('POST', '/admin/products', {
      user,
      body: ImagesForm({ name: NAME, sizes: '[{"weightPerUnit":"1","price":"1"}]' })
    })

    expect(status).toBe(201)
    expect((await Products.findOne().lean())!.sizes).toEqual([{ weightPerUnit: 1, price: 1 }])
  })

  it.each<[string, string | undefined]>([
    ['no list', undefined],
    ['empty text', ''],
    ['text that is not JSON', 'abc'],
    ['one size without a list', '{"weightPerUnit":5,"price":1}'],
    ['null', 'null'],
    ['an empty list', '[]'],
    ['no price', '[{"weightPerUnit":5}]'],
    ['no weight', '[{"price":1}]'],
    ['an unknown field', '[{"weightPerUnit":5,"price":1,"stock":9}]'],
    ['the same weight two times', JSON.stringify([SIZES[0], { ...SIZES[0], price: 1 }])],
    ['the same weight as text', '[{"weightPerUnit":5,"price":1},{"weightPerUnit":"5","price":2}]'],
    ...['price', 'weightPerUnit'].flatMap((field) =>
      ['', ' ', 'abc', 0, -1, 0.5, 10.5, null, true, [5]].map((value): [string, string] => [
        `${field} ${JSON.stringify(value)}`,
        JSON.stringify([{ weightPerUnit: 5, price: 50_000, [field]: value }])
      ])
    )
  ])('reject %s, in a new product and in an edit', async (_name, sizes) => {
    const user = await CreateUser({ role: 'admin' })
    const product = await CreateProduct()
    const fields = { name: NAME, ...(sizes !== undefined && { sizes }) }

    const replies = [
      await Request('POST', '/admin/products', { user, body: ImagesForm(fields) }),
      await Request('PUT', `/admin/products/${product._id}`, { user, body: ImagesForm(fields, []) })
    ]

    for (const { status, body } of replies) {
      expect(status).toBe(400)
      expect(body.message).toBe('INVALID DATA TYPE')
    }
    expect(await Products.find().lean()).toEqual([product.toObject({ virtuals: false })])
    expect(images.upload).not.toHaveBeenCalled()
  })

  it('have their own number of packages from one shared stock', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-03-10T05:00:00Z') })
    const product = await CreateProduct({ sizes: SIZES })
    await CreateInventory(product, { quantity: 20 })
    await CreateInventory(product, { quantity: 8 })
    await CreateInventory(product, { quantity: 100, expiredAt: new Date('2026-03-10T05:00:00Z') })

    for (const path of [`/products/${product.slug}`, '/products']) {
      const { body } = await Request('GET', path)
      const shown = Array.isArray(body.data) ? body.data[0] : body.data

      expect(shown.stockKg).toBe(28)
      expect(shown).not.toHaveProperty('stock')
      expect(shown.sizes).toEqual([
        { ...SIZES[0], stock: 9 },
        { ...SIZES[1], stock: 5 },
        { ...SIZES[2], stock: 2 }
      ])
    }
  })
})
