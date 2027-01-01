import { Button, buttonVariants, Drawer, Modal, Spinner, useMediaQuery } from '@heroui/react'
import { Link, useFetcher } from 'react-router'
import { Pencil, Trash2 } from 'lucide-react'
import { useEffect, useEffectEvent, useRef, useState } from 'react'

import type { Address } from '~/api/address/address.type'
import type { clientAction } from '../addresses/addresses.page'
import { DeleteWindow } from '~/shared/components/delete_window'
import { FormatDistance } from '~/shared/utils/delivery.utils'
import { FormatPrice } from '~/shared/utils/price.utils'
import { useBackToClose } from '~/shared/utils/close_watcher.utils'

type AddressWindowProps = {
  addresses: Address[]
  chosen: string | undefined
  onChoose: (id: string) => void
  onClose: () => void
  open: boolean
}

const AddressWindow = ({ addresses, chosen, onChoose, onClose, open }: AddressWindowProps) => {
  const desktop = useMediaQuery('(width >= 64rem)')
  const fetcher = useFetcher<typeof clientAction>()
  const [deleting, setDeleting] = useState<Address>()
  const [asking, setAsking] = useState(false)
  const list = useRef<HTMLUListElement>(null)
  const promoted = useRef<string>(undefined)
  const pending = fetcher.state !== 'idle'

  const Finish = useEffectEvent((done: boolean) => {
    const id = promoted.current
    promoted.current = undefined
    setAsking(false)
    if (done && id) onChoose(id)
    if (!done || id) return
    const timer = setTimeout(() => list.current?.focus({ preventScroll: true }), 200)
    return () => clearTimeout(timer)
  })

  useEffect(() => {
    if (!pending && fetcher.data) return Finish(fetcher.data.done)
  }, [fetcher.data, pending])

  useBackToClose(open, onClose)

  const Send = (id: string, method: 'delete' | 'patch') => {
    if (pending) return
    promoted.current = method === 'patch' ? id : undefined
    fetcher.submit({ id }, { action: '/akun/alamat', flushSync: true, method })
  }

  const items = (
    <ul className="outline-none" ref={list} tabIndex={-1}>
      {addresses.map((address) => {
        const { _id, distance, fee, fullAddress, label, recipientName } = address
        const outside = distance > 10

        return (
          <li
            className={`relative border-t border-separator px-4 py-4 pl-12.5 transition-colors duration-150 ${outside ? 'text-muted' : _id === chosen ? 'bg-accent-soft' : 'hover:has-[[aria-pressed]:hover]:bg-surface-secondary has-[[aria-pressed]:active]:bg-accent-soft! has-[[aria-pressed]:active]:duration-0'}`}
            key={_id}
          >
            {!outside && (
              <span
                aria-hidden
                className={`absolute top-4.25 left-4 size-5.5 rounded-full bg-surface ${_id === chosen ? 'border-7 border-accent' : 'border-2 border-field-border'}`}
              />
            )}
            <div className="flex items-start gap-2">
              <h3 className="flex min-w-0 grow flex-wrap items-center gap-x-2.5 gap-y-1 font-semibold wrap-anywhere">
                {outside ? (
                  label
                ) : (
                  <button
                    aria-pressed={_id === chosen}
                    className="cursor-pointer text-left outline-none after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-focus"
                    onClick={() => onChoose(_id)}
                    type="button"
                  >
                    {label}
                  </button>
                )}
                {address.default && (
                  <span
                    className={`rounded-full px-2.5 font-sans text-sm leading-6 text-accent-hover ${_id === chosen && !outside ? 'bg-surface' : 'bg-accent-soft'}`}
                  >
                    Utama
                  </span>
                )}
              </h3>
              <div className="relative z-1 -my-2.5 -mr-3 flex shrink-0 text-muted">
                <Link
                  aria-label={`Ubah ${label}`}
                  className="grid size-11 place-items-center transition-[color,scale] duration-150 ease-out-quint hover:text-accent motion-safe:active:scale-90"
                  state={{ checkout: true }}
                  to={`/akun/alamat/${_id}`}
                >
                  <Pencil aria-hidden className="size-5" />
                </Link>
                <button
                  aria-label={`Hapus ${label}`}
                  className="grid size-11 cursor-pointer place-items-center rounded-lg transition-[color,scale] duration-150 ease-out-quint hover:text-danger motion-safe:active:scale-90"
                  onClick={() => {
                    setDeleting(address)
                    setAsking(true)
                  }}
                  type="button"
                >
                  <Trash2 aria-hidden className="size-5" />
                </button>
              </div>
            </div>
            <p className="mt-1.5 wrap-anywhere">{recipientName}</p>
            <p className="text-pretty wrap-anywhere">{fullAddress}</p>
            <p
              className={`mt-1 text-sm leading-[1.45] tabular-nums ${outside ? 'text-danger' : 'text-muted'}`}
            >
              {outside
                ? `Di luar area antar, ${FormatDistance(distance)} dari toko`
                : `Ongkos kirim ${FormatPrice(fee)}`}
            </p>
            {!address.default && !outside && (
              <Button
                aria-label={`Jadikan ${label} alamat utama`}
                className="z-1 mt-1 -mb-3 -ml-3 px-3 text-accent"
                isPending={pending && fetcher.formData?.get('id') === _id && !asking}
                onPress={() => Send(_id, 'patch')}
                variant="ghost"
              >
                {({ isPending }) => (
                  <>
                    <span className={isPending ? 'invisible' : undefined}>Jadikan utama</span>
                    {isPending && <Spinner className="absolute" color="current" size="sm" />}
                  </>
                )}
              </Button>
            )}
          </li>
        )
      })}
    </ul>
  )

  const add =
    addresses.length < 10 ? (
      <Link
        className={buttonVariants({
          className: 'h-12 border-field-border text-accent',
          fullWidth: true,
          variant: 'outline'
        })}
        prefetch="render"
        state={{ checkout: true }}
        to="/akun/alamat/tambah"
      >
        Tambah alamat
      </Link>
    ) : (
      <div className="w-full">
        <Button
          className="h-12 disabled:bg-default disabled:text-muted disabled:opacity-100"
          fullWidth
          isDisabled
        >
          Tambah alamat
        </Button>
        <p className="mt-2 text-center text-sm text-muted">
          Maksimal 10 alamat, hapus salah satu untuk menambah yang baru
        </p>
      </div>
    )

  return (
    <>
      {desktop ? (
        <Modal.Backdrop isOpen={open} onOpenChange={onClose}>
          <Modal.Container className="window" placement="center">
            <Modal.Dialog className="max-w-120 overflow-clip rounded-3xl p-0">
              <Modal.CloseTrigger
                aria-label="Tutup"
                className="top-3.5 right-2 size-11 not-hover:bg-transparent"
              />
              <Modal.Header className="h-18 shrink-0 flex-row items-center px-4">
                <Modal.Heading className="text-lg leading-snug font-semibold">
                  Pilih alamat
                </Modal.Heading>
              </Modal.Header>
              <Modal.Body className="m-0 p-0 text-base text-foreground">{items}</Modal.Body>
              <Modal.Footer className="m-0 border-t border-separator p-4">{add}</Modal.Footer>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      ) : (
        <Drawer.Backdrop isOpen={open} onOpenChange={onClose}>
          <Drawer.Content>
            <Drawer.Dialog className="mx-auto max-h-[92svh]! overflow-clip rounded-t-3xl p-0 pt-3 sm:max-w-120">
              <Drawer.Handle />
              <Drawer.CloseTrigger
                aria-label="Tutup"
                className="top-7.5 right-2 size-11 not-hover:bg-transparent"
              />
              <Drawer.Header className="h-14 shrink-0 flex-row items-center px-4">
                <Drawer.Heading className="text-lg leading-snug font-semibold">
                  Pilih alamat
                </Drawer.Heading>
              </Drawer.Header>
              <Drawer.Body className="m-0! p-0 text-base text-foreground">{items}</Drawer.Body>
              <Drawer.Footer className="m-0 border-t border-separator p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
                {add}
              </Drawer.Footer>
            </Drawer.Dialog>
          </Drawer.Content>
        </Drawer.Backdrop>
      )}

      {deleting && (
        <DeleteWindow
          address={deleting}
          nextDefault={deleting.default ? addresses[1]?.label : undefined}
          onClose={() => setAsking(false)}
          onConfirm={() => Send(deleting._id, 'delete')}
          open={asking}
          pending={pending}
        />
      )}
    </>
  )
}

export { AddressWindow }
