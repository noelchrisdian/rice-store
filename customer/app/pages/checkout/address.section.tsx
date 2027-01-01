import { Button, buttonVariants } from '@heroui/react'
import { Clock, Truck } from 'lucide-react'
import { Link } from 'react-router'
import { useState } from 'react'

import type { Address } from '~/api/address/address.type'
import { AddressWindow } from './address_window'
import { EstimateDelivery, FormatDistance } from '~/shared/utils/delivery.utils'

type AddressSectionProps = {
  address: Address | undefined
  addresses: Address[]
  cod: boolean
  onChoose: (id: string) => void
  pending: boolean
}

const AddressSection = ({
  address,
  addresses,
  cod,
  onChoose,
  pending
}: AddressSectionProps) => {
  const [choosing, setChoosing] = useState(false)
  const { arrival, processed, today } = EstimateDelivery(new Date())

  return (
    <section className="rounded-2xl bg-surface p-4 shadow-surface lg:p-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg leading-snug font-semibold">Alamat pengiriman</h2>
        {address && (
          <Button
            aria-label="Ganti alamat pengiriman"
            className="-my-2.5 -mr-3 px-3 text-accent"
            isDisabled={pending}
            onPress={() => setChoosing(true)}
            variant="ghost"
          >
            Ganti
          </Button>
        )}
      </div>
      {address ? (
        <>
          <h3 className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-semibold wrap-anywhere">
            {address.label}
            {address.default && (
              <span className="rounded-full bg-accent-soft px-2.5 font-sans text-sm leading-6 text-accent-hover">
                Utama
              </span>
            )}
          </h3>
          <p className="mt-0.5 wrap-anywhere">{address.recipientName}</p>
          <p className="text-muted tabular-nums">
            {address.phoneNumber.replace(/^\+62(\d{3})(\d{4})(\d+)$/, '+62 $1-$2-$3')}
          </p>
          <p className="mt-2 text-pretty wrap-anywhere">{address.fullAddress}</p>
          {address.notes && (
            <p className="mt-1 text-sm leading-[1.45] text-muted wrap-anywhere">
              Catatan: {address.notes}
            </p>
          )}
          <div className="mt-4 grid gap-3 border-t border-separator pt-4">
            {address.distance > 10 ? (
              <p className="font-semibold text-pretty text-danger">
                Alamat ini {FormatDistance(address.distance)} dari toko, kami mengantar sampai 10 km
              </p>
            ) : (
              <>
                {!today && (
                  <div className="flex gap-3">
                    <Clock aria-hidden className="mt-0.5 size-5.5 shrink-0 text-muted" />
                    <p className="text-pretty">Toko sedang tutup, pesanan diproses {processed}</p>
                  </div>
                )}
                <div className="flex gap-3">
                  <Truck aria-hidden className="mt-0.5 size-5.5 shrink-0 text-muted" />
                  <div>
                    <p>Diantar langsung oleh toko</p>
                    <p>Perkiraan tiba {arrival}</p>
                    {today && (
                      <p className="text-muted">
                        Jika {cod ? 'dipesan' : 'dibayar'} hari ini sebelum 16.00
                      </p>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </>
      ) : (
        <>
          <p className="mt-4">Belum ada alamat. Tambahkan alamat agar beras bisa kami antar.</p>
          <Link
            className={buttonVariants({
              className: 'mt-4 h-12 border-field-border text-accent',
              fullWidth: true,
              variant: 'outline'
            })}
            prefetch="render"
            state={{ checkout: true }}
            to="/akun/alamat/tambah"
          >
            Tambah alamat
          </Link>
        </>
      )}
      <AddressWindow
        addresses={addresses}
        chosen={address?._id}
        onChoose={(id) => {
          onChoose(id)
          setChoosing(false)
        }}
        onClose={() => setChoosing(false)}
        open={choosing && addresses.length > 0}
      />
    </section>
  )
}

export { AddressSection }
