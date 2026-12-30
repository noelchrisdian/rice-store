import type { useFetcher } from 'react-router'
import { Button, buttonVariants, Spinner } from '@heroui/react'
import { Link } from 'react-router'
import { useEffect, useState } from 'react'

import type { clientAction } from './product.page'
import type { Product } from '~/api/product/product.type'
import { FormatPrice } from '~/shared/utils/price.utils'
import { QuantityField } from '~/shared/components/quantity_field'

type OrderProps = {
  fetcher: ReturnType<typeof useFetcher<typeof clientAction>>
  inCart: number
  product: Product
}

const OrderAction = ({ fetcher, inCart, product, quantity }: OrderProps & { quantity: number }) => {
  if (product.stock === 0) {
    return (
      <p className="grid h-13 place-items-center rounded-xl bg-default font-heading font-semibold text-muted lg:h-12">
        Stok habis
      </p>
    )
  }

  const className = 'h-13 w-full shadow-[0_4px_16px_rgb(20_40_20/0.16)] lg:h-12 lg:shadow-none'
  if (inCart >= product.stock) {
    return (
      <Link className={buttonVariants({ className })} to="/keranjang">
        Cek keranjang
      </Link>
    )
  }

  return (
    <fetcher.Form method="post">
      <input name="product" type="hidden" value={product._id} />
      <input name="quantity" type="hidden" value={quantity} />
      <Button className={className} isPending={fetcher.state !== 'idle'} type="submit">
        {({ isPending }) => (
          <>
            <span className={isPending ? 'invisible' : undefined}>Tambah ke keranjang</span>
            {isPending && <Spinner className="absolute" color="current" size="sm" />}
          </>
        )}
      </Button>
    </fetcher.Form>
  )
}

const OrderCard = ({ fetcher, inCart, product }: OrderProps) => {
  const [chosen, setChosen] = useState(1)
  const { price, stock } = product
  const left = stock - inCart
  const quantity = Math.min(chosen, left)

  useEffect(() => {
    if (fetcher.data?.total) setChosen(1)
  }, [fetcher.data])

  return (
    <section className="hidden w-66 shrink-0 rounded-2xl bg-surface p-6 shadow-surface lg:block xl:w-80">
      <h2 className="mb-4 text-lg leading-snug font-semibold">Atur pesanan</h2>
      {left > 0 && (
        <>
          <div className="flex items-center gap-4">
            <QuantityField max={left} onChange={setChosen} value={quantity} />
            <p className="text-muted">Stok {stock}</p>
          </div>
          {inCart > 0 && <p className="fade-in mt-2">{inCart} sudah di keranjang</p>}
          <div className="mt-4 mb-6 flex items-center justify-between gap-2">
            <p>Subtotal</p>
            <p className="font-heading text-[19px] font-semibold tabular-nums">
              {FormatPrice(price * quantity)}
            </p>
          </div>
        </>
      )}
      {stock > 0 && left <= 0 && (
        <p className="fade-in mb-6">Stok {stock}, semuanya sudah di keranjang</p>
      )}
      <OrderAction fetcher={fetcher} inCart={inCart} product={product} quantity={quantity} />
    </section>
  )
}

const OrderBar = (props: OrderProps) => (
  <div className="sticky bottom-[calc(1rem+env(safe-area-inset-bottom))] z-10 mx-4 mt-8 sm:mx-auto sm:max-w-120 lg:hidden">
    <OrderAction {...props} quantity={1} />
  </div>
)

export { OrderBar, OrderCard }
