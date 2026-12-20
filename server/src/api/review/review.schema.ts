import { z } from 'zod'

import { NumberInputSchema } from '../../shared/types/input_schema.type.ts'

const ReviewSchema = z
  .object({
    rating: NumberInputSchema.pipe(z.number().int('Rating must be an integer').min(1).max(5)),
    comment: z.string().trim().min(5, 'Comment must be at least 5 characters long')
  })
  .strict()

export { ReviewSchema }
