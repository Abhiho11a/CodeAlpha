import './setup.js'
import dotenv from 'dotenv'
import mongoose from 'mongoose'
import { createApp, logger } from './app.js'
import { seed } from './demo.js'
import { User } from './models.js'
import { db } from './local.js'
dotenv.config({ path: 'server/.env', quiet: true })
const port = 4183
process.env.CLIENT_ORIGIN = 'http://127.0.0.1:' + port
process.env.NODE_ENV = 'production'
try {
  await mongoose.connect(db.getUri('taskforge'))
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()))
  if (!(await User.exists({}))) await seed(process.env.SEED_PASSWORD)
  const { server } = createApp()
  server.listen(port, '127.0.0.1', () =>
    logger.info('TaskForge demo at ' + process.env.CLIENT_ORIGIN),
  )
} catch (err) {
  await mongoose.disconnect()
  await db.stop({ doCleanup: false })
  throw err
}
