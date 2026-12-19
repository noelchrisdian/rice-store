import { model, Schema } from 'mongoose'

const UserSchemaModel = new Schema(
  {
    name: {
      type: String,
      required: true
    },
    phoneNumber: {
      type: String,
      required: true,
      unique: true
    },
    email: {
      type: String,
      required: true,
      unique: true
    },
    password: {
      type: String,
      required: true,
      minlength: 5
    },
    role: {
      type: String,
      enum: ['admin', 'customer'],
      default: 'customer'
    },
    avatar: {
      imageURL: {
        type: String
      },
      imagePublicID: {
        type: String
      }
    },
    address: {
      type: String,
      required: true
    }
  },
  { timestamps: true }
)

UserSchemaModel.set('toJSON', {
  transform: (_doc, ret) => {
    delete (ret as { password?: string }).password
    return ret
  }
})

const UserModel = model('User', UserSchemaModel)

export { UserModel, UserSchemaModel }
