import {
  Alert,
  Button,
  FieldError,
  InputGroup,
  Label,
  Spinner,
  TextField,
  toast
} from '@heroui/react'
import { data, Form, Link, redirect, useLocation, useNavigation } from 'react-router'
import { Eye, EyeOff } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { z } from 'zod'

import type { Route } from './+types/sign_in.page'
import { ApiError } from '~/shared/utils/api.utils'
import { NextPath } from '~/shared/utils/next_path.utils'
import { queryClient } from '~/shared/utils/query.utils'
import { SessionQuery, SignIn, SignOut } from '~/api/auth/auth.api'
import { SignInSchema } from '~/api/auth/auth.schema'

const ERROR_MESSAGES: Record<number, string> = {
  401: 'Nomor handphone atau kata sandi salah',
  429: 'Terlalu banyak percobaan. Coba lagi dalam 15 menit'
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
      { errors: null, message: ERROR_MESSAGES[status] ?? 'Anda belum bisa masuk. Coba lagi' },
      { status }
    )
  }
}

const SignInPage = ({ actionData }: Route.ComponentProps) => {
  const form = useRef<HTMLFormElement>(null)
  const [passwordVisible, setPasswordVisible] = useState(false)
  const { search } = useLocation()
  const pending = useNavigation().formData !== undefined
  const { errors, message } = actionData ?? {}

  useEffect(() => {
    if (errors) form.current?.querySelector<HTMLInputElement>('[aria-invalid]')?.focus()
  }, [errors])

  return (
    <>
      <h1 className="mt-1.5 text-[22px] leading-7 font-semibold lg:mt-5.5 lg:text-[26px] lg:leading-8">
        Masuk ke akun Anda
      </h1>
      <Form className="mt-5 grid gap-5 lg:mt-7 lg:gap-6" method="post" noValidate ref={form}>
        {message && (
          <Alert
            className={`transition-[opacity,visibility] duration-150 ${pending ? 'invisible opacity-0' : ''}`}
            role="alert"
            status="danger"
          >
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Title>{message}</Alert.Title>
            </Alert.Content>
          </Alert>
        )}
        <TextField
          autoComplete="username"
          fullWidth
          isInvalid={!!errors?.phoneNumber}
          name="phoneNumber"
          type="tel"
        >
          <Label>Nomor handphone</Label>
          <InputGroup fullWidth>
            <InputGroup.Prefix>+62</InputGroup.Prefix>
            <InputGroup.Input placeholder="Contoh: 8123456789" />
          </InputGroup>
          <FieldError>{errors?.phoneNumber?.[0]}</FieldError>
        </TextField>
        <TextField
          autoComplete="current-password"
          fullWidth
          isInvalid={!!errors?.password}
          name="password"
          type={passwordVisible ? 'text' : 'password'}
        >
          <Label>Kata sandi</Label>
          <InputGroup fullWidth>
            <InputGroup.Input />
            <InputGroup.Suffix className="pe-0.5">
              <Button
                aria-label={passwordVisible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                className="size-11 text-muted [&_svg]:size-5"
                isIconOnly
                onPress={() => setPasswordVisible(!passwordVisible)}
                variant="ghost"
              >
                {passwordVisible ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
              </Button>
            </InputGroup.Suffix>
          </InputGroup>
          <FieldError>{errors?.password?.[0]}</FieldError>
        </TextField>
        <Button className="mt-1 h-12 lg:mt-2" fullWidth isPending={pending} type="submit">
          <span className={pending ? 'invisible' : undefined}>Masuk</span>
          {pending && <Spinner className="absolute" color="current" size="sm" />}
        </Button>
      </Form>
      <p className="mt-1.5 text-center lg:mt-3.5">
        Belum punya akun?{' '}
        <Link
          className="inline-flex h-11 items-center font-semibold text-accent underline underline-offset-3 transition-colors duration-150 hover:text-accent-hover"
          to={{ pathname: '/daftar', search }}
        >
          Daftar
        </Link>
      </p>
    </>
  )
}

export { clientAction, clientLoader, meta, SignInPage as default }
