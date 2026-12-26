import { existsSync } from 'node:fs'
import { control } from './control.js'
import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import { rateLimit } from 'express-rate-limit'
import cookieParser from 'cookie-parser'
import { origin, prod } from './config/env.js'
import { check, failure } from './utils/errors.js'
import { accounts } from './routes/auth.js'
import { auth } from './middleware/auth.js'
import { meetings } from './routes/meetings.js'
export const app = express(),
  api = express.Router()
if (prod) {
  app.set('trust proxy', 1)
  app.use((req, res, next) =>
    req.secure ? next() : res.status(403).json({ error: 'HTTPS required' }),
  )
}
app.use(
  helmet({
    crossOriginOpenerPolicy: { policy: 'same-origin' },
    strictTransportSecurity: prod,
  }),
  cors({ origin, credentials: true }),
  cookieParser(),
  express.json({ limit: '32kb' }),
)
control(app, origin)
app.use(
  '/api/v1',
  rateLimit({
    limit: 300,
    windowMs: 60000,
    message: { error: 'Slow down and retry' },
  }),
  (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    if (!['GET', 'HEAD'].includes(req.method))
      check(req.headers.origin === origin, 403, 'Invalid origin')
    next()
  },
  api,
)
api.get('/health', (req, res) => res.json({ ok: true }))
api.use('/auth', accounts)
app.use('/api', (req, res) =>
  res.status(404).json({ error: 'Unknown endpoint' }),
)
app.use((e, req, res, next) => {
  if (res.headersSent) return next(e)
  const [status, error] = failure(e)
  res.status(status).json({ error })
})
api.use('/meetings', auth, meetings)
if (existsSync('client/dist/index.html')) {
  app.use(express.static('client/dist'))
  app.get('/{*path}', (req, res) =>
    res.sendFile('client/dist/index.html', { root: process.cwd() }),
  )
} else {
  app.get('/', (req, res) => res.redirect('/api/v1/health'))
}
