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
    product: { _id: string; images: { imageURL: string }[]; slug?: string } | null
    quantity: number
    name: string
    price: number
    weightPerUnit: number
    reviewed: boolean
  }[]
  payment: {
    method?: PaymentMethod | 'midtrans'
    status: 'pending' | 'settlement' | 'capture' | 'deny' | 'cancel' | 'expire' | 'failure'
    expiryTime?: string
    paidAt?: string
    url?: string
  }
  shipping: {
    status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
    fee?: number
    address: { recipientName: string; phoneNumber: string; fullAddress: string; notes?: string }
    deliveryMethod?: 'self-delivery' | 'courier'
    courier?: string
    trackingNumber?: string
    shippedAt?: string
    deliveredAt?: string
    proofImage?: { imageURL: string }
  }
}

type OrdersPage = {
  orders: Order[]
  meta: { total: number; page: number; limit: number; totalPages: number }
}

export type { CheckoutChoice, CreatedOrder, Order, OrderInput, OrdersPage, PaymentMethod }
