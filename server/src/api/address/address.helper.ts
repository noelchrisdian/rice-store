import mongoose from 'mongoose'

import type { AddressDocument, AddressRequest, AddressWithFee } from './address.type.ts'
import type { UserAuthentication } from '../../shared/types/user.type.ts'
import { AddressModel as Addresses } from './address.model.ts'
import { CalculateShippingFee, CalculateStoreDistance, FindOwnAddress } from './address.utils.ts'
import { ErrorResponse } from '../../shared/error/error_response.ts'
import { STORE } from '../../core/config.ts'
import { UserModel as Users } from '../users/user.model.ts'

const GetAddressesHelper = async (user: UserAuthentication): Promise<AddressWithFee[]> => {
  const addresses = await Addresses.find({ user: user.id })
    .select('-__v')
    .sort({ default: -1, createdAt: -1 })
    .lean()

  return addresses.map((address) => {
    const distance = CalculateStoreDistance(address.latitude, address.longitude)
    return { ...address, distance, fee: CalculateShippingFee(distance) }
  })
}

const CreateAddressHelper = async (
  data: AddressRequest,
  user: UserAuthentication
): Promise<AddressDocument> => {
  if (CalculateStoreDistance(data.latitude, data.longitude) > STORE.DELIVERY_RADIUS_KM)
    throw new ErrorResponse(400, 'ADDRESS OUTSIDE DELIVERY AREA')

  const session = await mongoose.startSession()
  try {
    return await session.withTransaction(async () => {
      const owner = await Users.updateOne(
        { _id: user.id },
        { $set: { updatedAt: new Date() } },
        { session }
      )
      if (owner.matchedCount === 0) throw new ErrorResponse(404, 'USER NOT FOUND')

      const count = await Addresses.countDocuments({ user: user.id }).session(session)
      if (count >= 10) throw new ErrorResponse(400, 'ADDRESS LIMIT REACHED')

      const [address] = await Addresses.create([{ ...data, user: user.id, default: count === 0 }], {
        session
      })
      if (!address) throw new ErrorResponse(500, 'FAILED TO CREATE ADDRESS')

      return address
    })
  } finally {
    await session.endSession()
  }
}

const UpdateAddressHelper = async (
  data: AddressRequest,
  id: string,
  user: UserAuthentication
): Promise<AddressDocument> => {
  await FindOwnAddress(id, user)
  if (CalculateStoreDistance(data.latitude, data.longitude) > STORE.DELIVERY_RADIUS_KM)
    throw new ErrorResponse(400, 'ADDRESS OUTSIDE DELIVERY AREA')

  const address = await Addresses.findOneAndUpdate(
    { _id: id, user: user.id },
    { $set: data },
    { new: true }
  )
  if (!address) throw new ErrorResponse(404, 'ADDRESS NOT FOUND')
  return address
}

const SetDefaultAddressHelper = async (
  id: string,
  user: UserAuthentication
): Promise<AddressDocument> => {
  const session = await mongoose.startSession()
  try {
    return await session.withTransaction(async () => {
      const address = await FindOwnAddress(id, user, session)
      if (address.default) return address

      await Addresses.updateOne(
        { user: user.id, default: true },
        { $set: { default: false } },
        { session }
      )
      address.default = true
      await address.save({ session })

      return address
    })
  } finally {
    await session.endSession()
  }
}

const DeleteAddressHelper = async (
  id: string,
  user: UserAuthentication
): Promise<AddressDocument> => {
  const session = await mongoose.startSession()
  try {
    return await session.withTransaction(async () => {
      const owner = await Users.updateOne(
        { _id: user.id },
        { $set: { updatedAt: new Date() } },
        { session }
      )
      if (owner.matchedCount === 0) throw new ErrorResponse(404, 'USER NOT FOUND')

      const address = await FindOwnAddress(id, user, session)
      await address.deleteOne({ session })

      if (address.default)
        await Addresses.findOneAndUpdate(
          { user: user.id },
          { $set: { default: true } },
          { sort: { createdAt: -1 }, session }
        )

      return address
    })
  } finally {
    await session.endSession()
  }
}

export {
  CreateAddressHelper,
  DeleteAddressHelper,
  GetAddressesHelper,
  SetDefaultAddressHelper,
  UpdateAddressHelper
}
