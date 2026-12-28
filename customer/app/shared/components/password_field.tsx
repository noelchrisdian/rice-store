import { Button } from '@heroui/react'
import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'

import type { FormFieldProps } from './form_field'
import { FormField } from './form_field'

const PasswordField = (props: FormFieldProps) => {
  const [visible, setVisible] = useState(false)

  return (
    <FormField
      {...props}
      suffix={
        <Button
          aria-label={visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
          className="size-11 text-muted [&_svg]:size-5"
          isIconOnly
          onPress={() => setVisible(!visible)}
          variant="ghost"
        >
          {visible ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
        </Button>
      }
      type={visible ? 'text' : 'password'}
    />
  )
}

export { PasswordField }
