import jwt from 'jsonwebtoken'
import { compare, genSalt, hash } from 'bcrypt'
import { v2 as cloudinary } from 'cloudinary'
import type { UploadApiResponse } from 'cloudinary'

import type {
  SignInRequest,
  SignInResponse,
  SignUpRequest,
  UpdatePasswordRequest,
  UpdateUserRequest,
  UserDocument
} from '../user.type.ts'
import type { UserAuthentication } from '../../../shared/types/user.type.ts'
import { AVATAR, DUMMY_HASH, JWT_SECRET } from '../../../core/config.ts'
import { CloudinaryUploader } from '../../../shared/service/multer.service.ts'
import { ErrorResponse } from '../../../shared/error/error_response.ts'
import { LogError } from '../../../shared/service/error_log.service.ts'
import { UserModel as Users } from '../user.model.ts'

const SignInHelper = async (data: SignInRequest): Promise<SignInResponse> => {
  const { phoneNumber, password } = data
  if (!phoneNumber || !password) {
    throw new ErrorResponse(400, 'PLEASE PROVIDE PHONE NUMBER AND PASSWORD')
  }

  const user = await Users.findOne({ phoneNumber })
  const passwordMatch = await compare(password, user?.password ?? DUMMY_HASH)
  if (!user || !passwordMatch) {
    throw new ErrorResponse(401, 'INCORRECT PHONE NUMBER OR PASSWORD')
  }

  const token = jwt.sign(
    {
      id: user._id,
      role: user.role
    },
    JWT_SECRET!,
    { expiresIn: '6h' }
  )

  return {
    token,
    user
  }
}

const SignUpHelper = async (
  data: SignUpRequest,
  file?: Express.Multer.File
): Promise<UserDocument> => {
  let uploadImage: UploadApiResponse | undefined

  try {
    const check = await Users.findOne({
      $or: [{ phoneNumber: data.phoneNumber }, { email: data.email }]
    })
    if (check) {
      if (check.email === data.email) {
        throw new ErrorResponse(400, 'EMAIL EXISTED')
      }

      if (check.phoneNumber === data.phoneNumber) {
        throw new ErrorResponse(400, 'PHONE NUMBER EXISTED')
      }
    }

    if (data.password !== data.confirmPassword) throw new ErrorResponse(400, 'PASSWORD NOT MATCH')
    const salt = await genSalt(12)
    const hashedPassword = await hash(data.password, salt)

    if (file) {
      uploadImage = await CloudinaryUploader(file.buffer, 'avatar')
    }

    return await Users.create({
      name: data.name,
      phoneNumber: data.phoneNumber,
      email: data.email,
      password: hashedPassword,
      role: 'customer',
      avatar: {
        imageURL: uploadImage?.secure_url || AVATAR.DEFAULT_URL,
        imagePublicID: uploadImage?.public_id || AVATAR.DEFAULT_PUBLIC_ID
      }
    })
  } catch (error) {
    if (uploadImage?.public_id) {
      await cloudinary.uploader
        .destroy(uploadImage.public_id)
        .catch((error) =>
          LogError(error, { source: 'IMAGE DELETION', reference: uploadImage?.public_id })
        )
    }
    throw error
  }
}

const UpdatePasswordHelper = async (
  data: UpdatePasswordRequest,
  reqUser: UserAuthentication
): Promise<void> => {
  const user = await Users.findOne({ _id: reqUser.id })
  if (!user) throw new ErrorResponse(404, 'USER NOT FOUND')

  if (data.password !== data.confirmPassword) throw new ErrorResponse(400, 'PASSWORD NOT MATCH')
  if (!(await compare(data.currentPassword, user.password))) {
    throw new ErrorResponse(403, 'CURRENT PASSWORD INCORRECT')
  }

  user.password = await hash(data.password, await genSalt(12))
  await user.save()
}

const UpdateUserHelper = async (
  data: UpdateUserRequest,
  reqUser: UserAuthentication,
  file?: Express.Multer.File
): Promise<UserDocument> => {
  let uploadImage: UploadApiResponse | undefined

  try {
    const user = await Users.findOne({ _id: reqUser.id })
    if (!user) throw new ErrorResponse(404, 'USER NOT FOUND')

    if (
      (data.email !== user.email || data.phoneNumber !== user.phoneNumber) &&
      !(await compare(data.currentPassword ?? '', user.password))
    ) {
      throw new ErrorResponse(403, 'CURRENT PASSWORD INCORRECT')
    }

    if (data.email && data.email !== user.email) {
      const exist = await Users.findOne({ email: data.email, _id: { $ne: user._id } })
      if (exist) throw new ErrorResponse(400, 'EMAIL EXISTED')
    }

    if (data.phoneNumber && data.phoneNumber !== user.phoneNumber) {
      const exist = await Users.findOne({
        phoneNumber: data.phoneNumber,
        _id: { $ne: user._id }
      })
      if (exist) throw new ErrorResponse(400, 'PHONE NUMBER EXISTED')
    }

    if (data.name) user.name = data.name
    if (data.phoneNumber) user.phoneNumber = data.phoneNumber
    if (data.email) user.email = data.email

    const oldPublicID = user.avatar?.imagePublicID
    if (file) {
      uploadImage = await CloudinaryUploader(file.buffer, 'avatar')
      user.avatar = {
        imageURL: uploadImage.secure_url,
        imagePublicID: uploadImage.public_id
      }
    }

    await user.save()
    if (file && oldPublicID && oldPublicID !== AVATAR.DEFAULT_PUBLIC_ID) {
      await cloudinary.uploader
        .destroy(oldPublicID)
        .catch((error) => LogError(error, { source: 'IMAGE DELETION', reference: oldPublicID }))
    }

    return user
  } catch (error) {
    if (uploadImage?.public_id) {
      await cloudinary.uploader
        .destroy(uploadImage.public_id)
        .catch((error) =>
          LogError(error, { source: 'IMAGE DELETION', reference: uploadImage?.public_id })
        )
    }
    throw error
  }
}

export { SignInHelper, SignUpHelper, UpdatePasswordHelper, UpdateUserHelper }
