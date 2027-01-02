type Size = { weightPerUnit: number; price: number; stock: number }

type Product = {
  _id: string
  name: string
  slug: string
  sizes: [Size, ...Size[]]
  stockKg: number
  images: { imageURL: string }[]
  description?: string
}

export type { Product, Size }
