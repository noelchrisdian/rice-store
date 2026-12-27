type Product = {
  _id: string
  name: string
  slug: string
  price: number
  weightPerUnit: number
  images: { imageURL: string }[]
  stock: number
}

export type { Product }
