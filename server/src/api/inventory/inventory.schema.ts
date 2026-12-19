import { z } from 'zod'

import { DateInputSchema, NumberInputSchema } from '../../shared/types/input_schema.type.ts'

const InventorySchema = z
  .object({
    quantity: NumberInputSchema.pipe(
      z.number().int('Quantity must be a whole number').positive('Quantity must be positive number')
    ),
    receivedAt: DateInputSchema
  })
  .strict()

export { InventorySchema }
