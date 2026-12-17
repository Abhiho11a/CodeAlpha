import mongoose from 'mongoose'
import dotenv from 'dotenv'
import { seed } from './demo.js'
dotenv.config({ path: 'server/.env', quiet: true })
if (process.env.NODE_ENV === 'production') throw Error('Demo only')
if (
  !/^mongodb:\/\/(127\.0\.0\.1|localhost):\d+\/taskforge(?:\?replicaSet=rs0)?$/.test(
    process.env.MONGO_URI || '',
  )
)
  throw Error('Seed requires the local taskforge development database')
await mongoose.connect(process.env.MONGO_URI)
try {
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()))
  await seed(process.env.SEED_PASSWORD)
  console.log(
    'Seeded 6 users, 3 projects, 6 boards and 36 tasks. Sign in as mira@example.test using SEED_PASSWORD.',
  )
} finally {
  await mongoose.disconnect()
}
