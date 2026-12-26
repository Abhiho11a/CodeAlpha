import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { rateLimit } from 'express-rate-limit'
import { z } from 'zod'
import { User, Session } from './models.js'
import { name, email, password, check } from './validators.js'
export async function authenticate(token) {
  let payload
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256'],
    })
  } catch {
    check(false, 401, 'Sign in required')
  }
  const session = await Session.findOne({
    _id: payload.sid,
    userId: payload.sub,
    expiresAt: { $gt: new Date() },
  })
  check(session, 401, 'Session expired')
  const user = await User.findOne({
    _id: session.userId,
    accountStatus: { $ne: 'suspended' },
  })
  check(user, 401, 'Sign in required')
  return { user, sid: session.id, expires: session.expiresAt }
}
export function authRoutes(api, io) {
  const limit = rateLimit({ windowMs: 900000, limit: 40 })
  const options = {
    httpOnly: true,
    sameSite: process.env.CROSS_SITE === 'true' ? 'none' : 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  }
  for (const register of [true, false])
    api.post(
      register ? '/auth/register' : '/auth/login',
      limit,
      async (req, res) => {
        const data = z
          .strictObject(
            register ? { name, email, password } : { email, password },
          )
          .parse(req.body)
        let user
        if (register)
          user = await User.create({
            name: data.name,
            email: data.email,
            passwordHash: await bcrypt.hash(data.password, 12),
          })
        else {
          user = await User.findOne({
            email: data.email,
            accountStatus: { $ne: 'suspended' },
          }).select('+passwordHash')
          check(
            user && (await bcrypt.compare(data.password, user.passwordHash)),
            401,
            'Invalid credentials',
          )
        }
        const session = await Session.create({
          userId: user.id,
          expiresAt: new Date(Date.now() + 28800000),
        })
        res.locals.actor = user.id
        const token = jwt.sign(
          { sid: session.id, sub: user.id },
          process.env.JWT_SECRET,
          { expiresIn: '8h' },
        )
        res
          .cookie('tf', token, { ...options, maxAge: 28800000 })
          .status(register ? 201 : 200)
          .json(await User.findById(user.id))
      },
    )
  api.use(async (req, res, next) => {
    Object.assign(req, await authenticate(req.cookies.tf))
    next()
  })
  api.get('/auth/me', (req, res) => res.json(req.user))
  api.patch('/auth/me', async (req, res) =>
    res.json(
      await User.findByIdAndUpdate(
        req.user.id,
        z
          .strictObject({ name, avatar: z.string().max(4).optional() })
          .parse(req.body),
        { returnDocument: 'after' },
      ),
    ),
  )
  api.post('/auth/logout', async (req, res) => {
    await Session.deleteOne({ _id: req.sid })
    io.in('s:' + req.sid).disconnectSockets()
    res.clearCookie('tf', options).json({ ok: true })
  })
}
