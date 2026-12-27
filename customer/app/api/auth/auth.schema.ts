import { z } from 'zod'

const SignInSchema = z.object({
  phoneNumber: z
    .string()
    .trim()
    .min(1, 'Isi nomor handphone Anda')
    .transform((input) => `+62${input.replace(/[\s-]/g, '').replace(/^(\+?62)?0?/, '')}`)
    .pipe(z.e164('Nomor handphone tidak valid. Contoh: 8123456789')),
  password: z.string().min(1, 'Isi kata sandi Anda').min(5, 'Kata sandi minimal 5 karakter')
})

type SignInInput = z.infer<typeof SignInSchema>

export type { SignInInput }

export { SignInSchema }
