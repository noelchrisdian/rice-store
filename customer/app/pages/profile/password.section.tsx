import { ChevronDown, ChevronUp, LockKeyhole } from 'lucide-react'
import { useRef, useState } from 'react'

import { PasswordForm } from './password_form'

const PasswordSection = ({ phoneNumber }: { phoneNumber: string }) => {
  const [open, setOpen] = useState(false)
  const row = useRef<HTMLButtonElement>(null)
  const Chevron = open ? ChevronUp : ChevronDown

  return (
    <section className="mt-4 rounded-2xl bg-surface shadow-surface">
      <h2>
        <button
          aria-expanded={open}
          className="flex h-15 w-full cursor-pointer items-center gap-4 rounded-2xl px-4 text-left select-none font-heading leading-snug font-semibold -outline-offset-2! transition-colors duration-150 hover:bg-accent-soft active:bg-accent-soft active:duration-0 lg:px-6"
          onClick={() => setOpen(!open)}
          ref={row}
          type="button"
        >
          <LockKeyhole aria-hidden className="size-5.5 shrink-0 text-accent-hover" />
          <span className="grow">Ubah kata sandi</span>
          <Chevron aria-hidden className="size-5 shrink-0 text-muted" />
        </button>
      </h2>
      {open && (
        <PasswordForm
          onSaved={() => {
            setOpen(false)
            row.current?.focus()
          }}
          phoneNumber={phoneNumber}
        />
      )}
    </section>
  )
}

export { PasswordSection }
