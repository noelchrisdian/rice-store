import midtransClient from 'midtrans-client'

type MidtransHttpClient = {
  httpClient: { http_client: { defaults: { timeout?: number } } }
}

type MidtransCore = midtransClient.CoreApi & MidtransHttpClient & {
  transaction: {
    notification: (data: Record<string, unknown>) => Promise<Record<string, any>>
    status: (orderId: string) => Promise<Record<string, any>>
    cancel: (orderId: string) => Promise<Record<string, any>>
  }
}

type MidtransSnap = midtransClient.Snap & MidtransHttpClient

export type { MidtransCore, MidtransSnap }
