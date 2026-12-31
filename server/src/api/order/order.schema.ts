import { z } from 'zod'

import { ObjectIdSchema } from '../../shared/types/id_schema.type.ts'

const OrderSchema = z
  .object({
    address: ObjectIdSchema,
    paymentMethod: z.enum(['qris', 'gopay', 'shopeepay', 'bca', 'bri', 'bni', 'mandiri', 'cod']),
    total: z.number()
  })
  .strict()

export { OrderSchema }
