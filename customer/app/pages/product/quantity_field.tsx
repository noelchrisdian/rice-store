import { NumberField } from '@heroui/react'

type QuantityFieldProps = {
  max: number
  onChange: (quantity: number) => void
  value: number
}

const QuantityField = ({ max, onChange, value }: QuantityFieldProps) => (
  <NumberField
    aria-label="Jumlah kemasan"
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
