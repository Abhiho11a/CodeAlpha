import jwt from 'jsonwebtoken'
import { User } from '../models/index.js'
import { env, prod } from '../config/env.js'
import { check } from '../utils/errors.js'
export const cookie = {
  httpOnly: true,
  sameSite: env.CROSS_SITE === 'true' ? 'none' : 'lax',
  secure: prod,
  path: '/',
}
export const profile = (u) => ({
  id: String(u._id),
  email: u.email,
  name: u.name,
  avatar: u.avatar,
})
export function issue(res, u) {
  res.locals.actor = u.id
  res
    .cookie(
      'session',
      jwt.sign({ sub: String(u._id), v: u.version }, env.JWT_SECRET, {
        expiresIn: '8h',
      }),
      { ...cookie, maxAge: 28800000 },
    )
    .json(profile(u))
}
export async function identify(token) {
  let data
  try {
    data = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] })
  } catch {
    check(false, 401, 'Sign in to continue')
  }
  const user = check(
    await User.findOne({
      _id: data.sub,
      version: data.v,
      accountStatus: { $ne: 'suspended' },
    }),
    401,
    'Session expired',
  )
  return { ...profile(user), expires: data.exp * 1000 }
}
export async function auth(req, res, next) {
  req.user = await identify(req.cookies.session)
  next()
}
