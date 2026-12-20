import { z } from 'zod'

const phoneNumberSchema = z.e164()
const passwordSchema = z.string().min(5, 'Password must be at least 5 characters long')

const UserSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(5, 'Name must be at least 5 characters long')
      .max(255, 'Name must be at most 255 characters long'),
    phoneNumber: phoneNumberSchema,
    email: z.email().toLowerCase(),
    password: passwordSchema,
    confirmPassword: passwordSchema,
    address: z
      .string()
      .trim()
      .min(5, 'Address must be at least 5 characters long')
      .max(255, 'Address must be at most 255 characters long')
  })
  .strict()

const UpdateUserSchema = UserSchema.extend({
  password: passwordSchema.optional(),
  confirmPassword: passwordSchema.optional()
})

const SignInSchema = z
  .object({
    phoneNumber: phoneNumberSchema,
    password: passwordSchema
  })
  .strict()

export { SignInSchema, UpdateUserSchema, UserSchema }
