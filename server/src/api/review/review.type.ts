import type { HydratedDocument, InferSchemaType } from 'mongoose'
import { z } from 'zod'

import type { ReviewSchemaModel } from './review.model.ts'
import { ReviewSchema } from './review.schema.ts'

type Review = InferSchemaType<typeof ReviewSchemaModel>
type ReviewDocument = HydratedDocument<Review>
type ReviewRequest = z.infer<typeof ReviewSchema>

export type { Review, ReviewDocument, ReviewRequest }
