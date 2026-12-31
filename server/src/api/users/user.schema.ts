import { z } from 'zod'

const phoneNumberSchema = z.e164()
const passwordSchema = z.string().min(5, 'Password must be at least 5 characters long')

const UserSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Name is required')
      .max(255, 'Name must be at most 255 characters long'),
    phoneNumber: phoneNumberSchema,
    email: z.email().toLowerCase(),
    password: passwordSchema,
    confirmPassword: passwordSchema
  })
  .strict()

const UpdatePasswordSchema = z
  .object({
    currentPassword: z.string(),
    password: passwordSchema,
    confirmPassword: passwordSchema
  })
  .strict()

const UpdateUserSchema = UserSchema.omit({ password: true, confirmPassword: true }).extend({
  currentPassword: z.string().optional()
})

const SignInSchema = z
  .object({
    phoneNumber: phoneNumberSchema,
    password: passwordSchema
  })
  .strict()

export { SignInSchema, UpdatePasswordSchema, UpdateUserSchema, UserSchema }
