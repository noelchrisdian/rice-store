import { buttonVariants, Spinner } from '@heroui/react'
import { useEffect, useState } from 'react'

type PayButtonProps = {
  className?: string
  description?: string
  url: string
}

const PayButton = ({ className, description, url }: PayButtonProps) => {
  const [paying, setPaying] = useState(false)

  useEffect(() => {
    const Reset = () => setPaying(false)
    window.addEventListener('pageshow', Reset)
    return () => window.removeEventListener('pageshow', Reset)
  }, [])

  return (
    <a
      aria-busy={paying}
      className={buttonVariants({ className, fullWidth: true })}
      href={url}
      onClick={({ ctrlKey, metaKey }) => setPaying(!ctrlKey && !metaKey)}
    >
      <span className={paying ? 'opacity-0' : undefined}>
        Bayar sekarang
        {description && <span className="sr-only"> {description}</span>}
      </span>
      {paying && <Spinner className="absolute" color="current" size="sm" />}
    </a>
  )
}

export { PayButton }
