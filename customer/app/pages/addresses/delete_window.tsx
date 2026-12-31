import { Button, Modal } from '@heroui/react'

import type { Address } from '~/api/address/address.type'
import { SubmitButton } from '~/shared/components/submit_button'
import { useBackToClose } from '~/shared/utils/close_watcher.utils'

type DeleteWindowProps = {
  address: Address
  nextDefault: string | undefined
  onClose: () => void
  onConfirm: () => void
  open: boolean
  pending: boolean
}

const DeleteWindow = ({
  address,
  nextDefault,
  onClose,
  onConfirm,
  open,
  pending
}: DeleteWindowProps) => {
  useBackToClose(open, onClose)

  return (
    <Modal.Backdrop isOpen={open} onOpenChange={onClose}>
      <Modal.Container className="window" placement="center">
        <Modal.Dialog className="max-w-110 rounded-3xl p-5 lg:p-6">
          <Modal.Header>
            <Modal.Heading className="text-lg leading-snug font-semibold">
              Hapus alamat ini?
            </Modal.Heading>
          </Modal.Header>
          <Modal.Body className="mt-4 text-base text-foreground wrap-anywhere">
            <p className="font-heading font-semibold">{address.label}</p>
            <p className="text-pretty">{address.fullAddress}</p>
            {nextDefault && (
              <p className="mt-3">Setelah itu, {nextDefault} menjadi alamat utama.</p>
            )}
          </Modal.Body>
          <Modal.Footer className="mt-6 grid grid-cols-2 gap-3">
            <Button
              className="h-12 border-field-border px-2 text-accent"
              fullWidth
              isDisabled={pending}
              onPress={onClose}
              variant="outline"
            >
              Batal
            </Button>
            <SubmitButton
              isPending={pending}
              label="Hapus"
              onPress={onConfirm}
              type="button"
              variant="danger"
            />
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  )
}

export { DeleteWindow }
