import { Button, buttonVariants, Spinner, toast } from '@heroui/react'
import { data, Link, replace, useFetcher } from 'react-router'
import { Pencil, Trash2 } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'

import type { Address } from '~/api/address/address.type'
import type { Route } from './+types/addresses.page'
import { AddressesQuery, DeleteAddress, SetDefaultAddress } from '~/api/address/address.api'
import { ApiError } from '~/shared/utils/api.utils'
import { Breadcrumb } from '~/shared/components/breadcrumb'
import { DeleteWindow } from '~/shared/components/delete_window'
import { queryClient } from '~/shared/utils/query.utils'

const meta: Route.MetaFunction = () => [{ title: 'Alamat pengiriman - Toko Beras AD' }]

const clientLoader = () => queryClient.query(AddressesQuery())

const clientAction = async ({ request }: Route.ClientActionArgs) => {
  const deleting = request.method === 'DELETE'
  const id = String((await request.formData()).get('id'))

  try {
    await (deleting ? DeleteAddress : SetDefaultAddress)(id)
  } catch (error) {
    const { status, message } = error instanceof ApiError ? error : { status: 500, message: '' }
    if (status === 401) {
      queryClient.clear()
      return replace(`/masuk?lanjut=${window.location.pathname}`)
    }
    if (message !== 'ADDRESS NOT FOUND') {
      toast.danger(
        deleting ? 'Alamat belum terhapus, coba lagi' : 'Alamat utama belum diganti, coba lagi'
      )
      return data({ done: false }, { status: 400 })
    }
    await queryClient.invalidateQueries({ queryKey: ['addresses'] })
    toast('Alamat ini sudah dihapus')
    return { done: true }
  }

  await queryClient.invalidateQueries({ queryKey: ['addresses'] })
  toast.success(deleting ? 'Alamat dihapus' : 'Alamat utama diganti')
  return { done: true }
}

