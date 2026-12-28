import type { ReactNode } from 'react'
import type { TextFieldProps } from '@heroui/react'
import { FieldError, InputGroup, Label, TextField } from '@heroui/react'

type FormFieldProps = Omit<TextFieldProps, 'children'> & {
  label: string
  errors: string[] | undefined
  placeholder?: string
  prefix?: string
  suffix?: ReactNode
}

const FormField = ({ label, errors, placeholder, prefix, suffix, ...props }: FormFieldProps) => (
  <TextField fullWidth isInvalid={!!errors} {...props}>
    <Label>{label}</Label>
    <InputGroup fullWidth>
      {prefix && <InputGroup.Prefix>{prefix}</InputGroup.Prefix>}
      <InputGroup.Input placeholder={placeholder} />
      {suffix && <InputGroup.Suffix className="pe-0.5">{suffix}</InputGroup.Suffix>}
    </InputGroup>
    <FieldError>{errors?.[0]}</FieldError>
  </TextField>
)

export type { FormFieldProps }
export { FormField }
