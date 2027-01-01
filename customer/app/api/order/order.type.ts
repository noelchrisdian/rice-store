type PaymentMethod =
  | 'qris'
  | 'gopay'
  | 'shopeepay'
  | 'bca'
  | 'bri'
  | 'bni'
  | 'mandiri'
  | 'cod'

type CheckoutChoice = { address?: string; paymentMethod?: PaymentMethod }

type OrderInput = { address: string; paymentMethod: PaymentMethod; total: number }

type CreatedOrder = { orderID: string; snap?: { token: string; redirect_url: string } }

type Order = {
  _id: string
  createdAt: string
  totalPrice: number
  products: {
    _id: string
    product: { images: { imageURL: string }[]; name: string } | null
    quantity: number
    name?: string
  }[]
  payment: {
    method: PaymentMethod
    status: 'pending' | 'settlement' | 'capture' | 'deny' | 'cancel' | 'expire' | 'failure'
    expiryTime?: string
    paidAt?: string
    url?: string
  }
  shipping: {
    status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
    fee: number
    address: { fullAddress: string }
  }
}

export type { CheckoutChoice, CreatedOrder, Order, OrderInput, PaymentMethod }
