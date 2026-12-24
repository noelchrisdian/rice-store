import { Types } from 'mongoose'
import { describe, expect, it } from 'vitest'

import { ActivityModel as Activities } from '../../src/api/activity/activity.model.ts'
import { CreateUser } from '../support/data.ts'
import { Request } from '../support/request.ts'

const CreateEntries = async (...entries: { type: string; id?: Types.ObjectId }[]) =>
  await Activities.insertMany(
    entries.map(({ type, id = new Types.ObjectId() }, index) => ({
      admin: { id: new Types.ObjectId(), name: 'Noel' },
      type,
      action: 'updated',
      item: { id, name: `Item ${index}` },
      changes: [{ field: 'price', from: index, to: index + 1 }],
      createdAt: new Date(2026, 0, index + 1)
    }))
  )

const Names = (body: { data: { activities: { item: { name: string } }[] } }) =>
  body.data.activities.map(({ item }) => item.name)

describe('GET /admin/activities', () => {
  it('gives the newest entries first, in pages', async () => {
    const user = await CreateUser({ role: 'admin' })
    const entries = await CreateEntries({ type: 'product' }, { type: 'order' }, { type: 'review' })

    const first = await Request('GET', '/admin/activities?limit=2', { user })
    const second = await Request('GET', '/admin/activities?limit=2&page=2', { user })

    expect(first.status).toBe(200)
    expect(Names(first.body)).toEqual(['Item 2', 'Item 1'])
    expect(first.body.data.meta).toEqual({ total: 3, page: 1, limit: 2, totalPages: 2 })
    expect(second.body.data.activities).toEqual([
      {
        _id: String(entries[0]!._id),
        admin: { id: String(entries[0]!.admin!.id), name: 'Noel' },
        type: 'product',
        action: 'updated',
        item: { id: String(entries[0]!.item!.id), name: 'Item 0' },
        changes: [{ field: 'price', from: 0, to: 1 }],
        createdAt: new Date(2026, 0, 1).toISOString()
      }
    ])
  })

  it('filters by type and by item', async () => {
    const user = await CreateUser({ role: 'admin' })
    const id = new Types.ObjectId()
    await CreateEntries(
      { type: 'product', id },
      { type: 'inventory' },
      { type: 'product' },
      { type: 'product', id }
    )
    const Get = async (query: string) =>
      Names((await Request('GET', `/admin/activities?${query}`, { user })).body)

    expect(await Get('type=product')).toEqual(['Item 3', 'Item 2', 'Item 0'])
    expect(await Get(`item=${id}`)).toEqual(['Item 3', 'Item 0'])
    expect(await Get(`item=${id}&type=inventory`)).toEqual([])
  })

  it.each(['type=user', 'type=', 'type=order&type=review', 'item=123', 'limit=101', 'page=0'])(
    'rejects %s',
    async (query) => {
      const user = await CreateUser({ role: 'admin' })

      const { status, body } = await Request('GET', `/admin/activities?${query}`, { user })

      expect(status).toBe(400)
      expect(body.message).toBe('INVALID DATA TYPE')
    }
  )

  it('is only for admins', async () => {
    const user = await CreateUser()

    expect((await Request('GET', '/admin/activities', { user })).status).toBe(403)
    expect((await Request('GET', '/admin/activities')).status).toBe(401)
  })
})
