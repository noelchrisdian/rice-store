import { z } from 'zod'

const ReviewSchema = z.object({
  rating: z.coerce.number().min(1, 'Pilih jumlah bintang'),
  comment: z
    .string()
    .trim()
    .overwrite((comment) => comment.replaceAll('\r\n', '\n'))
    .min(5, 'Tulis ulasan minimal 5 karakter')
    .max(1000, 'Ulasan maksimal 1000 karakter'),
  images: z.array(z.instanceof(Blob))
})

type ReviewInput = z.infer<typeof ReviewSchema>

export type { ReviewInput }
export { ReviewSchema }
