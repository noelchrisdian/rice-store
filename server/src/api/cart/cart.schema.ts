import { z } from 'zod'

import { NumberInputSchema } from '../../shared/types/input_schema.type.ts'
import { ObjectIdSchema } from '../../shared/types/id_schema.type.ts'

const Quantity = NumberInputSchema.pipe(z.number().int('Quantity must be a whole number'))

const Weight = NumberInputSchema.pipe(z.number().int().positive('Weight must be positive number'))

const Products = (quantity: z.ZodType<number>) =>
  z
    .array(z.object({ product: ObjectIdSchema, weightPerUnit: Weight, quantity }).strict())
    .min(1, 'At least one product is required')

const CartSchema = z
  .object({
    products: Products(Quantity.pipe(z.number().nonnegative('Quantity must not be negative')))
  })
  .strict()

const AddItemSchema = z
  .object({ products: Products(Quantity.pipe(z.number().min(1, 'Quantity must be at least 1'))) })
  .strict()

export { AddItemSchema, CartSchema }
