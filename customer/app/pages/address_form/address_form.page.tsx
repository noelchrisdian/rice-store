import { data, replace } from 'react-router'
import { toast } from '@heroui/react'
import { z } from 'zod'

import type { Route } from './+types/address_form.page'
import { AddressesQuery, CreateAddress, UpdateAddress } from '~/api/address/address.api'
import { AddressSchema } from '~/api/address/address.schema'
import { ApiError } from '~/shared/utils/api.utils'
import { Breadcrumb } from '~/shared/components/breadcrumb'
import { FormSection } from './form.section'
import { queryClient } from '~/shared/utils/query.utils'
import { UserQuery } from '~/api/user/user.api'

const meta: Route.MetaFunction = ({ params }) => [
  { title: `${params.id === 'tambah' ? 'Tambah' : 'Ubah'} alamat - Toko Beras AD` }
]

const clientLoader = async ({ params: { id } }: Route.ClientLoaderArgs) => {
  import('./map_window')
  if (id === 'tambah') return { address: undefined, user: await queryClient.query(UserQuery()) }

  const addresses = await queryClient.query(AddressesQuery())
  const address = addresses.find(({ _id }) => _id === id)
  if (!address) throw data(null, { status: 404 })
  return { address, user: undefined }
}

const clientAction = async ({ params: { id }, request }: Route.ClientActionArgs) => {
  const Reject = (errors: Partial<Record<string, string[]>> | undefined, message?: string) =>
    data({ errors, message, saved: undefined }, { status: 400 })

  const form = AddressSchema.safeParse(await request.json())
  if (!form.success) return Reject(z.flattenError(form.error).fieldErrors)

  let saved: string

  try {
    const { data } = await (id === 'tambah'
      ? CreateAddress(form.data)
      : UpdateAddress(id, form.data))
    saved = data._id
  } catch (error) {
    const { status, message } = error instanceof ApiError ? error : { status: 500, message: '' }
    if (status === 401) {
      queryClient.clear()
      return replace(`/masuk?lanjut=/akun/alamat/${id}`)
    }
    if (message === 'ADDRESS NOT FOUND') {
      await queryClient.invalidateQueries({ queryKey: ['addresses'] })
      toast('Alamat ini sudah dihapus')
      return replace('/akun/alamat')
    }
    if (message === 'ADDRESS OUTSIDE DELIVERY AREA') {
      return Reject({ latitude: ['Lokasi ini di luar area antar 10 km'] })
    }
    return Reject(
      undefined,
      message === 'ADDRESS LIMIT REACHED'
        ? 'Maksimal 10 alamat, hapus salah satu untuk menambah yang baru'
        : 'Alamat belum tersimpan, coba lagi'
    )
  }

  await queryClient.invalidateQueries({ queryKey: ['addresses'] })
  toast.success('Alamat disimpan')
  return data({ errors: undefined, message: undefined, saved })
}

const AddressFormPage = ({ loaderData: { address, user } }: Route.ComponentProps) => {
  const title = address ? 'Ubah alamat' : 'Tambah alamat'

  return (
    <div className="mx-auto min-h-[calc(100svh-3.5rem)] max-w-152 lg:min-h-0 lg:pt-28">
      <Breadcrumb
        page={title}
        parents={[
          { label: 'Akun', to: '/akun' },
          { label: 'Alamat pengiriman', to: '/akun/alamat' }
        ]}
      />
      <div className="px-4 pt-4 sm:px-6 lg:pt-0">
        <h1 className="mb-6 hidden text-[32px] leading-tight font-semibold lg:block">{title}</h1>
        <FormSection address={address} key={address?._id} user={user} />
      </div>
    </div>
  )
}

export { clientAction, clientLoader, meta, AddressFormPage as default }
