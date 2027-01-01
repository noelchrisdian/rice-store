import midtransClient from 'midtrans-client'
import { createHash } from 'node:crypto'
import { vi } from 'vitest'

type Json = Record<string, any>

const midtrans = {
  create: vi.fn<(parameter: Json) => Promise<Json>>(),
  status: vi.fn<(id: string) => Promise<Json>>(),
  cancel: vi.fn<(id: string) => Promise<Json>>(),
  cancelSnap: vi.fn<(token: string) => Promise<{ status: number; body: unknown }>>()
}

const { MidtransError } = midtransClient as unknown as {
  MidtransError: new (message: string, code: number) => Error
}

const MidtransFailure = (code: number, message: string) => new MidtransError(message, code)

const network = globalThis.fetch

const ResetMidtrans = () => {
  let count = 0
  midtrans.create.mockReset().mockImplementation(async () => {
    count++
    return { token: `snap-token-${count}`, redirect_url: `http://snap.test/${count}` }
  })
  midtrans.status.mockReset().mockRejectedValue(MidtransFailure(404, 'Transaction does not exist'))
  midtrans.cancel
    .mockReset()
    .mockResolvedValue({ status_code: '200', transaction_status: 'cancel' })
  midtrans.cancelSnap.mockReset().mockResolvedValue({ status: 200, body: {} })

  const { httpClient } = new midtransClient.CoreApi({
    isProduction: false,
    serverKey: 'test',
    clientKey: 'test'
  }) as unknown as { httpClient: object }
  vi.spyOn(
    Object.getPrototypeOf(httpClient) as {
      request: (method: string, key: string, url: string, parameter: Json) => Promise<Json>
    },
    'request'
  ).mockImplementation(async (_method, _key, url, parameter) => {
    if (url === 'https://app.sandbox.midtrans.com/snap/v1/transactions') {
      return midtrans.create(parameter)
    }
    const [, id, action] =
      /^https:\/\/api\.sandbox\.midtrans\.com\/v2\/([^/]+)\/(status|cancel)$/.exec(url) ?? []
    if (id && action === 'status') return midtrans.status(id)
    if (id && action === 'cancel') return midtrans.cancel(id)
    throw new Error(`Tests must not call ${url}`)
  })

  vi.stubGlobal('fetch', async (input: string | URL, init?: RequestInit) => {
    const url = new URL(input)
    if (url.hostname === '127.0.0.1') return network(url, init)

    const [, token] =
      /^https:\/\/app\.sandbox\.midtrans\.com\/snap\/v1\/transactions\/([^/]+)\/cancel$/.exec(
        url.href
      ) ?? []
    if (!token) throw new Error(`Tests must not call ${url.href}`)

    const { status, body } = await midtrans.cancelSnap(token)
    return Response.json(body, { status })
  })
}

const WebhookBody = (
  orderID: string,
  transactionID: string,
  grossAmount: number,
  key = process.env.MIDTRANS_SIGNATURE_KEY
) => {
  const status_code = '200'
  const gross_amount = `${grossAmount}.00`
  return {
    order_id: orderID,
    transaction_id: transactionID,
    status_code,
    gross_amount,
    signature_key: createHash('sha512')
      .update(`${orderID}${status_code}${gross_amount}${key}`)
      .digest('hex')
  }
}

export { midtrans, MidtransFailure, ResetMidtrans, WebhookBody }
