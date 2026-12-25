import { it, expect, beforeAll, afterAll, vi } from 'vitest'
import { MongoMemoryServer } from 'mongodb-memory-server'
import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import request from 'supertest'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'
import { app } from '../src/app.js'
import { origin } from '../src/config/env.js'
import { User, Meeting } from '../src/models/index.js'
import { issue } from '../src/middleware/auth.js'
import { sockets } from '../src/sockets/rooms/index.js'
import { io } from 'socket.io-client'
let mongo, server, s, ws, cookie, user
const identity = {
  name: '  Sky North ',
  email: randomUUID() + '@example.test',
  password: randomUUID(),
}
function call(method, path, data, session = cookie) {
  const agent=request(server)
  const r = agent[method]('/api/v1' + path)
    .set('Origin', origin)
  if (session) r.set('Cookie', session)
  return data === undefined ? r : r.send(data)
}
beforeAll(async () => {
  mongo = await MongoMemoryServer.create()
  const uri = mongo.getUri('syncmeet_qa_contract')
  if (!uri.startsWith('mongodb://127.0.0.1:'))
    throw Error('Only self-created local databases')
  await mongoose.connect(uri)
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()))
  server = createServer(app)
  ws = sockets(server, app)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
})
afterAll(async () => {
  s?.close()
  await ws?.close()
  await mongoose.disconnect()
  await mongo?.stop()
})
it('A01 racing registrations create one normalized hashed identity', async () => {
  const responses = await Promise.all(
    [identity, { ...identity, email: identity.email.toUpperCase() }].map((d) =>
      call('post', '/auth/register', d),
    ),
  )
  expect(responses.map((r) => r.status).sort()).toEqual([200, 409])
  const ok = responses.find((r) => r.status === 200)
  const header = ok.headers['set-cookie'][0]
  expect(header.includes('HttpOnly') && header.includes('SameSite=Lax')).toBe(
    true,
  )
  cookie = header.split(';')[0]
  expect(await User.countDocuments()).toBe(1)
  user = await User.findOne()
  expect(user.name).toBe('Sky North')
  expect(await bcrypt.compare(identity.password, user.passwordHash)).toBe(true)
  expect(ok.body).not.toHaveProperty('passwordHash')
  expect((await call('get', '/health')).body.ok).toBe(true)
  expect((await call('get', '/auth/me')).body.email).toBe(identity.email)
  expect(
    (await call('patch', '/auth/me', { name: 'Ã‰loÃ¯se', avatar: 'mint' })).body
      .name,
  ).toBe('Ã‰loÃ¯se')
  expect((await User.findById(user.id)).avatar).toBe('mint')
})
it('A02 sessions, validation, response headers and boundaries', async () => {
  let old
  vi.useFakeTimers({ toFake: ['Date'] })
  try {
    vi.setSystemTime(Date.now() - 9 * 3600000)
    issue(
      {
        cookie(k, v) {
          old = k + '=' + v
          return { json() {} }
        },
      },
      user,
    )
  } finally {
    vi.useRealTimers()
  }
  await call('get', '/auth/me', undefined, old).expect(401)
  await call('get', '/auth/me', undefined, 'session=invalid').expect(401)
  for (const body of [
    {},
    { name: ' ' },
    { name: 'n'.repeat(51) },
    { name: -1 },
  ])
    await call('patch', '/auth/me', body).expect(400)
  for (const body of [
    {},
    { ...identity, password: 'short' },
    { ...identity, email: 'no' },
    { ...identity, password: 'ðŸ™‚'.repeat(20) },
  ])
    await call('post', '/auth/register', body).expect(400)
  await call('post', '/auth/login', {
    ...identity,
    email: 'missing@example.test',
  }).expect(401)
  await call('post', '/auth/login', {
    ...identity,
    password: 'incorrect',
  }).expect(401)
  await call('post', '/auth/login', identity).expect(200)
  for (const title of [0, -1, null, 't'.repeat(81)])
    await call('post', '/meetings', { title }).expect(400)
  await call('post', '/meetings', { title: 't'.repeat(33000) }).expect(413)
  await call('post', '/meetings').type('json').send('{').expect(400)
  expect(await Meeting.countDocuments()).toBe(0)
  const r = await call('get', '/meetings/me')
  expect(r.headers['x-content-type-options']).toBe('nosniff')
  expect(r.headers['cache-control']).toBe('no-store')
  expect(r.headers['access-control-allow-origin']).toBe(origin)
})
it('A03 all protected REST handlers require authentication and validate IDs', async () => {
  const id = '0'.repeat(24)
  const routes = [
    'GET /auth/me',
    'PATCH /auth/me',
    'POST /auth/logout',
    'POST /meetings',
    'GET /meetings/me',
    'GET /meetings/code/no',
    ...[
      'POST join',
      'POST leave',
      'POST end',
      'PATCH settings',
      'GET participants',
      'POST participants/' + id + '/remove',
      'GET messages',
      'GET whiteboard',
      'GET ice-config',
      'POST files',
      'GET files',
      'GET files/' + id + '/download',
      'DELETE files/' + id,
    ].map((x) => x.replace(' ', ' /meetings/' + id + '/')),
  ]
  expect(routes).toHaveLength(19)
  for (const item of routes) {
    const [verb, path] = item.toLowerCase().split(' ')
    const denied = await call(verb, path, undefined, null).expect(401)
    expect(Object.keys(denied.body)).toEqual(['error'])
    if (path.includes(id))
      await call(verb, path.replace(id, 'invalid')).expect(400)
  }
})
it('A04 room preflight, live seat, persistence and API history agree', async () => {
  const m = (
    await call('post', '/meetings', { title: 'T'.repeat(80) }).expect(201)
  ).body
  const path = '/meetings/' + m._id
  expect(m.capacity).toBe(4)
  expect(m.status).toBe('created')
  await call('post', path + '/join', {}).expect(400)
  await call('post', path + '/join', { meetingCode: m.meetingCode }).expect(200)
  await call('get', path + '/participants').expect(403)
  s = io('http://127.0.0.1:' + server.address().port, {
    extraHeaders: { Origin: origin, Cookie: cookie },
  })
  await once(s, 'connect')
  expect(
    (
      await s
        .timeout(4000)
        .emitWithAck('room:join', { meetingCode: m.meetingCode })
    ).ok,
  ).toBe(true)
  expect((await call('get', path + '/participants')).body).toHaveLength(1)
  expect(
    Array.isArray((await call('get', path + '/ice-config')).body.iceServers),
  ).toBe(true)
  expect((await call('get', path + '/files')).body).toEqual([])
  expect((await call('get', path + '/messages')).body).toEqual([])
  await call('post', path + '/files', {}).expect(400)
  await call('get', path + '/files/' + '0'.repeat(24) + '/download').expect(404)
  await call('patch', path + '/settings', { isLocked: 1 }).expect(400)
  await call('post', path + '/leave', {}).expect(204)
  await call('post', path + '/leave', {}).expect(204)
  await call('post', path + '/end', {}).expect(200)
  await call('post', path + '/end', {}).expect(410)
  const [row] = (await call('get', '/meetings/me')).body
  expect(row.participantCount).toBe(
    await mongoose.connection.db.collection('participants').countDocuments(),
  )
  expect(row.hostId).toBe(user.id)
  expect(row.hostName).toBe('Ã‰loÃ¯se')
  expect((await Meeting.findById(m._id)).status).toBe('ended')
  await call('post', '/auth/logout', {}).expect(204)
  await call('get', '/auth/me').expect(401)
})
it('A06 duplicate intents are atomic and independent titles remain valid', async () => {
  const body = { clientRequestId: randomUUID(), title: 'Launch' }
  const fresh = await call('post', '/auth/login', identity).expect(200)
  const session = fresh.headers['set-cookie'][0].split(';')[0]
  const create = (data) => call('post', '/meetings', data, session)
  const pair = await Promise.all([create(body), create(body)])
  expect(pair.map((r) => r.status).sort()).toEqual([200, 201])
  expect(pair[0].body._id).toBe(pair[1].body._id)
  await create({ ...body, title: 'Different' }).expect(409)
  await create({ ...body, clientRequestId: randomUUID() }).expect(201)
  expect(await Meeting.countDocuments({ title: body.title })).toBe(2)
})
it('A05 configured auth limit returns 429 on repeated empty test forms', async () => {
  let status
  for (let i = 0; i < 21 && status !== 429; i++) {
    status = (await call('post', '/auth/register', {})).status
    expect([400, 429]).toContain(status)
  }
  expect(status).toBe(429)
})
