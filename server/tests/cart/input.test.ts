import { describe, expect, it } from 'vitest'

import { CreateCart, CreateInventory, CreateProduct, CreateUser } from '../support/data.ts'
import { Request } from '../support/request.ts'
import { SavedLines } from './lines.ts'

const PATH = '/customers/cart'

const CreateFilledCart = async () => {
  const user = await CreateUser()
  const product = await CreateProduct()
  await CreateInventory(product)
  await CreateCart(user, [{ product, weightPerUnit: 5, quantity: 2 }])
  return { user, product }
}

const ExpectRejected = async (
  method: string,
  MakeBody: (product: string) => unknown
): Promise<void> => {
  const { user, product } = await CreateFilledCart()

  const { status, body } = await Request(method, PATH, {
    user,
    body: MakeBody(String(product._id))
  })

  expect(status).toBe(400)
  expect(body).toEqual({
    data: null,
    code: 400,
    message: 'INVALID DATA TYPE',
    errors: [expect.any(String)]
  })
  expect(await SavedLines(user)).toEqual([
    { product: String(product._id), weightPerUnit: 5, quantity: 2 }
  ])
}

describe.each(['POST', 'PATCH'])('%s /customers/cart input', (method) => {
  it.each([
    ['a decimal', 1.5],
    ['a decimal as text', '1.5'],
    ['negative', -1],
    ['empty text', ''],
    ['only spaces', '  '],
    ['null', null],
    ['false', false],
    ['true', true],
    ['text', 'abc'],
    ['a list', [2]],
    ['missing', undefined]
  ])('rejects a quantity that is %s', async (_name, quantity) => {
    await ExpectRejected(method, (product) => ({
      products: [{ product, weightPerUnit: 5, quantity }]
    }))
  })

  it.each([
    ['malformed', 'abc'],
    ['a query operator', { $ne: null }],
    ['missing', undefined]
  ])('rejects a product ID that is %s', async (_name, product) => {
    await ExpectRejected(method, () => ({ products: [{ product, weightPerUnit: 5, quantity: 1 }] }))
  })

  it.each([
    ['a decimal', 2.5],
    ['0', 0],
    ['negative', -5],
    ['text', 'abc'],
    ['null', null],
    ['missing', undefined]
  ])('rejects a package weight that is %s', async (_name, weightPerUnit) => {
    await ExpectRejected(method, (product) => ({
      products: [{ product, weightPerUnit, quantity: 1 }]
    }))
  })

  it.each([
    ['no body', undefined],
    ['no product list', {}],
    ['an empty product list', { products: [] }],
    ['a product list that is not a list', { products: 'abc' }]
  ])('rejects %s', async (_name, body) => {
    await ExpectRejected(method, () => body)
  })

  it('rejects unknown fields next to the product list', async () => {
    await ExpectRejected(method, (product) => ({
      products: [{ product, weightPerUnit: 5, quantity: 1 }],
      total: 1
    }))
  })

  it('rejects unknown fields in a product line', async () => {
    await ExpectRejected(method, (product) => ({
      products: [{ product, weightPerUnit: 5, quantity: 1, price: 1 }]
    }))
  })
})

describe('quantity values that depend on the endpoint', () => {
  it.each([0, '0'])('rejects quantity %j in POST', async (quantity) => {
    await ExpectRejected('POST', (product) => ({
      products: [{ product, weightPerUnit: 5, quantity }]
    }))
  })

  it.each([
    ['POST', 5],
    ['PATCH', 3]
  ])('accepts a whole number as text in %s', async (method, saved) => {
    const { user, product } = await CreateFilledCart()

    const { status } = await Request(method, PATH, {
      user,
      body: { products: [{ product: product._id, weightPerUnit: 5, quantity: '3' }] }
    })

    expect(status).toBe(200)
    expect(await SavedLines(user)).toEqual([
      { product: String(product._id), weightPerUnit: 5, quantity: saved }
    ])
  })
})
