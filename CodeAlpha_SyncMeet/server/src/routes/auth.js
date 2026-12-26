import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import { User } from '../models/index.js'
import { auth, issue, cookie, profile } from '../middleware/auth.js'
import { check } from '../utils/errors.js'
export const accounts = Router()
const name = z.string().trim().min(1).max(50)
const login = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z
    .string()
    .min(8)
    .refine((v) => Buffer.byteLength(v) <= 72),
})
accounts.use(
  ['/login', '/register'],
  rateLimit({
    windowMs: 60000,
    limit: 20,
    message: { error: 'Too many attempts. Wait one minute.' },
  }),
)
accounts.post('/register', async (req, res) => {
  const { email, password, name: n } = login.extend({ name }).parse(req.body)
  issue(
    res,
    await User.create({
      email,
      name: n,
      passwordHash: await bcrypt.hash(password, 12),
    }),
  )
})
accounts.post('/login', async (req, res) => {
  const { email, password } = login.parse(req.body)
  const u = await User.findOne({ email, accountStatus: { $ne: 'suspended' } })
  check(
    u && (await bcrypt.compare(password, u.passwordHash)),
    401,
    'Invalid email or password',
  )
  issue(res, u)
})
accounts.get('/me', auth, (req, res) => res.json(req.user))
accounts.patch('/me', auth, async (req, res) =>
  res.json(
    profile(
      await User.findByIdAndUpdate(
        req.user.id,
        z
          .object({ name, avatar: z.enum(['iris', 'mint', 'rose']).optional() })
          .parse(req.body),
        { returnDocument: 'after' },
      ),
    ),
  ),
)
accounts.post('/logout', auth, async (req, res) => {
  await User.updateOne({ _id: req.user.id }, { $inc: { version: 1 } })
  req.app
    .get('io')
    ?.in('user:' + req.user.id)
    .disconnectSockets(true)
  res.clearCookie('session', cookie).sendStatus(204)
})
