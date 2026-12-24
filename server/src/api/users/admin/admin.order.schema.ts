import { z } from 'zod'

import { DateInputSchema, NumberInputSchema } from '../../../shared/types/input_schema.type.ts'

const OrderShippedSchema = z
  .object({
    deliveryMethod: z.enum(['self-delivery', 'courier']),
    courier: z.string().trim().min(1, "Courier couldn't be empty").optional(),
    fee: NumberInputSchema.pipe(z.number().min(0, "Shipping fee couldn't be negative number")),
    trackingNumber: z
      .string()
      .trim()
      .min(5, 'Tracking number must be at least 5 characters long')
      .optional(),
    shippedAt: DateInputSchema
  })
  .strict()
  .refine(
    ({ deliveryMethod, courier, trackingNumber }) =>
      deliveryMethod === 'courier' ? courier && trackingNumber : !courier && !trackingNumber,
    'Courier and tracking number are required for a courier, and not allowed for self delivery'
  )

const OrderDeliveredSchema = z
  .object({
    deliveredAt: DateInputSchema
  })
  .strict()

export { OrderDeliveredSchema, OrderShippedSchema }
