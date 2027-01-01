import { useEffect, useEffectEvent, useState } from 'react'

import { FormatDeadline } from '~/shared/utils/delivery.utils'

type PaymentDeadlineProps = {
  expiryTime: string
  onEnd: () => void
}

const PaymentDeadline = ({ expiryTime, onEnd }: PaymentDeadlineProps) => {
  const [now, setNow] = useState(Date.now)
  const seconds = Math.max(0, Math.ceil((Date.parse(expiryTime) - now) / 1000))
  const ended = seconds === 0
  const End = useEffectEvent(onEnd)

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (ended) End()
  }, [ended])

  return (
    <>
      <p
        aria-hidden
        className="font-heading text-[32px] leading-tight font-semibold text-warning tabular-nums"
      >
        {[seconds / 3600, (seconds / 60) % 60, seconds % 60]
          .map((part) => String(Math.floor(part)).padStart(2, '0'))
          .join(':')}
      </p>
      <p className="mt-1">Bayar sebelum {FormatDeadline(expiryTime)}</p>
    </>
  )
}

export { PaymentDeadline }
