import { z } from 'zod'

import { CreateProductSlug } from './product.utils.ts'
import { NumberInputSchema } from '../../shared/types/input_schema.type.ts'

const ProductSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(5, 'Product name must be at least 5 characters long')
      .refine(CreateProductSlug, 'Product name must contain a letter or a number'),
    price: NumberInputSchema.pipe(
      z.number().int('Price must be a whole number').positive('Price must be positive number')
    ),
    description: z.string().optional(),
    unit: z.string().default('package').optional(),
    weightPerUnit: NumberInputSchema.pipe(
      z.number().int().positive('Product package weight must be a positive number')
    )
  })
  .strict()

export { ProductSchema }
