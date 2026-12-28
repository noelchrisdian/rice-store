import { data, redirect } from 'react-router'
import { toast } from '@heroui/react'
import { z } from 'zod'

import type { Route } from './+types/sign_up.page'
import { ApiError } from '~/shared/utils/api.utils'
import { AuthForm } from '~/shared/components/auth_form'
import { FormField } from '~/shared/components/form_field'
import { NextPath } from '~/shared/utils/next_path.utils'
import { PasswordField } from '~/shared/components/password_field'
import { queryClient } from '~/shared/utils/query.utils'
import { SessionQuery, SignIn, SignUp } from '~/api/auth/auth.api'
import { SignUpSchema } from '~/api/auth/auth.schema'

const DUPLICATE_ERRORS: Record<string, Partial<Record<string, string[]>>> = {
  'EMAIL EXISTED': { email: ['Email sudah terdaftar'] },
  'PHONE NUMBER EXISTED': { phoneNumber: ['Nomor handphone sudah terdaftar'] }
}

const meta: Route.MetaFunction = () => [{ title: 'Daftar - Toko Beras AD' }]

const clientLoader = async ({ request }: Route.ClientLoaderArgs) => {
  const session = await queryClient.fetchQuery(SessionQuery()).catch(() => null)
  return session?.role === 'customer' ? redirect(NextPath(request.url)) : null
}

const clientAction = async ({ request }: Route.ClientActionArgs) => {
  const form = SignUpSchema.safeParse(Object.fromEntries(await request.formData()))
  if (!form.success) {
    return data(
      {
        errors: z.flattenError(form.error).fieldErrors as Partial<Record<string, string[]>>,
        message: null
      },
      { status: 400 }
    )
  }

  try {
    await SignUp(form.data)
  } catch (error) {
    const { status, message } = error instanceof ApiError ? error : { status: 500, message: '' }
    const errors = DUPLICATE_ERRORS[message]
    if (errors) return data({ errors, message: null }, { status })

    return data(
      {
        errors: null,
        message:
          status === 429
            ? 'Terlalu banyak percobaan, coba lagi dalam 15 menit'
            : 'Akun belum bisa dibuat, coba lagi'
      },
      { status }
    )
  }

  const { phoneNumber, password } = form.data
  const signedIn = await SignIn({ phoneNumber, password }).then(
    () => true,
    () => false
  )
  queryClient.clear()
  toast.success(signedIn ? 'Akun berhasil dibuat' : 'Akun berhasil dibuat, silakan masuk')
  return redirect(signedIn ? NextPath(request.url) : `/masuk${new URL(request.url).search}`)
}

const SignUpPage = ({ actionData }: Route.ComponentProps) => {
  const { errors, message } = actionData ?? {}

  return (
    <AuthForm
      errors={errors}
      message={message}
      otherPage={{ question: 'Sudah punya akun?', label: 'Masuk', pathname: '/masuk' }}
      submitLabel="Daftar"
      title="Buat akun baru"
      wide
    >
      <FormField
        autoComplete="name"
        className="col-span-full"
        errors={errors?.name}
        label="Nama lengkap"
        name="name"
      />
      <FormField
        autoComplete="username"
        errors={errors?.phoneNumber}
        label="Nomor handphone"
        name="phoneNumber"
        placeholder="Contoh: 8123456789"
        prefix="+62"
        type="tel"
      />
      <FormField
        autoComplete="email"
        errors={errors?.email}
        label="Email"
        name="email"
        type="email"
      />
      <PasswordField
        autoComplete="new-password"
        errors={errors?.password}
        label="Kata sandi"
        name="password"
        placeholder="Minimal 5 karakter"
      />
      <PasswordField
        autoComplete="new-password"
        errors={errors?.confirmPassword}
        label="Ulangi kata sandi"
        name="confirmPassword"
      />
    </AuthForm>
  )
}

export { clientAction, clientLoader, meta, SignUpPage as default }