const AddressesPage = ({ loaderData: addresses }: Route.ComponentProps) => {
  const fetcher = useFetcher<typeof clientAction>()
  const [chosen, setChosen] = useState<Address>()
  const [asking, setAsking] = useState(false)
  const content = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const tops = useRef<Record<string, number>>({})
  const pending = fetcher.state !== 'idle'

  useEffect(() => {
    if (pending || !fetcher.data) return
    setAsking(false)
    if (!fetcher.data.done) return
    const timer = setTimeout(() => content.current?.focus({ preventScroll: true }), 200)
    return () => clearTimeout(timer)
  }, [fetcher.data, pending])

  useLayoutEffect(() => {
    const cards = [...(list.current?.children ?? [])] as HTMLElement[]
    const previous = tops.current
    tops.current = Object.fromEntries(cards.map((card) => [card.id, card.offsetTop]))
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return

    cards.forEach((card) => {
      const distance = (previous[card.id] ?? card.offsetTop) - card.offsetTop
      if (!distance) return
      card.animate(
        { translate: [`0 ${distance}px`, '0 0'], zIndex: distance > 0 ? [1, 1] : [0, 0] },
        { duration: 200, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }
      )
    })
  }, [addresses])

  const HandleDelete = (address: Address) => {
    setChosen(address)
    setAsking(true)
  }

  const Send = (id: string, method: 'delete' | 'patch') => {
    if (!pending) fetcher.submit({ id }, { flushSync: true, method })
  }

  return (
    <div className="mx-auto min-h-[calc(100svh-3.5rem)] max-w-152 lg:min-h-0 lg:pt-28">
      <Breadcrumb page="Alamat pengiriman" parents={[{ label: 'Akun', to: '/akun' }]} />
      <div className="px-4 pt-4 outline-none sm:px-6 lg:pt-0" ref={content} tabIndex={-1}>
        <h1 className="mb-6 hidden text-[32px] leading-tight font-semibold lg:block">
          Alamat pengiriman
        </h1>
        {addresses.length > 0 ? (
          <>
            <ul className="relative grid gap-3" ref={list}>
              {addresses.map((address) => {
                const { _id, fullAddress, label, notes, phoneNumber, recipientName } = address

                return (
                  <li
                    className="rounded-2xl bg-surface p-4 shadow-surface lg:p-6"
                    id={_id}
                    key={_id}
                  >
                    <div className="flex items-start gap-2">
                      <h2 className="flex min-w-0 grow flex-wrap items-center gap-x-2.5 gap-y-1 text-lg leading-snug font-semibold wrap-anywhere">
                        {label}
                        {address.default && (
                          <span className="rounded-full bg-accent-soft px-2.5 font-sans text-sm leading-6 text-accent-hover">
                            Utama
                          </span>
                        )}
                      </h2>
                      <div className="-my-2.5 -mr-3 flex shrink-0 text-muted">
                        <Link
                          aria-label={`Ubah ${label}`}
                          className="grid size-11 place-items-center transition-[color,scale] duration-150 ease-out-quint hover:text-accent motion-safe:active:scale-90"
                          to={`/akun/alamat/${_id}`}
                        >
                          <Pencil aria-hidden className="size-5" />
                        </Link>
                        <button
                          aria-label={`Hapus ${label}`}
                          className="grid size-11 cursor-pointer place-items-center rounded-lg transition-[color,scale] duration-150 ease-out-quint hover:text-danger motion-safe:active:scale-90"
                          onClick={() => HandleDelete(address)}
                          type="button"
                        >
                          <Trash2 aria-hidden className="size-5" />
                        </button>
                      </div>
                    </div>
                    <p className="mt-2 wrap-anywhere">{recipientName}</p>
                    <p className="text-muted tabular-nums">
                      {phoneNumber.replace(/^\+62(\d{3})(\d{4})(\d+)$/, '+62 $1-$2-$3')}
                    </p>
                    <p className="mt-2 text-pretty wrap-anywhere">{fullAddress}</p>
                    {notes && (
                      <p className="mt-1 text-sm leading-[1.45] text-muted wrap-anywhere">
                        Catatan: {notes}
                      </p>
                    )}
                    {!address.default && (
                      <Button
                        aria-label={`Jadikan ${label} alamat utama`}
                        className="mt-1 -mb-3 -ml-3 px-3 text-accent"
                        isPending={pending && fetcher.formData?.get('id') === _id && !asking}
                        onPress={() => Send(_id, 'patch')}
                        variant="ghost"
                      >
                        {({ isPending }) => (
                          <>
                            <span className={isPending ? 'invisible' : undefined}>
                              Jadikan utama
                            </span>
                            {isPending && <Spinner className="absolute" color="current" size="sm" />}
                          </>
                        )}
                      </Button>
                    )}
                  </li>
                )
              })}
            </ul>
            {addresses.length < 10 ? (
              <Link
                className={buttonVariants({ className: 'mt-4 h-12 lg:mt-6', fullWidth: true })}
                prefetch="render"
                to="/akun/alamat/tambah"
              >
                Tambah alamat
              </Link>
            ) : (
              <>
                <Button
                  className="mt-4 h-12 disabled:bg-default disabled:text-muted disabled:opacity-100 lg:mt-6"
                  fullWidth
                  isDisabled
                >
                  Tambah alamat
                </Button>
                <p className="mt-2 text-center text-sm text-muted">
                  Maksimal 10 alamat, hapus salah satu untuk menambah yang baru
                </p>
              </>
            )}
          </>
        ) : (
          <div className="rounded-2xl bg-surface p-4 pt-6 shadow-surface lg:p-6 lg:pt-8">
            <p className="text-center text-balance">
              Belum ada alamat. Tambahkan alamat agar beras bisa kami antar.
            </p>
            <Link
              className={buttonVariants({ className: 'mt-5 h-12', fullWidth: true })}
              prefetch="render"
              to="/akun/alamat/tambah"
            >
              Tambah alamat
            </Link>
          </div>
        )}
      </div>

      {chosen && (
        <DeleteWindow
          address={chosen}
          nextDefault={chosen.default ? addresses[1]?.label : undefined}
          onClose={() => setAsking(false)}
          onConfirm={() => Send(chosen._id, 'delete')}
          open={asking}
          pending={pending}
        />
      )}
    </div>
  )
}

export { clientAction, clientLoader, meta, AddressesPage as default }
