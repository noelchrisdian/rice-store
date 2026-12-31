import { Alert } from '@heroui/react'

type FormAlertProps = {
  message: string | null | undefined
  pending: boolean
}

const FormAlert = ({ message, pending }: FormAlertProps) =>
  message && (
    <Alert
      className={`col-span-full transition-[opacity,visibility] duration-150 ${pending ? 'invisible opacity-0' : ''}`}
      role="alert"
      status="danger"
    >
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>{message}</Alert.Title>
      </Alert.Content>
    </Alert>
  )

export { FormAlert }
