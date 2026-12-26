import { audit } from './control.js'
import { Server } from 'socket.io'
import cookieParser from 'cookie-parser'
import { authenticate } from './auth.js'
import { Member } from './models.js'
import { id } from './validators.js'
export function sockets(server, origin) {
  const io = new Server(server, {
    cors: { origin, credentials: true },
    allowRequest: (req, cb) =>
      cb(null, !req.headers.origin || origin.includes(req.headers.origin)),
  })
  io.engine.use(cookieParser())
  io.use(async (s, next) => {
    try {
      s.data = await authenticate(s.request.cookies.tf)
      next()
    } catch {
      next(new Error('Sign in required'))
    }
  })
  io.on('connection', (s) => {
    const { user, sid, expires } = s.data
    audit('Socket connected', user.id)
    s.on('disconnect', () => audit('Socket disconnected', user.id))
    s.join('u:' + user.id)
    s.join('s:' + sid)
    const timer = setTimeout(
      () => s.disconnect(true),
      Math.max(0, expires - Date.now()),
    )
    s.on('disconnect', () => clearTimeout(timer))
    s.on('project:join', async (projectId, ack) => {
      let ok = false
      try {
        const member = () => Member.exists({ projectId, userId: user.id })
        if (id.safeParse(projectId).success && (await member())) {
          s.join('p:' + projectId)
          ok = !!(await member())
          if (!ok) s.leave('p:' + projectId)
        }
      } catch {
        s.disconnect(true)
      }
      if (typeof ack === 'function') ack(ok)
    })
    s.on('project:leave', (p) => {
      if (id.safeParse(p).success) s.leave('p:' + p)
    })
  })
  return io
}
