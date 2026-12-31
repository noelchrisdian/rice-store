import type { ButtonProps } from '@heroui/react'
import { Button, Spinner } from '@heroui/react'

const SubmitButton = ({ className, isPending, label, ...props }: ButtonProps & { label: string }) => (
  <Button
    className={`h-12 ${className ?? ''}`}
    fullWidth
    isPending={isPending}
    type="submit"
    {...props}
  >
    <span className={isPending ? 'invisible' : undefined}>{label}</span>
    {isPending && <Spinner className="absolute" color="current" size="sm" />}
  </Button>
)

export { SubmitButton }
