import { z } from 'zod'

import { DateInputSchema, NumberInputSchema } from '../../../shared/types/input_schema.type.ts'

const OrderShippedSchema = z
  .object({
    courier: z.string(),
    fee: NumberInputSchema.pipe(
      z.number().min(0, `Shipping fee couldn't be negative number`)
    ),
    trackingNumber: z.string().min(5, 'Tracking number must be at least 5 characters long'),
    shippedAt: DateInputSchema
  })
  .strict()

const OrderDeliveredSchema = z
  .object({
    deliveredAt: DateInputSchema
  })
  .strict()

export { OrderDeliveredSchema, OrderShippedSchema }
