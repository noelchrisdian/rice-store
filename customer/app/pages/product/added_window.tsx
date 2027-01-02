import type { MouseEvent } from 'react'
import { Await, Link, useFetcher, useNavigate } from 'react-router'
import { buttonVariants, Drawer, Modal, useMediaQuery } from '@heroui/react'
import { Check } from 'lucide-react'
import { Suspense, useEffect, useRef, useState } from 'react'

import type { clientAction } from './product.page'
import type { Product, Size } from '~/api/product/product.type'
import { FormatPrice } from '~/shared/utils/price.utils'
import { QuantityField } from '~/shared/components/quantity_field'
import { useBackToClose } from '~/shared/utils/close_watcher.utils'

type AddedWindowProps = {
  onClose: () => void
  open: boolean
  others: Promise<Product[]>
  product: Product
  size: Size
  stock: number
  total: number
}

const AddedWindow = ({
  onClose,
  open,
  others,
  product,
  size,
  stock,
  total
}: AddedWindowProps) => {
  const desktop = useMediaQuery('(width >= 64rem)')
  const fetcher = useFetcher<typeof clientAction>()
  const navigate = useNavigate()
  const [quantity, setQuantity] = useState(total)
  const saved = useRef(total)
  const timer = useRef<number>(undefined)

  useEffect(() => {
    if (!fetcher.data) return
    if (fetcher.data.total) {
      saved.current = fetcher.data.total
      return
    }
    clearTimeout(timer.current)
    setQuantity(saved.current)
  }, [fetcher.data])

  const Save = (value: number, next?: string) => {
    clearTimeout(timer.current)
    fetcher.submit(
      {
        product: product._id,
        weightPerUnit: size.weightPerUnit,
        quantity: value,
        ...(next && { next })
      },
      { method: 'patch' }
    )
  }

  const HandleChange = (value: number) => {
    setQuantity(value)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => Save(value), 500)
  }

  const HandleClose = () => {
    if (quantity !== saved.current && fetcher.state === 'idle') Save(quantity)
    onClose()
  }

  const HandleLeave = (event: MouseEvent, path: string) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return
    event.preventDefault()
    if (quantity === saved.current) navigate(path)
    else Save(quantity, path)
  }

  useBackToClose(open, HandleClose)

  const title = (
    <>
      <span className="added-icon grid size-7 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground">
        <Check aria-hidden className="size-4.5" />
      </span>
      Sudah masuk keranjang
    </>
  )

  const item = (
    <div className="flex items-center gap-4">
      <img
        alt=""
        className="size-18 rounded-lg object-contain"
        height={72}
        src={product.images[0]?.imageURL}
        width={72}
      />
      <p className="min-w-0 font-heading text-lg leading-snug font-semibold wrap-anywhere">
        {product.name} {size.weightPerUnit}&nbsp;kg
      </p>
    </div>
  )

  const otherProducts = (
    <Suspense>
      <Await resolve={others}>
        {(items) =>
          items.length > 0 && (
            <section className="mt-6 border-t border-separator pt-6">
              <h3 className="mb-4 text-lg leading-snug font-semibold">Beras lainnya</h3>
              <ul className="grid auto-cols-fr grid-flow-col gap-3">
                {items.map(({ _id, images, name, sizes, slug }) => (
                  <li key={_id}>
                    <Link
                      className={`flex h-full flex-col rounded-xl! border border-separator p-2 pb-3 font-heading leading-snug font-semibold transition-[color,border-color,scale] duration-150 ease-out-quint hover:border-accent motion-safe:active:scale-98 hover:text-accent lg:text-base ${items.length > 2 ? 'text-sm' : ''}`}
                      onClick={(event) => HandleLeave(event, `/produk/${slug}`)}
                      to={`/produk/${slug}`}
                    >
                      <img
                        alt=""
                        className="mb-2 h-24 w-full rounded-lg object-contain lg:h-28"
                        height={112}
                        src={images[0]?.imageURL}
                        width={160}
                      />
                      <span className="wrap-anywhere">{name}</span>
                      <span className="mt-auto pt-1 text-foreground tabular-nums">
                        {sizes.length > 1 && <span className="font-sans font-normal">Mulai </span>}
                        {FormatPrice(sizes[0].price)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )
        }
      </Await>
    </Suspense>
  )

  const actions = (
    <>
      <Link
        className={buttonVariants({ className: 'h-12 w-full border-field-border px-2 text-accent', variant: 'outline' })}
        onClick={(event) => HandleLeave(event, '/#produk')}
        to="/#produk"
      >
        Lanjut belanja
      </Link>
      <Link
        className={buttonVariants({ className: 'h-12 w-full px-2' })}
        onClick={(event) => HandleLeave(event, '/keranjang')}
        to="/keranjang"
      >
        Cek keranjang
      </Link>
    </>
  )

  if (desktop) {
    return (
      <Modal.Backdrop isOpen={open} onOpenChange={HandleClose}>
        <Modal.Container className="window" placement="center">
          <Modal.Dialog className="max-w-140 rounded-3xl px-8 pt-6 pb-8">
            <Modal.CloseTrigger aria-label="Tutup" className="top-6 right-6 size-11 not-hover:bg-transparent" />
            <Modal.Header className="h-11 shrink-0 flex-row items-center">
              <Modal.Heading className="flex items-center gap-3">{title}</Modal.Heading>
            </Modal.Header>
            <Modal.Body className="mt-4 text-base text-foreground">
              {item}
              {otherProducts}
            </Modal.Body>
            <Modal.Footer className="mt-6 grid grid-cols-2 gap-3">{actions}</Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    )
  }

  return (
    <Drawer.Backdrop isOpen={open} onOpenChange={HandleClose}>
      <Drawer.Content>
        <Drawer.Dialog className="mx-auto max-h-[92svh]! rounded-t-3xl px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:max-w-120">
          <Drawer.Handle />
          <Drawer.CloseTrigger aria-label="Tutup" className="top-6 right-2 size-11 not-hover:bg-transparent" />
          <Drawer.Header className="h-11 shrink-0 flex-row items-center">
            <Drawer.Heading className="flex items-center gap-3">{title}</Drawer.Heading>
          </Drawer.Header>
          <Drawer.Body className="mt-3! text-base text-foreground">
            {item}
            <p className="mt-6 mb-2 font-semibold">Jumlah di keranjang</p>
            <div className="flex items-center gap-4">
              <QuantityField
                max={Math.max(stock, total)}
                onChange={HandleChange}
                value={quantity}
              />
              <p className="text-muted">Stok {stock}</p>
            </div>
            <div className="mt-4 flex items-center justify-between gap-2">
              <p>Subtotal</p>
              <p className="font-heading text-[19px] font-semibold tabular-nums">
                {FormatPrice(size.price * quantity)}
              </p>
            </div>
            {otherProducts}
          </Drawer.Body>
          <Drawer.Footer className="mt-6 grid grid-cols-2 gap-3">{actions}</Drawer.Footer>
        </Drawer.Dialog>
      </Drawer.Content>
    </Drawer.Backdrop>
  )
}

export { AddedWindow }
