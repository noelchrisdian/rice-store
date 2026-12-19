import { z } from 'zod'

import { NumberInputSchema } from '../../shared/types/input_schema.type.ts'

const ReviewSchema = z
  .object({
    rating: NumberInputSchema.pipe(z.number().int('Rating must be an integer').min(1).max(5)),
    comment: z.string()
  })
  .strict()

export { ReviewSchema }
