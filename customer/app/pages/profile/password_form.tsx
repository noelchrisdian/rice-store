import { useEffect, useEffectEvent, useRef } from 'react'
import { useFetcher } from 'react-router'

import type { clientAction } from './profile.page'
import { FormAlert } from '~/shared/components/form_alert'
import { PasswordField } from '~/shared/components/password_field'
import { SubmitButton } from '~/shared/components/submit_button'

type PasswordFormProps = {
  onSaved: () => void
  phoneNumber: string
}

const PasswordForm = ({ onSaved, phoneNumber }: PasswordFormProps) => {
  const fetcher = useFetcher<typeof clientAction>()
  const form = useRef<HTMLFormElement>(null)
  const { errors, message, saved } = fetcher.data ?? {}
  const pending = fetcher.state !== 'idle'
  const Close = useEffectEvent(onSaved)

  useEffect(() => {
    if (errors) form.current?.querySelector<HTMLInputElement>('[aria-invalid]')?.focus()
    if (saved) Close()
  }, [errors, saved])

  return (
    <fetcher.Form
      className="fade-in grid gap-5 px-4 pt-1 pb-4 lg:px-6 lg:pb-6"
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        if (!pending) fetcher.submit(event.currentTarget, { flushSync: true, method: 'patch' })
      }}
      ref={form}
    >
      <FormAlert message={message} pending={pending} />
      <input autoComplete="username" className="hidden" readOnly type="text" value={phoneNumber} />
      <PasswordField
        autoComplete="current-password"
        errors={errors?.currentPassword}
        label="Kata sandi saat ini"
        name="currentPassword"
      />
      <PasswordField
        autoComplete="new-password"
        errors={errors?.password}
        label="Kata sandi baru"
        name="password"
        placeholder="Minimal 5 karakter"
      />
      <PasswordField
        autoComplete="new-password"
        errors={errors?.confirmPassword}
        label="Ulangi kata sandi baru"
        name="confirmPassword"
      />
      <SubmitButton className="mt-1" isPending={pending} label="Simpan kata sandi" />
    </fetcher.Form>
  )
}

export { PasswordForm }
