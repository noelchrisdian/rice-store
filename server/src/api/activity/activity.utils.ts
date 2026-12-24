import type { ClientSession } from 'mongoose'
import { isDeepStrictEqual } from 'node:util'

import type { ActivityEntry, Change } from './activity.type.ts'
import type { UserAuthentication } from '../../shared/types/user.type.ts'
import { ActivityModel as Activities } from './activity.model.ts'
import { ErrorResponse } from '../../shared/error/error_response.ts'
import { UserModel as Users } from '../users/user.model.ts'

const CompareValues = (before: object, after: object, fields: string[]): Change[] =>
  fields
    .map((field) => ({
      field,
      from: (before as Record<string, unknown>)[field],
      to: (after as Record<string, unknown>)[field]
    }))
    .filter(({ from, to }) => !isDeepStrictEqual(from, to))

const LogActivity = async (
  entry: ActivityEntry,
  user: UserAuthentication,
  session: ClientSession
): Promise<void> => {
  if (entry.changes.length === 0) return

  const admin = await Users.findById(user.id).select('name').session(session).lean()
  if (!admin) throw new ErrorResponse(404, 'USER NOT FOUND')

  await Activities.create([{ ...entry, admin: { id: admin._id, name: admin.name } }], { session })
}

export { CompareValues, LogActivity }
