import midtransClient from 'midtrans-client'

type MidtransCore = midtransClient.CoreApi & {
  transaction: {
    notification: (data: Record<string, unknown>) => Promise<Record<string, any>>
    status: (orderId: string) => Promise<Record<string, any>>
    cancel: (orderId: string) => Promise<Record<string, any>>
  }
}

export type { MidtransCore }
