import 'dotenv/config'

const AVATAR = {
  DEFAULT_URL: process.env.DEFAULT_AVATAR_URL,
  DEFAULT_PUBLIC_ID: process.env.DEFAULT_AVATAR_PUBLIC_ID
}

const CLOUDINARY_CONFIG = {
  CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
  API_KEY: process.env.CLOUDINARY_API_KEY,
  API_SECRET: process.env.CLOUDINARY_API_SECRET
}

const MIDTRANS_CONFIG = {
  CLIENT_URL: process.env.CLIENT_URL,
  SERVER_KEY: process.env.MIDTRANS_SERVER_KEY ?? '',
  CLIENT_KEY: process.env.MIDTRANS_CLIENT_KEY ?? ''
}

const DB_URL = process.env.DB_URL
const JWT_SECRET = process.env.JWT_SECRET
const NODE_ENV = process.env.NODE_ENV
const PORT = process.env.PORT || 3000
const CLIENT_ORIGIN =
  NODE_ENV === 'production' ? 'https://tokoberasad.up.railway.app' : 'http://localhost:5173'

const DUMMY_HASH = '$2b$12$7aiXgrcxip1Cd79LiTlT0ev6Sowusxw2uKy7t82w739vflEmtbLQa'

const STORE = { LATITUDE: -7.505165, LONGITUDE: 110.207374, DELIVERY_RADIUS_KM: 10 }

export {
  AVATAR,
  CLIENT_ORIGIN,
  CLOUDINARY_CONFIG,
  DB_URL,
  DUMMY_HASH,
  JWT_SECRET,
  MIDTRANS_CONFIG,
  NODE_ENV,
  PORT,
  STORE
}
