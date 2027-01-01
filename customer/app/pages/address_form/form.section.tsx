import type { SubmitEvent } from 'react'
import { ChevronRight, MapPinned } from 'lucide-react'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ToggleButton } from '@heroui/react'
import { useFetcher, useLocation, useNavigate } from 'react-router'

import type { Address } from '~/api/address/address.type'
import type { AddressInput } from '~/api/address/address.schema'
import type { CheckoutChoice } from '~/api/order/order.type'
import type { clientAction } from './address_form.page'
import type { User } from '~/api/user/user.type'
import { AddressSchema } from '~/api/address/address.schema'
import { FormAlert } from '~/shared/components/form_alert'
import { FormField } from '~/shared/components/form_field'
import { queryClient } from '~/shared/utils/query.utils'
import { SubmitButton } from '~/shared/components/submit_button'

type FormSectionProps = {
  address: Address | undefined
  user: User | undefined
}

const AddressMap = lazy(async () => ({ default: (await import('./address_map')).AddressMap }))
const MapWindow = lazy(async () => ({ default: (await import('./map_window')).MapWindow }))

const FormSection = ({ address, user }: FormSectionProps) => {
  const fetcher = useFetcher<typeof clientAction>()
  const { state } = useLocation()
  const navigate = useNavigate()
  const [values, setValues] = useState<Partial<AddressInput>>({
    label: address?.label ?? '',
    recipientName: address?.recipientName ?? user?.name ?? '',
    phoneNumber: (address ?? user)?.phoneNumber.replace(
      /^\+62(\d{3})(\d{4})(\d+)$/,
      '$1-$2-$3'
    ),
    fullAddress: address?.fullAddress ?? '',
    notes: address?.notes ?? '',
    latitude: address?.latitude,
    longitude: address?.longitude
  })
  const [sentLatitude, setSentLatitude] = useState<number>()
  const [openings, setOpenings] = useState(0)
  const [choosing, setChoosing] = useState(false)
  const form = useRef<HTMLFormElement>(null)

  const { errors, message, saved } = fetcher.data ?? {}
  const pending = fetcher.state !== 'idle' || Boolean(saved)
  const { latitude, longitude } = values
  const position =
    latitude !== undefined && longitude !== undefined ? { latitude, longitude } : undefined
  const positionError = latitude === sentLatitude ? errors?.latitude?.[0] : undefined
  const input = AddressSchema.safeParse(values).data
  const unchanged =
    address && input && JSON.stringify(input) === JSON.stringify(AddressSchema.safeParse(address).data)

  useEffect(() => {
    if (errors) form.current?.querySelector<HTMLElement>('[data-wrong], [aria-invalid]')?.focus()
  }, [errors])

  useEffect(() => {
    if (!saved) return
    if (state?.checkout) {
      queryClient.setQueryData<CheckoutChoice>(['checkout'], (choice) => ({
        ...choice,
        address: saved
      }))
    }
    if (window.history.state?.idx > 0) navigate(-1)
    else navigate('/akun/alamat', { replace: true })
  }, [navigate, saved, state])

  const Change = (name: keyof AddressInput) => (value: string) =>
    setValues((current) => ({ ...current, [name]: value }))

  const HandleOpenMap = () => {
    setOpenings((count) => count + 1)
    setChoosing(true)
  }

  const HandleSubmit = (event: SubmitEvent) => {
    event.preventDefault()
    if (pending) return
    setSentLatitude(latitude)
    fetcher.submit(values, { encType: 'application/json', flushSync: true, method: 'post' })
  }

  return (
    <>
      <fetcher.Form
        className="grid gap-5 rounded-2xl bg-surface p-4 shadow-surface **:scroll-mt-28 lg:p-6"
        noValidate
        onSubmit={HandleSubmit}
        ref={form}
      >
        <div>
          <p className={`mb-1.5 font-semibold ${positionError ? 'text-danger' : ''}`} id="position">
            Lokasi di peta
          </p>
          <div
            className={`relative isolate overflow-hidden rounded-xl border bg-field outline-offset-2 outline-focus transition-[scale] duration-150 ease-out-quint has-[button:focus-visible]:outline-2 motion-safe:has-[button:active]:scale-98 ${positionError ? 'border-danger' : 'border-field-border'}`}
          >
            {position && (
              <div className="h-36 bg-surface-secondary lg:h-45">
                <Suspense>
                  <AddressMap
                    boxZoom={false}
                    center={[position.latitude, position.longitude]}
                    doubleClickZoom={false}
                    dragging={false}
                    key={`${latitude} ${longitude}`}
                    keyboard={false}
                    scrollWheelZoom={false}
                    touchZoom={false}
                    zoom={17}
                  />
                </Suspense>
              </div>
            )}
            <button
              aria-describedby={positionError ? 'position position-error' : 'position'}
              className={`w-full cursor-pointer font-heading font-semibold text-accent outline-none after:absolute after:inset-0 after:z-900 ${position ? 'flex h-12 items-center justify-between px-3.5' : 'grid h-32 place-content-center justify-items-center gap-2'}`}
              data-wrong={positionError}
              onClick={HandleOpenMap}
              type="button"
            >
              {position ? (
                <>
                  Ubah lokasi
                  <ChevronRight aria-hidden className="size-5" />
                </>
              ) : (
                <>
                  <MapPinned aria-hidden className="size-7" />
                  Pilih lokasi di peta
                </>
              )}
            </button>
          </div>
          {positionError && (
            <p className="field-error mt-1.5" data-visible id="position-error">
              {positionError}
            </p>
          )}
        </div>
        <FormField
          autoComplete="street-address"
          errors={errors?.fullAddress}
          label="Alamat lengkap"
          maxLength={255}
          onChange={Change('fullAddress')}
          placeholder="Nama jalan, nomor rumah, RT/RW, kelurahan"
          rows={2}
          value={values.fullAddress}
        />
        <FormField
          autoComplete="off"
          errors={errors?.notes}
          label="Catatan untuk kurir (opsional)"
          maxLength={255}
          onChange={Change('notes')}
          placeholder="Contoh: pagar hijau"
          value={values.notes}
        />
        <div>
          <FormField
            autoComplete="off"
            errors={errors?.label}
            label="Label alamat"
            maxLength={50}
            onChange={Change('label')}
            placeholder="Contoh: Rumah Ibu"
            value={values.label}
          />
          <div aria-label="Pilihan label" className="mt-2 flex gap-2" role="group">
            {['Rumah', 'Kos', 'Kantor'].map((label) => (
              <ToggleButton
                isSelected={values.label?.trim() === label}
                key={label}
                onPress={() => Change('label')(label)}
              >
                {label}
              </ToggleButton>
            ))}
          </div>
        </div>
        <FormField
          autoComplete="name"
          errors={errors?.recipientName}
          label="Nama penerima"
          maxLength={255}
          onChange={Change('recipientName')}
          value={values.recipientName}
        />
        <FormField
          autoComplete="tel"
          errors={errors?.phoneNumber}
          label="Nomor handphone"
          onChange={Change('phoneNumber')}
          placeholder="Contoh: 8123456789"
          prefix="+62"
          type="tel"
          value={values.phoneNumber}
        />
        <FormAlert message={message} pending={pending} />
        <SubmitButton
          className="mt-1 disabled:bg-default disabled:text-muted disabled:opacity-100"
          isDisabled={unchanged}
          isPending={pending}
          label="Simpan"
        />
      </fetcher.Form>

      {openings > 0 && (
        <Suspense>
          <MapWindow
            key={openings}
            onClose={() => setChoosing(false)}
            onUse={(chosen) => {
              setValues((current) => ({ ...current, ...chosen }))
              setChoosing(false)
            }}
            open={choosing}
            position={position}
          />
        </Suspense>
      )}
    </>
  )
}

export { FormSection }
