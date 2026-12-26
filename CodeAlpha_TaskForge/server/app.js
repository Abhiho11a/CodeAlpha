import { existsSync } from 'node:fs'
import { control } from './control.js'
import express from 'express'
import http from 'node:http'
import helmet from 'helmet'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import pino from 'pino'
import mongoose from 'mongoose'
import { rateLimit } from 'express-rate-limit'
import { ZodError } from 'zod'
import { authRoutes } from './auth.js'
import { sockets } from './realtime.js'
import { routes } from './routes.js'
import { check } from './validators.js'
export const logger = pino()
export function createApp() {
  check(
    process.env.JWT_SECRET?.length >= 32,
    500,
    'Set JWT_SECRET to 32+ random characters',
  )
  const origin = (process.env.CLIENT_ORIGIN || 'http://localhost:5183').split(
    ',',
  )
  const app = express(),
    server = http.createServer(app),
    io = sockets(server, origin),
    api = express.Router()
  if (process.env.PROXY_HOPS)
    app.set('trust proxy', Number(process.env.PROXY_HOPS))
  app.use(
    helmet(),
    cors({ origin, credentials: true }),
    cookieParser(),
    express.json({ limit: '32kb' }),
  )
  control(app, origin, io)
  app.use('/api/v1', api)
  api.get('/health', (req, res) => {
    const ok = mongoose.connection.readyState === 1
    res.status(ok ? 200 : 503).json({ ok })
  })
  api.use(rateLimit({ windowMs: 60000, limit: 600 }), (req, res, next) => {
    if (req.method !== 'GET')
      check(
        req.get('X-TaskForge') === '1' &&
          (!req.get('Origin') || origin.includes(req.get('Origin'))),
        403,
        'Invalid request origin or header',
      )
    next()
  })
  authRoutes(api, io)
  routes(api, io)
  api.use((req, res) => res.status(404).json({ error: 'Unknown route' }))
  if (!existsSync('client/dist/index.html')) {
    app.get('/', (req, res) => res.redirect('/api/v1/health'))
  } else if (process.env.NODE_ENV === 'production') {
    app.use(express.static('client/dist'))
    app.get('/{*path}', (req, res) =>
      res.sendFile('client/dist/index.html', { root: process.cwd() }),
    )
  }
  app.use((err, req, res, next) => {
    const invalid = err instanceof ZodError
    const status = invalid ? 400 : err.code === 11000 ? 409 : err.status || 500
    if (status >= 500)
      logger.error(
        { name: err.name, code: err.code, route: req.route?.path },
        'Request failed',
      )
    res.status(status).json({
      error: invalid
        ? err.issues.map((i) => i.path.join('.') + ' ' + i.message).join(', ')
        : status >= 500
          ? 'Internal error'
          : err.code === 11000
            ? 'Already exists'
            : err.type
              ? 'Invalid request body'
              : err.message,
    })
  })
  return { app, server, io }
}
