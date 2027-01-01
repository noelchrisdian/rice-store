import type { ReactNode } from 'react'
import { Banknote, ChevronDown, Landmark, QrCode, Wallet } from 'lucide-react'
import { Radio, RadioGroup } from '@heroui/react'
import { useState } from 'react'

import type { PaymentMethod } from '~/api/order/order.type'

type PaymentSectionProps = {
  method: PaymentMethod | undefined
  onChoose: (method: PaymentMethod) => void
  pending: boolean
}

type MethodRowProps = {
  icon?: ReactNode
  label: string
  note?: string
  value: PaymentMethod
}

const BANKS: Partial<Record<PaymentMethod, string>> = {
  bca: 'BCA',
  bri: 'BRI',
  bni: 'BNI',
  mandiri: 'Mandiri'
}

const MethodRow = ({ icon, label, note, value }: MethodRowProps) => (
  <Radio
    className="mt-0 block border-t border-separator transition-colors duration-150 hover:bg-surface-secondary active:bg-accent-soft active:duration-0 data-selected:bg-accent-soft"
    value={value}
  >
    <Radio.Content className="flex min-h-14 w-full gap-3.5 px-4 py-2.5 text-base font-normal lg:px-6">
      <span className="w-5.5 shrink-0 text-muted [&_svg]:size-5.5">{icon}</span>
      <span className="min-w-0 grow">
        {label}
        {note && <span className="block text-sm leading-[1.45] text-muted">{note}</span>}
      </span>
      <Radio.Control>
        <Radio.Indicator />
      </Radio.Control>
    </Radio.Content>
  </Radio>
)

const PaymentSection = ({ method, onChoose, pending }: PaymentSectionProps) => {
  const bank = method && BANKS[method]
  const [open, setOpen] = useState(Boolean(bank))

  return (
    <section className="overflow-clip rounded-2xl bg-surface shadow-surface">
      <h2 className="p-4 text-lg leading-snug font-semibold lg:px-6 lg:pt-6" id="payment-method">
        Metode pembayaran
      </h2>
      <RadioGroup
        aria-labelledby="payment-method"
        isDisabled={pending}
        onChange={(value) => onChoose(value as PaymentMethod)}
        value={method ?? null}
      >
        <MethodRow
          icon={<QrCode aria-hidden />}
          label="QRIS"
          note="Semua aplikasi bank dan e-wallet"
          value="qris"
        />
        <MethodRow icon={<Wallet aria-hidden />} label="GoPay" value="gopay" />
        <MethodRow icon={<Wallet aria-hidden />} label="ShopeePay" value="shopeepay" />
        <button
          aria-expanded={open}
          className={`flex min-h-14 w-full cursor-pointer items-center gap-3.5 border-t border-separator px-4 py-2.5 text-left -outline-offset-2 outline-focus transition-colors duration-150 focus-visible:outline-2 active:bg-accent-soft active:duration-0 disabled:cursor-default disabled:opacity-50 lg:px-6 ${bank && !open ? 'bg-accent-soft' : 'hover:bg-surface-secondary'}`}
          disabled={pending}
          onClick={() => setOpen(!open)}
          type="button"
        >
          <Landmark aria-hidden className="size-5.5 shrink-0 text-muted" />
          <span className="min-w-0 grow">
            Transfer bank
            <span className="block text-sm leading-[1.45] text-muted">
              {bank && !open ? `${bank} dipilih` : 'BCA, BRI, BNI, atau Mandiri'}
            </span>
          </span>
          <ChevronDown
            aria-hidden
            className={`mr-px size-5 shrink-0 text-muted transition-[rotate] duration-200 ease-out-quint motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
          />
        </button>
        {open && (
          <div className="fade-in">
            {Object.entries(BANKS).map(([value, label]) => (
              <MethodRow key={value} label={label} value={value as PaymentMethod} />
            ))}
          </div>
        )}
        <MethodRow
          icon={<Banknote aria-hidden />}
          label="Bayar di tempat (COD)"
          note="Tunai saat beras tiba"
          value="cod"
        />
      </RadioGroup>
    </section>
  )
}

export { PaymentSection }
