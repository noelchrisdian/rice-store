import type { SubmitEvent } from 'react'
import { Button, Modal, useMediaQuery } from '@heroui/react'
import { useEffect, useRef } from 'react'

import { PasswordField } from '~/shared/components/password_field'
import { SubmitButton } from '~/shared/components/submit_button'
import { useBackToClose } from '~/shared/utils/close_watcher.utils'

type ConfirmWindowProps = {
  email: string | undefined
  errors: string[] | undefined
  onClose: () => void
  onConfirm: (currentPassword: string) => void
  open: boolean
  pending: boolean
  phoneNumber: string | undefined
  username: string
}

const ConfirmWindow = ({
  email,
  errors,
  onClose,
  onConfirm,
  open,
  pending,
  phoneNumber,
  username
}: ConfirmWindowProps) => {
  const desktop = useMediaQuery('(width >= 64rem)')
  const form = useRef<HTMLFormElement>(null)

  useBackToClose(open, onClose)

  useEffect(() => {
    if (errors) form.current?.querySelector<HTMLInputElement>('[aria-invalid]')?.focus()
  }, [errors])

  const HandleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    onConfirm(String(new FormData(event.currentTarget).get('currentPassword')))
  }

  return (
    <Modal.Backdrop isOpen={open} onOpenChange={onClose}>
      <Modal.Container className="window" placement="center">
        <Modal.Dialog className="max-w-110 rounded-3xl p-5 lg:p-6">
          <Modal.Header>
            <Modal.Heading className="text-lg leading-snug font-semibold">Sudah benar?</Modal.Heading>
          </Modal.Header>
          <Modal.Body className="mt-4 text-base text-foreground">
            <dl className="grid gap-4">
              {phoneNumber && (
                <div>
                  <dt className="text-sm text-muted">Nomor handphone baru</dt>
                  <dd className="font-heading text-[22px] leading-snug font-semibold tabular-nums">
                    {phoneNumber.replace(/^\+62(\d{3})(\d{4})(\d+)$/, '+62 $1-$2-$3')}
                  </dd>
                  <dd className="mt-1">Mulai sekarang, Anda masuk dengan nomor ini.</dd>
                </div>
              )}
              {email && (
                <div>
                  <dt className="text-sm text-muted">Email baru</dt>
                  <dd className="font-heading text-[22px] leading-snug font-semibold wrap-anywhere">
                    {email.split('@')[0]}
                    <wbr />@{email.split('@')[1]}
                  </dd>
                </div>
              )}
            </dl>
            <form className="mt-5" noValidate onSubmit={HandleSubmit} ref={form}>
              <input
                autoComplete="username"
                className="hidden"
                readOnly
                type="text"
                value={username}
              />
              <PasswordField
                autoComplete="current-password"
                autoFocus={desktop}
                errors={errors}
                label="Kata sandi saat ini"
                name="currentPassword"
              />
              <div className="mt-6 grid grid-cols-2 gap-3">
                <Button
                  className="h-12 border-field-border px-2 text-accent"
                  fullWidth
                  isDisabled={pending}
                  onPress={onClose}
                  variant="outline"
                >
                  Periksa lagi
                </Button>
                <SubmitButton isPending={pending} label="Simpan" />
              </div>
            </form>
          </Modal.Body>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  )
}

export { ConfirmWindow }
