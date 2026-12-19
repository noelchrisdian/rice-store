import { z } from 'zod'

const NumberInputSchema = z
  .union([z.number(), z.string().trim().min(1)], 'Value must be a number')
  .pipe(z.coerce.number())

const DateInputSchema = z
  .union([z.date(), z.string().trim().min(1)], 'Value must be a date')
  .pipe(z.coerce.date())

export { DateInputSchema, NumberInputSchema }
