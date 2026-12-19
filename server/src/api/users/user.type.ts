import type { HydratedDocument, InferSchemaType } from 'mongoose'
import { z } from 'zod'

import type { UserSchemaModel } from './user.model.ts'
import { SignInSchema, UpdateUserSchema, UserSchema } from './user.schema.ts'

type User = InferSchemaType<typeof UserSchemaModel>
type UserDocument = HydratedDocument<User>

type SignInRequest = z.infer<typeof SignInSchema>
type SignUpRequest = z.infer<typeof UserSchema>
type UpdateUserRequest = z.infer<typeof UpdateUserSchema>

type SignInResponse = {
  token: string
  user: UserDocument
}

export type {
  SignInRequest,
  SignInResponse,
  SignUpRequest,
  UpdateUserRequest,
  User,
  UserDocument
}
