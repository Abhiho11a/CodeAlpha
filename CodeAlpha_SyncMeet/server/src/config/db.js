import mongoose from 'mongoose'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { env } from './env.js'
export async function connect() {
  let uri = env.MONGO_URI
  if (!uri) {
    const { MongoMemoryServer } = await import('mongodb-memory-server')
    const dbPath = resolve('.private/db')
    await mkdir(dbPath, { recursive: true })
    const mongo = await MongoMemoryServer.create({
      instance: { dbPath, storageEngine: 'wiredTiger' },
    })
    uri = mongo.getUri('syncmeet')
  }
  // Acknowledge writes only after journaling, including on a standalone server.
  await mongoose.connect(uri, { journal: true })
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()))
}
