import type { ChangeEvent, SubmitEvent } from 'react'
import { Avatar, Button, toast } from '@heroui/react'
import { useEffect, useRef, useState, ViewTransition } from 'react'
import { useFetcher } from 'react-router'
import { UserRound } from 'lucide-react'

import type { clientAction } from './profile.page'
import type { User } from '~/api/user/user.type'
import { ConfirmWindow } from './confirm_window'
import { FormAlert } from '~/shared/components/form_alert'
import { FormField } from '~/shared/components/form_field'
import { PhotoWindow } from './photo_window'
import { SubmitButton } from '~/shared/components/submit_button'
import { UpdateUserSchema } from '~/api/auth/auth.schema'

const ProfileSection = ({ user }: { user: User }) => {
  const fetcher = useFetcher<typeof clientAction>()
  const [confirming, setConfirming] = useState(false)
  const [cropping, setCropping] = useState(false)
  const [photo, setPhoto] = useState<HTMLImageElement>()
  const [image, setImage] = useState<Blob>()
  const [preview, setPreview] = useState(user.avatar?.imageURL)
  const [values, setValues] = useState<object>()
  const form = useRef<HTMLFormElement>(null)
  const picker = useRef<HTMLInputElement>(null)

  const { errors, message, saved } = fetcher.data ?? {}
  const pending = fetcher.state !== 'idle'
  const input = UpdateUserSchema.safeParse(values ?? user).data
  const newPhoneNumber = input?.phoneNumber !== user.phoneNumber ? input?.phoneNumber : undefined
  const newEmail = input?.email !== user.email ? input?.email : undefined
  const changed = image || !input || newPhoneNumber || newEmail || input.name !== user.name

  useEffect(() => {
    if (pending || !fetcher.data) return
    setConfirming(Boolean(errors?.currentPassword))
    if (saved) setImage(undefined)
  }, [errors, fetcher.data, pending, saved])

  useEffect(() => {
    if (confirming || !errors) return
    form.current?.querySelector<HTMLInputElement>('[aria-invalid]')?.focus()
  }, [confirming, errors])

  const HandlePick = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    const picked = new Image()
    picked.src = URL.createObjectURL(file)
    try {
      await picked.decode()
      setPhoto(picked)
      setCropping(true)
    } catch {
      URL.revokeObjectURL(picked.src)
      toast.danger('Foto ini tidak bisa dibuka, pilih foto lain')
    }
  }

  const HandleCropped = () => {
    setCropping(false)
    if (photo) URL.revokeObjectURL(photo.src)
  }

  const HandleCheckAgain = () => {
    setConfirming(false)
    if (!pending) fetcher.reset()
  }

  const Save = (currentPassword?: string) => {
    if (pending || !form.current) return
    const body = new FormData(form.current)
    if (image) body.append('image', image, 'foto.jpg')
    if (currentPassword !== undefined) body.append('currentPassword', currentPassword)
    fetcher.submit(body, { encType: 'multipart/form-data', flushSync: true, method: 'put' })
  }

  const HandleSubmit = (event: SubmitEvent) => {
    event.preventDefault()
    if (newPhoneNumber || newEmail) setConfirming(true)
    else Save()
  }

  return (
    <>
      <div className="flex items-center gap-4 lg:gap-6">
        <ViewTransition default="none" name="photo-account" share="moving-photo">
          <Avatar className="size-22 rounded-full lg:size-26">
            <Avatar.Image alt="" className="object-cover" src={preview} />
            <Avatar.Fallback className="text-accent-hover">
              <UserRound aria-hidden className="size-10 lg:size-12" />
            </Avatar.Fallback>
          </Avatar>
        </ViewTransition>
        <div>
          <h1 className="mb-3 hidden text-[32px] leading-tight font-semibold lg:block">
            Ubah profil
          </h1>
          <Button
            className="border-field-border bg-surface text-accent"
            isDisabled={pending}
            onPress={() => picker.current?.click()}
            variant="outline"
          >
            Ubah foto
          </Button>
          <input
            accept="image/*"
            aria-label="Pilih foto"
            hidden
            onChange={HandlePick}
            ref={picker}
            type="file"
          />
        </div>
      </div>

      <fetcher.Form
        className="mt-6 grid gap-5 rounded-2xl bg-surface p-4 shadow-surface lg:mt-8 lg:p-6"
        noValidate
        onChange={(event) => setValues(Object.fromEntries(new FormData(event.currentTarget)))}
        onSubmit={HandleSubmit}
        ref={form}
      >
        <FormAlert message={message} pending={pending} />
        <FormField
          autoComplete="name"
          defaultValue={user.name}
          errors={errors?.name}
          label="Nama lengkap"
          name="name"
        />
        <FormField
          autoComplete="tel"
          defaultValue={user.phoneNumber.replace(/^\+62(\d{3})(\d{4})(\d+)$/, '$1-$2-$3')}
          errors={errors?.phoneNumber}
          label="Nomor handphone"
          name="phoneNumber"
          placeholder="Contoh: 8123456789"
          prefix="+62"
          type="tel"
        />
        <FormField
          autoComplete="email"
          defaultValue={user.email}
          errors={errors?.email}
          label="Email"
          name="email"
          type="email"
        />
        <SubmitButton
          className="mt-1 disabled:bg-default disabled:text-muted disabled:opacity-100"
          isDisabled={!changed}
          isPending={pending && !confirming}
          label="Simpan"
        />
      </fetcher.Form>

      <ConfirmWindow
        email={newEmail}
        errors={errors?.currentPassword}
        onClose={HandleCheckAgain}
        onConfirm={Save}
        open={confirming}
        pending={pending}
        phoneNumber={newPhoneNumber}
        username={user.phoneNumber}
      />
      {photo && (
        <PhotoWindow
          key={photo.src}
          onClose={HandleCropped}
          onUse={(cropped) => {
            setImage(cropped)
            setPreview(URL.createObjectURL(cropped))
            HandleCropped()
          }}
          open={cropping}
          photo={photo}
        />
      )}
    </>
  )
}

export { ProfileSection }
