import { data, replace } from 'react-router'
import { toast } from '@heroui/react'
import { z } from 'zod'

import type { Route } from './+types/profile.page'
import { ApiError } from '~/shared/utils/api.utils'
import { Breadcrumb } from '~/shared/components/breadcrumb'
import { FIELD_ERRORS, UpdatePasswordSchema, UpdateUserSchema } from '~/api/auth/auth.schema'
import { PasswordSection } from './password.section'
import { ProfileSection } from './profile.section'
import { queryClient } from '~/shared/utils/query.utils'
import { UpdatePassword, UpdateUser } from '~/api/auth/auth.api'
import { UserQuery } from '~/api/user/user.api'

const meta: Route.MetaFunction = () => [{ title: 'Ubah profil - Toko Beras AD' }]

const clientLoader = () => queryClient.query(UserQuery())

const clientAction = async ({ request }: Route.ClientActionArgs) => {
  const profile = request.method === 'PUT'
  const input = Object.fromEntries(await request.formData())
  const Reject = (errors: Partial<Record<string, string[]>> | undefined, message?: string) =>
    data({ errors, message, saved: false }, { status: 400 })

  const form = profile ? UpdateUserSchema.safeParse(input) : UpdatePasswordSchema.safeParse(input)
  if (!form.success) return Reject(z.flattenError(form.error as z.ZodError).fieldErrors)

  try {
    await ('name' in form.data ? UpdateUser(form.data) : UpdatePassword(form.data))
  } catch (error) {
    const { status, message } = error instanceof ApiError ? error : { status: 500, message: '' }
    if (status === 401) {
      queryClient.clear()
      return replace('/masuk?lanjut=/akun/profil')
    }
    if (status === 429 && 'currentPassword' in input) {
      return Reject({ currentPassword: ['Terlalu banyak percobaan, coba lagi dalam 15 menit'] })
    }
    const errors = FIELD_ERRORS[message]
    if (errors) return Reject(errors)
    return Reject(
      undefined,
      profile ? 'Profil belum tersimpan, coba lagi' : 'Kata sandi belum berubah, coba lagi'
    )
  }

  if (profile) await queryClient.invalidateQueries({ queryKey: ['user'] })
  toast.success(profile ? 'Profil disimpan' : 'Kata sandi berhasil diubah')
  return data({ errors: undefined, message: undefined, saved: true })
}

const ProfilePage = ({ loaderData: user }: Route.ComponentProps) => (
  <div className="mx-auto min-h-[calc(100svh-3.5rem)] max-w-152 lg:min-h-0 lg:pt-28">
    <Breadcrumb page="Ubah profil" parents={[{ label: 'Akun', to: '/akun' }]} />
    <div className="px-4 pt-4 sm:px-6 lg:pt-2">
      <ProfileSection user={user} />
      <PasswordSection phoneNumber={user.phoneNumber} />
    </div>
  </div>
)

export { clientAction, clientLoader, meta, ProfilePage as default }
