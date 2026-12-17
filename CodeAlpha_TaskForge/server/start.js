import dotenv from 'dotenv'
import mongoose from 'mongoose'
import { createApp, logger } from './app.js'
dotenv.config({ path: 'server/.env', quiet: true })
await mongoose.connect(process.env.MONGO_URI)
await Promise.all(Object.values(mongoose.models).map((m) => m.init()))
const { server } = createApp()
const port = Number(process.env.PORT || 4083)
server.listen(port, () => logger.info({ port }, 'TaskForge ready'))
