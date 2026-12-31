import { z } from 'zod'

const FIELD_ERRORS: Record<string, Partial<Record<string, string[]>>> = {
  'CURRENT PASSWORD INCORRECT': { currentPassword: ['Kata sandi salah, coba lagi'] },
  'EMAIL EXISTED': { email: ['Email sudah terdaftar'] },
  'PHONE NUMBER EXISTED': { phoneNumber: ['Nomor handphone sudah terdaftar'] }
}

const name = z.string().trim().min(1, 'Isi nama Anda').max(255, 'Nama maksimal 255 karakter')

const email = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, 'Isi email Anda')
  .pipe(z.email('Email tidak valid, contoh: budi@email.com'))

const phoneNumber = z
  .string()
  .trim()
  .min(1, 'Isi nomor handphone Anda')
  .transform((input) => `+62${input.replace(/[\s-]/g, '').replace(/^(\+?62)?0?/, '')}`)
  .pipe(z.e164('Nomor handphone tidak valid, contoh: 8123456789'))

const password = z.string().min(1, 'Isi kata sandi Anda').min(5, 'Kata sandi minimal 5 karakter')

const SignInSchema = z.object({ phoneNumber, password })

const SignUpSchema = z
  .object({
    name,
    phoneNumber,
    email,
    password,
    confirmPassword: z.string().min(1, 'Ulangi kata sandi Anda')
  })
  .refine(({ password, confirmPassword }) => password === confirmPassword, {
    path: ['confirmPassword'],
    message: 'Kata sandi tidak sama',
    when: () => true
  })

const UpdatePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Isi kata sandi Anda'),
    password,
    confirmPassword: z.string().min(1, 'Ulangi kata sandi Anda')
  })
  .refine(({ currentPassword, password }) => currentPassword !== password, {
    path: ['password'],
    message: 'Kata sandi baru harus berbeda',
    when: () => true
  })
  .refine(({ password, confirmPassword }) => password === confirmPassword, {
    path: ['confirmPassword'],
    message: 'Kata sandi tidak sama',
    when: () => true
  })

const UpdateUserSchema = z.object({
  name,
  phoneNumber,
  email,
  currentPassword: z.string().min(1, 'Isi kata sandi Anda').optional(),
  image: z.instanceof(Blob).optional()
})

type SignInInput = z.infer<typeof SignInSchema>
type SignUpInput = z.infer<typeof SignUpSchema>
type UpdatePasswordInput = z.infer<typeof UpdatePasswordSchema>
type UpdateUserInput = z.infer<typeof UpdateUserSchema>

export type { SignInInput, SignUpInput, UpdatePasswordInput, UpdateUserInput }
export { FIELD_ERRORS, SignInSchema, SignUpSchema, UpdatePasswordSchema, UpdateUserSchema }
