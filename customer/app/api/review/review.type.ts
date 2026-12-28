type Review = {
  _id: string
  rating: number
  comment?: string
  user: { name: string } | null
}

type ProductReview = Omit<Review, 'user'> & {
  images: { imageURL: string }[]
  createdAt: string
  user: { name: string; avatar?: { imageURL?: string } } | null
}

type ProductReviews = {
  reviews: ProductReview[]
  analytics: {
    average: string | number
    total: number
    star5: number
    star4: number
    star3: number
    star2: number
    star1: number
  }
}

export type { ProductReview, ProductReviews, Review }
