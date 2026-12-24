import { z } from 'zod'

import { ObjectIdSchema } from '../../shared/types/id_schema.type.ts'
import { PaginationSchema } from '../../shared/types/pagination.type.ts'

const ActivitySchema = PaginationSchema.extend({
  type: z.enum(['product', 'inventory', 'order', 'review']).optional(),
  item: ObjectIdSchema.optional()
})

export { ActivitySchema }
