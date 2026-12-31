import type { ReactNode } from 'react'
import { Form, Link, useLocation, useNavigation, useSubmit } from 'react-router'
import { useEffect, useRef } from 'react'

import { FormAlert } from './form_alert'
import { SubmitButton } from './submit_button'

type AuthFormProps = {
  title: string
  errors: object | null | undefined
  message: string | null | undefined
  submitLabel: string
  otherPage: { question: string; label: string; pathname: string }
  wide?: boolean
  children: ReactNode
}

const AuthForm = ({
  title,
  errors,
  message,
  submitLabel,
  otherPage,
  wide,
  children
}: AuthFormProps) => {
  const form = useRef<HTMLFormElement>(null)
  const { search } = useLocation()
  const submit = useSubmit()
  const pending = useNavigation().formData !== undefined

  useEffect(() => {
    if (errors) form.current?.querySelector<HTMLInputElement>('[aria-invalid]')?.focus()
  }, [errors])

  return (
    <>
      <h1 className="mt-1.5 text-[22px] leading-7 font-semibold lg:mt-5.5 lg:text-[26px] lg:leading-8">
        {title}
      </h1>
      <Form
        className="mt-5 grid gap-5 data-wide:lg:grid-cols-2 lg:mt-7 lg:gap-6"
        data-wide={wide}
        method="post"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          if (!pending) submit(event.currentTarget, { flushSync: true })
        }}
        ref={form}
      >
        <FormAlert message={message} pending={pending} />
        {children}
        <SubmitButton className="col-span-full mt-1 lg:mt-2" isPending={pending} label={submitLabel} />
      </Form>
      <p className="mt-1.5 text-center lg:mt-3.5">
        {otherPage.question}{' '}
        <Link
          className="inline-flex h-11 items-center font-semibold text-accent underline underline-offset-3 transition-colors duration-150 hover:text-accent-hover"
          replace
          to={{ pathname: otherPage.pathname, search }}
        >
          {otherPage.label}
        </Link>
      </p>
    </>
  )
}

export { AuthForm }
