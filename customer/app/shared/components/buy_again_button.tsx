import { useFetcher } from 'react-router'

import type { Order } from '~/api/order/order.type'
import { SubmitButton } from './submit_button'

type BuyAgainButtonProps = {
  className?: string
  description?: string
  products: Order['products']
}

const BuyAgainButton = ({ className = '', description, products }: BuyAgainButtonProps) => {
  const fetcher = useFetcher()
  const pending = fetcher.state !== 'idle'

  const HandlePress = () => {
    if (pending) return
    fetcher.submit(
      products.map(({ name, product, quantity, weightPerUnit }) => ({
        name,
        quantity,
        weightPerUnit,
        ...(product && { product: product._id })
      })),
      { encType: 'application/json', flushSync: true, method: 'post' }
    )
  }

  return (
    <SubmitButton
      aria-label={description && `Beli lagi ${description}`}
      className={`border-field-border text-accent ${className}`}
      isPending={pending}
      label="Beli lagi"
      onPress={HandlePress}
      type="button"
      variant="outline"
    />
  )
}

export { BuyAgainButton }
