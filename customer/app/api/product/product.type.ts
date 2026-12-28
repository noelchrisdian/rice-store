type Product = {
  _id: string
  name: string
  slug: string
  price: number
  weightPerUnit: number
  images: { imageURL: string }[]
  description?: string
  stock: number
}

export type { Product }
