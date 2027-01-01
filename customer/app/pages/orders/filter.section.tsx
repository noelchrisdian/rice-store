import { ChevronDown } from 'lucide-react'
import { ListBox, Select, ToggleButton } from '@heroui/react'
import { useEffect, useRef } from 'react'

import { RANGES, STATUSES } from './filter.utils'

type FilterProps = {
  onChange: (value: string) => void
  value: string
}

const RangeSelect = ({ onChange, value }: FilterProps) => (
  <Select
    aria-label="Waktu pemesanan"
    onChange={(key) => onChange(String(key))}
    value={value}
  >
    <Select.Trigger className="h-11 items-center gap-2 rounded-xl py-0 pr-3 pl-3.5">
      <Select.Value className="whitespace-nowrap sm:text-base" />
      <ChevronDown aria-hidden className="size-5 shrink-0 text-muted" />
    </Select.Trigger>
    <Select.Popover className="rounded-xl" placement="bottom end">
      <ListBox>
        {RANGES.map(({ label, slug }) => (
          <ListBox.Item
            className="min-h-11 rounded-lg text-base whitespace-nowrap data-[selected=true]:bg-accent-soft data-[selected=true]:text-accent-hover"
            id={slug}
            key={slug}
            textValue={label}
          >
            {label}
          </ListBox.Item>
        ))}
      </ListBox>
    </Select.Popover>
  </Select>
)

const StatusSection = ({ onChange, value }: FilterProps) => {
  const row = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const chosen = row.current?.querySelector<HTMLElement>('[data-selected=true]')
    row.current?.scrollTo({ behavior: 'instant', left: (chosen?.offsetLeft ?? 0) - 24 })
  }, [])

  return (
    <div
      aria-label="Status pesanan"
      className="relative -mx-4 mt-3 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 motion-safe:scroll-smooth py-1 sm:-mx-6 sm:px-6 [&::-webkit-scrollbar]:hidden"
      ref={row}
      role="group"
    >
      {STATUSES.map(({ label, slug }) => (
        <ToggleButton
          className="shrink-0"
          isSelected={value === slug}
          key={slug}
          onPress={({ target }) => {
            onChange(slug)
            target.scrollIntoView({ block: 'nearest', inline: 'center' })
          }}
        >
          {label}
        </ToggleButton>
      ))}
    </div>
  )
}

export { RangeSelect, StatusSection }
