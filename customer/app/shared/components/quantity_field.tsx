import { NumberField } from '@heroui/react'

type QuantityFieldProps = {
  label?: string
  max: number
  onChange: (quantity: number) => void
  value: number
}

const QuantityField = ({
  label = 'Jumlah kemasan',
  max,
  onChange,
  value
}: QuantityFieldProps) => (
  <NumberField
    aria-label={label}
    maxValue={max}
    minValue={1}
    onChange={(quantity) => quantity && onChange(quantity)}
    value={value}
  >
    <NumberField.Group>
      <NumberField.DecrementButton aria-label="Kurangi jumlah" />
      <NumberField.Input />
      <NumberField.IncrementButton aria-label="Tambah jumlah" />
    </NumberField.Group>
  </NumberField>
)

export { QuantityField }
