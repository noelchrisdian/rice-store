import { Avatar, Button, Spinner, toast } from '@heroui/react'
import { ChevronRight, LogOut, MapPin, UserRound, UserRoundPen } from 'lucide-react'
import { Form, NavLink, replace, useNavigation } from 'react-router'
import { useEffect, useState, ViewTransition } from 'react'

import type { Route } from './+types/account.page'
import { AddressesQuery } from '~/api/address/address.api'
import { ApiError } from '~/shared/utils/api.utils'
import { Breadcrumb } from '~/shared/components/breadcrumb'
import { queryClient } from '~/shared/utils/query.utils'
import { SignOut } from '~/api/auth/auth.api'
import { UserQuery } from '~/api/user/user.api'

const meta: Route.MetaFunction = () => [{ title: 'Akun - Toko Beras AD' }]

const clientLoader = async () => {
  const Ignore = (error: unknown) => {
    if (error instanceof ApiError && error.status === 401) throw error
    return null
  }
  const [user, addresses] = await Promise.all([
    queryClient.query(UserQuery()).catch(Ignore),
    queryClient.query(AddressesQuery()).catch(Ignore)
  ])

  return { addresses, user }
}

const clientAction = async () => {
  try {
    await SignOut()
  } catch {
    toast.danger('Anda belum keluar, coba lagi')
    return null
  }

  queryClient.clear()
  toast.success('Anda sudah keluar')
  return replace('/')
}

const AccountPage = ({ loaderData: { addresses, user } }: Route.ComponentProps) => {
  const address = addresses?.[0]
  const signingOut = useNavigation().formMethod === 'POST'
  const [pictureName, setPictureName] = useState('auto')

  useEffect(() => setPictureName('photo-account'), [])

  return (
    <div className="mx-auto min-h-[calc(100svh-3.5rem)] max-w-152 lg:min-h-0 lg:pt-28">
      <Breadcrumb page="Akun" />
      <div className="px-4 pt-4 sm:px-6 lg:pt-2">
        <div className="flex items-center gap-4 lg:gap-6">
          <ViewTransition default="none" name={pictureName} share="moving-photo">
            <Avatar className="size-18 rounded-full lg:size-22">
              <Avatar.Image alt="" className="object-cover" src={user?.avatar?.imageURL} />
              <Avatar.Fallback className="text-accent-hover">
                <UserRound aria-hidden className="size-8 lg:size-10" />
              </Avatar.Fallback>
            </Avatar>
          </ViewTransition>
          <div className="min-w-0">
            <h1 className="line-clamp-2 text-[22px] leading-tight font-semibold wrap-anywhere lg:text-[32px]">
              {user?.name ?? 'Akun'}
            </h1>
            {user && (
              <p className="mt-1 text-muted tabular-nums">
                {user.phoneNumber.replace(/^\+62(\d{3})(\d{4})(\d+)$/, '+62 $1-$2-$3')}
              </p>
            )}
          </div>
        </div>

        <ul className="mt-6 overflow-hidden rounded-2xl bg-surface shadow-surface lg:mt-8">
          {[
            {
              Icon: UserRoundPen,
              title: 'Ubah profil',
              text: 'Nama, foto, kontak, dan kata sandi',
              to: '/akun/profil'
            },
            {
              Icon: MapPin,
              title: 'Alamat pengiriman',
              text: address
                ? `${address.label}, ${address.fullAddress}`
                : addresses
                  ? 'Belum ada alamat'
                  : 'Tempat kami mengantar beras Anda',
              to: '/akun/alamat'
            }
          ].map(({ Icon, title, text, to }) => (
            <li
              className="relative not-first:before:absolute not-first:before:inset-x-4 not-first:before:h-px not-first:before:bg-separator lg:not-first:before:inset-x-6"
              key={to}
            >
              <NavLink
                className="flex min-h-20 items-center gap-4 rounded-2xl px-4 py-3 -outline-offset-2! transition-colors duration-150 hover:bg-accent-soft active:bg-accent-soft active:duration-0 lg:px-6 [&.pending]:bg-accent-soft"
                to={to}
              >
                <Icon aria-hidden className="size-5.5 shrink-0 text-accent-hover" />
                <span className="min-w-0 grow">
                  <span className="block font-heading leading-snug font-semibold">{title}</span>
                  <span
                    className={`mt-0.5 block text-sm leading-[1.45] text-muted ${to === '/akun/alamat' ? 'truncate' : ''}`}
                  >
                    {text}
                  </span>
                </span>
                <ChevronRight aria-hidden className="size-5 shrink-0 text-muted" />
              </NavLink>
            </li>
          ))}
        </ul>

        <Form className="mt-4" method="post">
          <Button
            className="h-15 w-full justify-start gap-4 rounded-2xl bg-surface px-4 text-foreground shadow-surface transition-[background-color,scale] duration-150 ease-out-quint hover:bg-accent-soft active:transform-none data-[pressed=true]:transform-none data-[pressed=true]:bg-accent-soft motion-safe:data-[pressed=true]:scale-98 lg:px-6"
            isPending={signingOut}
            type="submit"
            variant="ghost"
          >
            {signingOut ? (
              <Spinner className="size-5.5" color="current" />
            ) : (
              <LogOut aria-hidden className="mx-0 size-5.5 text-accent-hover" />
            )}
            Keluar
          </Button>
        </Form>
      </div>
    </div>
  )
}

export { clientAction, clientLoader, meta, AccountPage as default }
