type Address = {
  _id: string
  label: string
  recipientName: string
  phoneNumber: string
  fullAddress: string
  latitude: number
  longitude: number
  notes?: string
  default: boolean
}

export type { Address }
