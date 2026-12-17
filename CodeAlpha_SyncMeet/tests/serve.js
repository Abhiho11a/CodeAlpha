import '../server/src/config/env.js'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { randomBytes } from 'node:crypto'
Object.assign(process.env, {
  S3_BUCKET: '',
  FILE_KEY: randomBytes(32).toString('hex'),
  JWT_SECRET: randomBytes(32).toString('hex'),
})
const db = await MongoMemoryServer.create()
process.env.MONGO_URI = db.getUri()
await import('../server/src/index.js')
