// One-time repair for X-01: hashes passwords that are stored as plain text.
// Dry run by default. Writes only with --apply. Prints counts only.
import mongoose from 'mongoose'
import { genSalt, hash } from 'bcrypt'

import { DB_URL } from '../core/config.ts'
import { UserModel as Users } from '../api/users/user.model.ts'

const BCRYPT_HASH = /^\$2[aby]\$\d{2}\$.{53}$/

const RepairPasswords = async (apply: boolean) => {
  const users = await Users.find({ password: { $not: BCRYPT_HASH } })
    .select('password')
    .lean()

  let repaired = 0
  if (apply) {
    for (const user of users) {
      const hashed = await hash(user.password, await genSalt(12))
      // The filter makes a second run, or a concurrent sign-up edit, harmless
      const result = await Users.updateOne(
        { _id: user._id, password: user.password },
        { $set: { password: hashed } }
      )
      repaired += result.modifiedCount
    }
  }

  console.log(`Users with a non-bcrypt password: ${users.length}`)
  console.log(apply ? `Repaired: ${repaired}` : 'Dry run. Pass --apply to write.')
}

// autoIndex would build indexes even in a dry run
await mongoose.connect(DB_URL!, { autoIndex: false })
try {
  await RepairPasswords(process.argv.includes('--apply'))
} finally {
  await mongoose.disconnect()
}
