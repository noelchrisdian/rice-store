import { z } from 'zod'

const ObjectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format')

type ObjectId = z.infer<typeof ObjectIdSchema>

export { ObjectIdSchema }
export type { ObjectId }
