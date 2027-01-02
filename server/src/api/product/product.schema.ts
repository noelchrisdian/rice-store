import { z } from 'zod'

import { CreateProductSlug } from './product.utils.ts'
import { NumberInputSchema } from '../../shared/types/input_schema.type.ts'

const JsonText = (message: string) =>
  z.string().transform((text, context): unknown => {
    try {
      return JSON.parse(text)
    } catch {
      context.addIssue(message)
      return z.NEVER
    }
  })

const ProductSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(5, 'Product name must be at least 5 characters long')
      .refine(CreateProductSlug, 'Product name must contain a letter or a number'),
    sizes: JsonText('Sizes must be a JSON list').pipe(
      z
        .array(
          z
            .object({
              weightPerUnit: NumberInputSchema.pipe(
                z.number().int().positive('Product package weight must be a positive number')
              ),
              price: NumberInputSchema.pipe(
                z
                  .number()
                  .int('Price must be a whole number')
                  .positive('Price must be positive number')
              )
            })
            .strict()
        )
        .min(1, 'At least one size is required')
        .refine(
          (sizes) => new Set(sizes.map((size) => size.weightPerUnit)).size === sizes.length,
          'Each size must have a different weight'
        )
        .transform((sizes) => sizes.sort((a, b) => a.weightPerUnit - b.weightPerUnit))
    ),
    description: z.string().optional(),
    unit: z.string().default('package').optional()
  })
  .strict()

const UpdateProductSchema = ProductSchema.extend({
  imageOrder: JsonText('Image order must be a JSON list').pipe(z.array(z.string())).optional()
})

export { ProductSchema, UpdateProductSchema }
