import { queryOptions } from '@tanstack/react-query'

import type { Review } from './review.type'
import { Request } from '~/shared/utils/api.utils'

const ReviewsQuery = () =>
  queryOptions({
    queryKey: ['reviews'],
    queryFn: async () => (await Request<{ data: Review[] }>('/reviews')).data
  })

export { ReviewsQuery }
