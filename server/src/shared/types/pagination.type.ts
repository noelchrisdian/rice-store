import { z } from 'zod'

const PaginationSchema = z.object({
  limit: z.coerce
    .number()
    .int()
    .min(1, 'Limit must be at least 1')
    .max(100, 'Limit must be at most 100')
    .default(10),
  page: z.coerce.number().int().min(1, 'Page must be at least 1').default(1)
})

type Page = {
  total: number
  page: number
  limit: number
  totalPages: number
}

export { PaginationSchema }
export type { Page }
