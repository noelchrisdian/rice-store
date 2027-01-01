import { data } from 'react-router'

import type { Order } from '~/api/order/order.type'
import { ApiError } from './api.utils'
import { EstimateDelivery } from './delivery.utils'
import { OrderQuery } from '~/api/order/order.api'
import { queryClient } from './query.utils'

type OrderStatus = 'Belum dibayar' | 'Diproses' | 'Dikirim' | 'Selesai' | 'Dibatalkan'

const METHODS = {
  qris: 'QRIS',
  gopay: 'GoPay',
  shopeepay: 'ShopeePay',
  bca: 'Transfer bank BCA',
  bri: 'Transfer bank BRI',
  bni: 'Transfer bank BNI',
  mandiri: 'Transfer bank Mandiri',
  cod: 'Bayar di tempat (COD)',
  midtrans: 'Pembayaran online'
}

const DescribeOrder = (order: Order, now = Date.now()) => {
  const { createdAt, payment, shipping, totalPrice } = order
  const { method = 'midtrans' } = payment
  const cod = method === 'cod'
  const old = method === 'midtrans'
  const unpaid = payment.status === 'pending' && !cod
  const expired =
    payment.status === 'expire' ||
    (unpaid && Date.parse(payment.expiryTime ?? createdAt) <= now)
  const status: OrderStatus =
    expired || ['deny', 'cancel', 'failure'].includes(payment.status)
      ? 'Dibatalkan'
      : unpaid
        ? 'Belum dibayar'
        : shipping.status === 'delivered'
          ? 'Selesai'
          : shipping.status === 'shipped'
            ? 'Dikirim'
            : 'Diproses'
  const confirmedAt = cod ? createdAt : payment.paidAt
  const delivery =
    confirmedAt && ['Diproses', 'Dikirim'].includes(status)
      ? EstimateDelivery(confirmedAt)
      : undefined

  return {
    arrival: delivery?.over ? undefined : delivery?.arrival,
    cod,
    confirmedAt,
    expired,
    method: METHODS[method],
    old,
    status,
    total: totalPrice + (old ? 0 : (shipping.fee ?? 0))
  }
}

const LoadOrder = (id: string) =>
  queryClient.query(OrderQuery(id)).catch((error) => {
    throw error instanceof ApiError && [400, 403, 404].includes(error.status)
      ? data(null, { status: 404 })
      : error
  })

export { DescribeOrder, LoadOrder }
