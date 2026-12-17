import { MongoMemoryReplSet } from 'mongodb-memory-server-core'
import { resolve } from 'node:path'
import { mkdirSync } from 'node:fs'
mkdirSync('.data', { recursive: true })
export const db = await MongoMemoryReplSet.create({
  binary: { version: '8.0.12' },
  instanceOpts: [{ dbPath: resolve('.data'), port: 27018 }],
  replSet: { count: 1, name: 'rs0', storageEngine: 'wiredTiger' },
})
console.log(db.getUri('taskforge'))
for (const signal of ['SIGINT', 'SIGTERM'])
  process.once(signal, async () => {
    await db.stop({ doCleanup: false })
    process.exit()
  })
