import { z } from 'zod'

import { NumberInputSchema } from '../../shared/types/input_schema.type.ts'

const AddressSchema = z
  .object({
    label: z
      .string()
      .trim()
      .min(1, 'Label is required')
      .max(50, 'Label must be at most 50 characters long'),
    recipientName: z
      .string()
      .trim()
      .min(1, 'Recipient name is required')
      .max(255, 'Recipient name must be at most 255 characters long'),
    phoneNumber: z.e164('Phone number must be in international format'),
    fullAddress: z
      .string()
      .trim()
      .min(5, 'Full address must be at least 5 characters long')
      .max(255, 'Full address must be at most 255 characters long'),
    notes: z.string().trim().max(255, 'Notes must be at most 255 characters long').optional(),
    latitude: NumberInputSchema.pipe(
      z
        .number()
        .min(-90, 'Latitude must be at least -90')
        .max(90, 'Latitude must be at most 90')
    ),
    longitude: NumberInputSchema.pipe(
      z
        .number()
        .min(-180, 'Longitude must be at least -180')
        .max(180, 'Longitude must be at most 180')
    )
  })
  .strict()

export { AddressSchema }
