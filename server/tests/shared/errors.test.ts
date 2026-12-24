import { describe, expect, it, vi } from 'vitest'

import { CreateUser } from '../support/data.ts'
import { ReviewModel as Reviews } from '../../src/api/review/review.model.ts'
import { Request } from '../support/request.ts'

describe('error replies', () => {
  it('replies with 400 to malformed JSON', async () => {
    const { status, body } = await Request('POST', '/sign-in', { body: '{' })

    expect(status).toBe(400)
    expect(body).toEqual({ data: null, code: 400, message: 'BAD REQUEST' })
  })

  it('replies with 413 to a JSON body above 100 KB', async () => {
    const { status, body } = await Request('POST', '/sign-in', {
      body: { text: 'a'.repeat(101 * 1024) }
    })

    expect(status).toBe(413)
    expect(body).toEqual({ data: null, code: 413, message: 'REQUEST ENTITY TOO LARGE' })
  })

  it('hides the details of an unexpected error', async () => {
    vi.spyOn(Reviews, 'find').mockImplementationOnce(() => {
      throw new Error('secret database detail')
    })

    const { status, body } = await Request('GET', '/reviews')

    expect(status).toBe(500)
    expect(body).toEqual({
      data: null,
      code: 500,
      message: 'INTERNAL SERVER ERROR',
      errorID: expect.stringMatching(/^[0-9a-f]{8}$/)
    })
  })

  it('replies with 404 to an unknown route', async () => {
    const { status } = await Request('GET', '/unknown')

    expect(status).toBe(404)
  })
})

describe('IDs in a path', () => {
  it.each(['123', 'z'.repeat(24), 'a'.repeat(25), '%20'])('rejects the ID "%s"', async (id) => {
    const user = await CreateUser({ role: 'admin' })

    const { status, body } = await Request('GET', `/admin/products/${id}`, { user })

    expect(status).toBe(400)
    expect(body).toEqual({
      data: null,
      code: 400,
      message: 'INVALID DATA TYPE',
      errors: ['Invalid ID format']
    })
  })
})

describe('page and limit', () => {
  it('uses page 1 and limit 10 when they are missing', async () => {
    const user = await CreateUser({ role: 'admin' })

    const { body } = await Request('GET', '/admin/users', { user })

    expect(body.data.meta).toEqual({ total: 0, page: 1, limit: 10, totalPages: 0 })
  })

  it.each(['limit=1', 'limit=100', 'page=1', 'page=1000'])('accepts %s', async (query) => {
    const user = await CreateUser({ role: 'admin' })

    expect((await Request('GET', `/admin/users?${query}`, { user })).status).toBe(200)
  })

  it.each([
    'limit=0',
    'limit=101',
    'limit=-1',
    'limit=1.5',
    'limit=abc',
    'limit=',
    'page=0',
    'page=-1',
    'page=1.5',
    'page=abc',
    'page=',
    'page=1&page=2',
    'page=Infinity'
  ])('rejects %s', async (query) => {
    const user = await CreateUser({ role: 'admin' })

    const { status, body } = await Request('GET', `/admin/users?${query}`, { user })

    expect(status).toBe(400)
    expect(body.message).toBe('INVALID DATA TYPE')
  })
})
