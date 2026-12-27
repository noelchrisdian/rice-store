type Review = {
  _id: string
  rating: number
  comment?: string
  user: { name: string } | null
}

export type { Review }
