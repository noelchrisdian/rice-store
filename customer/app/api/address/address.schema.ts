import { z } from 'zod'

import { SignInSchema } from '~/api/auth/auth.schema'

const AddressSchema = z.object({
  label: z.string().trim().min(1, 'Isi label alamat').max(50, 'Label maksimal 50 karakter'),
  recipientName: z
    .string()
    .trim()
    .min(1, 'Isi nama penerima')
    .max(255, 'Nama maksimal 255 karakter'),
  phoneNumber: SignInSchema.shape.phoneNumber,
  fullAddress: z
    .string()
    .trim()
    .min(1, 'Isi alamat lengkap')
    .min(5, 'Alamat minimal 5 karakter')
    .max(255, 'Alamat maksimal 255 karakter'),
  notes: z.string().trim().max(255, 'Catatan maksimal 255 karakter').default(''),
  latitude: z.number('Pilih lokasi alamat ini di peta'),
  longitude: z.number()
})

type AddressInput = z.infer<typeof AddressSchema>

export type { AddressInput }
export { AddressSchema }
