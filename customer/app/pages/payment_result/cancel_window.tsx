import { Button, Modal } from '@heroui/react'

import { SubmitButton } from '~/shared/components/submit_button'
import { useBackToClose } from '~/shared/utils/close_watcher.utils'

type CancelWindowProps = {
  onClose: () => void
  onConfirm: () => void
  open: boolean
  pending: boolean
}

const CancelWindow = ({ onClose, onConfirm, open, pending }: CancelWindowProps) => {
  useBackToClose(open, onClose)

  return (
    <Modal.Backdrop isOpen={open} onOpenChange={onClose}>
      <Modal.Container className="window" placement="center">
        <Modal.Dialog className="max-w-110 rounded-3xl p-5 lg:p-6">
          <Modal.Header>
            <Modal.Heading className="text-lg leading-snug font-semibold">
              Batalkan pesanan ini?
            </Modal.Heading>
          </Modal.Header>
          <Modal.Body className="mt-4 text-base text-pretty text-foreground">
            Beras kembali ke keranjang, jadi Anda bisa mengubah alamat atau cara bayar lalu memesan
            lagi.
          </Modal.Body>
          <Modal.Footer className="mt-6 grid grid-cols-2 gap-3">
            <Button
              className="h-12 border-field-border px-2 text-accent"
              fullWidth
              isDisabled={pending}
              onPress={onClose}
              variant="outline"
            >
              Kembali
            </Button>
            <SubmitButton
              isPending={pending}
              label="Batalkan"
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

export { CancelWindow }
