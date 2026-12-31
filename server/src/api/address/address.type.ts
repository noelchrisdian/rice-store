import type { HydratedDocument, InferSchemaType } from 'mongoose'
import { z } from 'zod'

import type { AddressSchemaModel } from './address.model.ts'
import { AddressSchema } from './address.schema.ts'

type Address = InferSchemaType<typeof AddressSchemaModel>
type AddressDocument = HydratedDocument<Address>

type AddressWithFee = Address & { distance: number; fee: number }

type AddressRequest = z.infer<typeof AddressSchema>

export type { Address, AddressDocument, AddressRequest, AddressWithFee }
