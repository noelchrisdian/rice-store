import type { NextFunction, Response } from 'express'

import type { UserRequest } from '../../shared/types/user.type.ts'
import {
  CreateAddressHelper,
  DeleteAddressHelper,
  GetAddressesHelper,
  SetDefaultAddressHelper,
  UpdateAddressHelper
} from './address.helper.ts'
import { AddressSchema } from './address.schema.ts'
import { ObjectIdSchema } from '../../shared/types/id_schema.type.ts'
import { SendSuccess } from '../../shared/utils/response.utils.ts'
import { ValidationInput } from '../../shared/utils/input_validation.utils.ts'

const GetAddresses = async (req: UserRequest, res: Response, next: NextFunction) => {
  try {
    const addresses = await GetAddressesHelper(req.user!)
    SendSuccess(res, addresses, 'Addresses fetched successfully')
  } catch (error) {
    next(error)
  }
}

const CreateAddress = async (req: UserRequest, res: Response, next: NextFunction) => {
  try {
    const data = await ValidationInput(AddressSchema, req.body)
    const address = await CreateAddressHelper(data, req.user!)
    SendSuccess(res, address, 'Address has been created', 201)
  } catch (error) {
    next(error)
  }
}

const UpdateAddress = async (req: UserRequest, res: Response, next: NextFunction) => {
  try {
    const addressId = await ValidationInput(ObjectIdSchema, req.params.id)
    const data = await ValidationInput(AddressSchema, req.body)
    const address = await UpdateAddressHelper(data, addressId, req.user!)
    SendSuccess(res, address, 'Address has been updated')
  } catch (error) {
    next(error)
  }
}

const SetDefaultAddress = async (req: UserRequest, res: Response, next: NextFunction) => {
  try {
    const addressId = await ValidationInput(ObjectIdSchema, req.params.id)
    const address = await SetDefaultAddressHelper(addressId, req.user!)
    SendSuccess(res, address, 'Default address has been updated')
  } catch (error) {
    next(error)
  }
}

const DeleteAddress = async (req: UserRequest, res: Response, next: NextFunction) => {
  try {
    const addressId = await ValidationInput(ObjectIdSchema, req.params.id)
    const address = await DeleteAddressHelper(addressId, req.user!)
    SendSuccess(res, address, 'Address has been deleted')
  } catch (error) {
    next(error)
  }
}

export { CreateAddress, DeleteAddress, GetAddresses, SetDefaultAddress, UpdateAddress }
