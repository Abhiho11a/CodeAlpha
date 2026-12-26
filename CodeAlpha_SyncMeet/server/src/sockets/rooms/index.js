import { audit } from '../../control.js'
import { Server } from 'socket.io'
import cookieParser from 'cookie-parser'
import { z } from 'zod'
import { origin } from '../../config/env.js'
import { identify } from '../../middleware/auth.js'
import { check, failure } from '../../utils/errors.js'
import { join, leave, serial, member } from '../../services/presence.js'
import { signalling } from '../signalling/index.js'
import { media, presentation } from './media.js'
import { chat } from '../chat/index.js'
import { board } from '../whiteboard/index.js'
export function sockets(http, app) {
  const io = new Server(http, {
    maxHttpBufferSize: 65536,
    pingTimeout: 12000,
    cors: { origin, credentials: true },
    allowRequest: (r, cb) => cb(null, r.headers.origin === origin),
  })
  app.set('io', io)
  io.engine.use(cookieParser())
  io.use(async (s, next) => {
    try {
      s.user = await identify(s.request.cookies.session)
      next()
    } catch {
      next(Error('Sign in again'))
    }
  })
  io.on('connection', (s) => {
    audit('Socket connected', s.user.id)
    s.join('user:' + s.user.id)
    const expiry = setTimeout(
      () => s.disconnect(true),
      s.user.expires - Date.now(),
    )
    let count = 0
    const reset = setInterval(() => (count = 0), 1000)
    s.on('disconnect', () => {
      audit('Socket disconnected', s.user.id, s.room)
      clearTimeout(expiry)
      clearInterval(reset)
      if (s.room) serial(s.room, () => leave(s)).catch(failure)
    })
    function on(event, fn, mode = 'serial') {
      s.on(event, async (data, ack) => {
        const reply =
          typeof ack === 'function'
            ? ack
            : (r) => {
                if (r.error) s.emit('room:error', r)
              }
        try {
          check(++count <= 100, 429, 'Too many events')
          const id = s.room
          const run = () => {
            if (mode !== 'open') check(id && member(id, s.user.id) === s)
            return fn(data, id)
          }
          const result = await (mode === 'serial' ? serial(id, run) : run())
          if (!event.startsWith('webrtc:'))
            audit(event, s.user.id, id || s.room)
          reply({ ok: true, result })
        } catch (e) {
          const [status, error] = failure(e)
          audit(event, s.user.id, s.room, status)
          reply({ status, error })
        }
      })
    }
    on(
      'room:join',
      async (data) => {
        check(!s.joining && !s.room, 409, 'Already joined or joining')
        s.joining = true
        try {
          return await join(s, z.string().length(32).parse(data?.meetingCode))
        } finally {
          s.joining = false
        }
      },
      'open',
    )
    on('room:leave', () => leave(s))
    for (const install of features) install(s, on)
  })
  return io
}

const features = [signalling, media, presentation, chat, board]
