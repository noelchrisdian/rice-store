import type { InferSchemaType, Types } from 'mongoose'

import type { ActivitySchemaModel } from './activity.model.ts'
import type { Page } from '../../shared/types/pagination.type.ts'

type Activity = InferSchemaType<typeof ActivitySchemaModel>

type Change = {
  field: string
  from?: unknown
  to?: unknown
}

type ActivityEntry = Pick<Activity, 'type' | 'action'> & {
  item: { id: Types.ObjectId; name?: string }
  changes: Change[]
}

type ActivityPaginationResponse = {
  activities: (Omit<Activity, 'changes'> & { changes: Change[] })[]
  meta: Page
}

export type { Activity, ActivityEntry, ActivityPaginationResponse, Change }
