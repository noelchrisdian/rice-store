import { z } from 'zod'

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
    name: z.string().trim().min(1, 'Isi nama Anda').max(255, 'Nama maksimal 255 karakter'),
    phoneNumber,
    email: z
      .string()
      .trim()
      .min(1, 'Isi email Anda')
      .pipe(z.email('Email tidak valid, contoh: budi@email.com')),
    password,
    confirmPassword: z.string().min(1, 'Ulangi kata sandi Anda')
  })
  .refine(({ password, confirmPassword }) => password === confirmPassword, {
    path: ['confirmPassword'],
    message: 'Kata sandi tidak sama',
    when: () => true
  })

type SignInInput = z.infer<typeof SignInSchema>
type SignUpInput = z.infer<typeof SignUpSchema>

export type { SignInInput, SignUpInput }
export { SignInSchema, SignUpSchema }
