import { data, redirect } from 'react-router'
import { toast } from '@heroui/react'
import { z } from 'zod'

import type { Route } from './+types/sign_in.page'
import { ApiError } from '~/shared/utils/api.utils'
import { AuthForm } from '~/shared/components/auth_form'
import { FormField } from '~/shared/components/form_field'
import { NextPath } from '~/shared/utils/next_path.utils'
import { PasswordField } from '~/shared/components/password_field'
import { queryClient } from '~/shared/utils/query.utils'
import { SessionQuery, SignIn, SignOut } from '~/api/auth/auth.api'
import { SignInSchema } from '~/api/auth/auth.schema'

const ERROR_MESSAGES: Record<number, string> = {
  401: 'Nomor handphone atau kata sandi salah',
  429: 'Terlalu banyak percobaan, coba lagi dalam 15 menit'
}

const meta: Route.MetaFunction = () => [{ title: 'Masuk - Toko Beras AD' }]

const clientLoader = async ({ request }: Route.ClientLoaderArgs) => {
  const session = await queryClient.fetchQuery(SessionQuery()).catch(() => null)
  return session?.role === 'customer' ? redirect(NextPath(request.url)) : null
}

const clientAction = async ({ request }: Route.ClientActionArgs) => {
  const form = SignInSchema.safeParse(Object.fromEntries(await request.formData()))
  if (!form.success) {
    return data({ errors: z.flattenError(form.error).fieldErrors, message: null }, { status: 400 })
  }

  try {
    const { name, role } = await SignIn(form.data)
    queryClient.clear()
    if (role === 'customer') {
      toast.success(`Halo, ${name}`)
      return redirect(NextPath(request.url))
    }

    await SignOut()
    return data({ errors: null, message: 'Akun ini bukan akun pembeli' }, { status: 403 })
  } catch (error) {
    const status = error instanceof ApiError ? error.status : 500
    return data(
      { errors: null, message: ERROR_MESSAGES[status] ?? 'Anda belum bisa masuk, coba lagi' },
      { status }
    )
  }
}

const SignInPage = ({ actionData }: Route.ComponentProps) => {
  const { errors, message } = actionData ?? {}

  return (
    <AuthForm
      errors={errors}
      message={message}
      otherPage={{ question: 'Belum punya akun?', label: 'Daftar', pathname: '/daftar' }}
      submitLabel="Masuk"
      title="Masuk ke akun Anda"
    >
      <FormField
        autoComplete="username"
        errors={errors?.phoneNumber}
        label="Nomor handphone"
        name="phoneNumber"
        placeholder="Contoh: 8123456789"
        prefix="+62"
        type="tel"
      />
      <PasswordField
        autoComplete="current-password"
        errors={errors?.password}
        label="Kata sandi"
        name="password"
      />
    </AuthForm>
  )
}

export { clientAction, clientLoader, meta, SignInPage as default }
