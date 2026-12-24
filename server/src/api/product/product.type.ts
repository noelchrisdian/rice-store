import type { HydratedDocument, InferSchemaType } from 'mongoose'
import { z } from 'zod'

import type { ProductSchemaModel } from './product.model.ts'
import { ProductSchema, UpdateProductSchema } from './product.schema.ts'

type Product = InferSchemaType<typeof ProductSchemaModel>
type ProductDocument = HydratedDocument<Product>
type ProductRequest = z.infer<typeof ProductSchema>
type UpdateProductRequest = z.infer<typeof UpdateProductSchema>

export type { Product, ProductDocument, ProductRequest, UpdateProductRequest }
