import dotenv from 'dotenv'
import pino from 'pino'
dotenv.config({ path: 'server/.env', quiet: true })
export const env = process.env,
  prod = env.NODE_ENV === 'production',
  origin = env.ORIGIN,
  log = pino()
if (
  !/^[a-f0-9]{64}$/.test(env.FILE_KEY) ||
  !(env.JWT_SECRET?.length >= 32) ||
  env.JWT_SECRET === env.FILE_KEY ||
  !origin
)
  throw Error('Configure keys and origin with npm run setup')
if (prod && (!origin.startsWith('https://') || !env.MONGO_URI))
  throw Error('Production requires HTTPS and MongoDB')
for (const field of ['MAX_MB', 'ROOM_MB', 'RETENTION_HOURS']) {
  if (
    env[field] !== undefined &&
    (!Number.isFinite(+env[field]) || +env[field] <= 0)
  )
    throw Error('Invalid ' + field)
}
if (
  !!env.TURN_URLS !== !!env.TURN_SECRET ||
  (env.RELAY_ONLY === 'true' && !env.TURN_URLS)
)
  throw Error('Configure TURN_URLS and TURN_SECRET together')
