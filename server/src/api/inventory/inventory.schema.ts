import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc.js'
import { z } from 'zod'

import { DateInputSchema, NumberInputSchema } from '../../shared/types/input_schema.type.ts'

dayjs.extend(utc)

const InventorySchema = z
  .object({
    quantity: NumberInputSchema.pipe(
      z.number().int('Quantity must be a whole number').positive('Quantity must be positive number')
    ),
    receivedAt: DateInputSchema.refine((date) => {
      const endOfToday = dayjs.utc().add(7, 'hour').endOf('day').subtract(7, 'hour')
      return !endOfToday.isBefore(date)
    }, 'Received date must not be after today')
  })
  .strict()

export { InventorySchema }
