import type { ReactNode } from 'react'
import type { TextFieldProps } from '@heroui/react'
import { FieldError, InputGroup, Label, TextField } from '@heroui/react'

type FormFieldProps = Omit<TextFieldProps, 'children'> & {
  label: string
  errors: string[] | undefined
  placeholder?: string
  prefix?: string
  rows?: number
  suffix?: ReactNode
}

const FormField = ({
  label,
  errors,
  placeholder,
  prefix,
  rows,
  suffix,
  ...props
}: FormFieldProps) => (
  <TextField fullWidth isInvalid={!!errors} {...props}>
    <Label>{label}</Label>
    <InputGroup fullWidth>
      {prefix && <InputGroup.Prefix>{prefix}</InputGroup.Prefix>}
      {rows ? (
        <InputGroup.TextArea placeholder={placeholder} rows={rows} />
      ) : (
        <InputGroup.Input placeholder={placeholder} />
      )}
      {suffix && <InputGroup.Suffix className="pe-0.5">{suffix}</InputGroup.Suffix>}
    </InputGroup>
    <FieldError>{errors?.[0]}</FieldError>
  </TextField>
)

export type { FormFieldProps }
export { FormField }
