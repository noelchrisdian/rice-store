import type { HydratedDocument, InferSchemaType } from 'mongoose'
import { z } from 'zod'

import type { ProductSchemaModel } from './product.model.ts'
import { ProductSchema } from './product.schema.ts'

type Product = InferSchemaType<typeof ProductSchemaModel>
type ProductDocument = HydratedDocument<Product>
type ProductRequest = z.infer<typeof ProductSchema>

export type { Product, ProductDocument, ProductRequest }
