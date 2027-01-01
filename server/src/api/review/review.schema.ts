import { z } from 'zod'

import { NumberInputSchema } from '../../shared/types/input_schema.type.ts'

const ReviewSchema = z
  .object({
    rating: NumberInputSchema.pipe(z.number().int('Rating must be an integer').min(1).max(5)),
    comment: z
      .string()
      .trim()
      .overwrite((comment) => comment.replaceAll('\r\n', '\n'))
      .min(5, 'Comment must be at least 5 characters long')
      .max(1000, 'Comment must be at most 1000 characters long')
  })
  .strict()

export { ReviewSchema }
