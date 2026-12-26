import dotenv from 'dotenv'
import mongoose from 'mongoose'
import { createApp, logger } from './app.js'
dotenv.config({ path: 'server/.env', quiet: true })
const uri = process.env.MONGO_URI || process.env.MONGODB_URI
if (!uri) throw Error('Set MONGO_URI or MONGODB_URI')
await mongoose.connect(uri)
await Promise.all(Object.values(mongoose.models).map((m) => m.init()))
const { server } = createApp()
const port = Number(process.env.PORT || 4083)
server.listen(port, () => logger.info({ port }, 'TaskForge ready'))
