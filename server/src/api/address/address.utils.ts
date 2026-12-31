import type { ClientSession } from 'mongoose'

import type { AddressDocument } from './address.type.ts'
import type { UserAuthentication } from '../../shared/types/user.type.ts'
import { AddressModel as Addresses } from './address.model.ts'
import { ErrorResponse } from '../../shared/error/error_response.ts'
import { STORE } from '../../core/config.ts'

const CalculateStoreDistance = (latitude: number, longitude: number): number => {
  const radians = Math.PI / 180
  const haversine =
    Math.sin(((latitude - STORE.LATITUDE) * radians) / 2) ** 2 +
    Math.cos(STORE.LATITUDE * radians) *
      Math.cos(latitude * radians) *
      Math.sin(((longitude - STORE.LONGITUDE) * radians) / 2) ** 2
      
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(haversine)))
}

const CalculateShippingFee = (distance: number): number =>
  Math.max(5_000, Math.ceil(Math.round(distance * 10) / 10) * 2_000)

const FindOwnAddress = async (
  id: string,
  user: UserAuthentication,
  session?: ClientSession
): Promise<AddressDocument> => {
  const address = await Addresses.findById(id).session(session ?? null)
  if (!address) throw new ErrorResponse(404, 'ADDRESS NOT FOUND')
  if (String(address.user) !== user.id) throw new ErrorResponse(403, 'USER NOT AUTHORIZED')

  return address
}

export { CalculateShippingFee, CalculateStoreDistance, FindOwnAddress }
