import { createServer } from 'node:http'
import { app } from './app.js'
import { connect } from './config/db.js'
import { env, log } from './config/env.js'
import { sockets } from './sockets/rooms/index.js'
import { cleanup } from './controllers/files.js'
await connect()
const http = createServer(app)
sockets(http, app)
http.listen(Number(env.PORT) || 4094, () => log.info('SyncMeet ready'))
cleanup()
setInterval(cleanup, 600000).unref()
