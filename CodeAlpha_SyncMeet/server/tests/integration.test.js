import { beforeAll, afterAll, it, expect } from 'vitest'
import { MongoMemoryServer } from 'mongodb-memory-server'
import mongoose from 'mongoose'
import request from 'supertest'
import { app } from '../src/app.js'
import { origin } from '../src/config/env.js'
import { createServer } from 'node:http'
import { io } from 'socket.io-client'
import { sockets } from '../src/sockets/rooms/index.js'
import { once } from 'node:events'
import { SharedFile } from '../src/controllers/files.js'
import { readFile } from 'node:fs/promises'
import { validate } from '../src/validators/files.js'
const http = createServer(app)
let db
beforeAll(async () => {
  db = await MongoMemoryServer.create()
  await mongoose.connect(db.getUri())
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()))
  http.listen(0)
})
afterAll(async () => {
  await Promise.all(
    clients.filter((c) => c.connected).map((c) => emit(c, 'room:leave')),
  )
  clients.forEach((c) => c.close())
  server.close()
  await mongoose.disconnect()
  await db?.stop()
})
const base = '/api/v1'
function call(path, body, cookie, method = body ? 'post' : 'get') {
  const agent = request(http)
  const r = agent[method](base + path).set('Origin', origin)
  if (cookie) r.set('Cookie', cookie)
  return body ? r.send(body) : r
}
const credentials = (i) => ({
  name: 'Sam ' + i,
  email: 'sam' + i + '@example.org',
  password: 'syncTest123',
})
const users = []
async function register(i) {
  const r = await call('/auth/register', credentials(i)).expect(200)
  return (users[i] = {
    ...r.body,
    cookie: r.headers['set-cookie'][0].split(';')[0],
  })
}
it('protects accounts and validates credentials', async () => {
  await call('/auth/me').expect(401)
  const u = await register(0)
  expect((await call('/auth/me', null, u.cookie)).body.id).toBe(u.id)
  await call('/auth/login', {
    ...credentials(0),
    password: 'incorrect',
  }).expect(401)
  await call('/auth/login', credentials(0)).expect(200)
})
const server = sockets(http, app),
  clients = []

function client(u) {
  const c = io('http://127.0.0.1:' + http.address().port, {
    extraHeaders: { Origin: origin, Cookie: u?.cookie || '' },
    reconnection: false,
  })
  clients.push(c)
  return c
}
const emit = (s, e, d = {}) => s.timeout(5000).emitWithAck(e, d)
let room, path, peers, outsider
it('authenticates sockets and serializes five concurrent admissions', async () => {
  await once(client(), 'connect_error')
  await Promise.all([1, 2, 3, 4].map(register))
  room = (
    await call('/meetings', { title: 'Team' }, users[0].cookie).expect(201)
  ).body
  path = '/meetings/' + room._id
  await call('/meetings/code/unknown', null, users[0].cookie).expect(404)
  const all = users.map(client)
  await Promise.all(all.map((s) => once(s, 'connect')))
  expect(
    (await emit(all[0], 'room:join', { meetingCode: 'a'.repeat(32) })).status,
  ).toBe(404)
  await emit(all[0], 'room:join', room)
  const results = await Promise.all(
    all.slice(1).map((s) => emit(s, 'room:join', room)),
  )
  peers = all.filter((s, i) => !i || results[i - 1].ok)
  outsider = all.findIndex((s) => !peers.includes(s))
  expect(peers.length).toBe(4)
  expect((await emit(all[0], 'room:join', room)).status).toBe(409)
})
it('unicasts offers answers and candidates and isolates rooms', async () => {
  const other = clients[outsider + 1]
  const second = (await call('/meetings', {}, users[outsider].cookie)).body
  await emit(other, 'room:join', second)
  for (const kind of ['offer', 'answer', 'ice-candidate']) {
    const [a, b] = kind === 'answer' ? [peers[1], peers[0]] : peers
    const e = 'webrtc:' + kind,
      value =
        kind === 'ice-candidate'
          ? { candidate: 'candidate', sdpMid: '0', sdpMLineIndex: 0 }
          : { type: kind, sdp: 'test' }
    const received = once(b, e)
    expect((await emit(a, e, { to: b.id, value })).ok).toBe(true)
    expect((await received)[0]).toEqual({ from: a.id, value })
    expect((await emit(a, e, { to: other.id, value })).status).toBe(403)
  }
})
it('persists chat once and authorizes history', async () => {
  const data = { content: 'hello', clientMessageId: crypto.randomUUID() }
  const received = once(peers[1], 'chat:message')
  await emit(peers[0], 'chat:send', data)
  await emit(peers[0], 'chat:send', data)
  expect((await received)[0].name).toBe('Sam 0')
  expect(
    (await call(path + '/messages', null, users[0].cookie)).body.length,
  ).toBe(1)
  await call(path + '/messages', null, users[outsider].cookie).expect(403)
})
it('validates files and stores only ciphertext', async () => {
  process.env.STORAGE_DIR = '.private/test'
  const upload = (data, name) =>
    call(path + '/files', null, users[0].cookie, 'post').attach(
      'file',
      data,
      name,
    )
  const data = Buffer.from('private meeting notes')
  const r = await upload(data, 'notes.txt').expect(201)
  expect(r.body.storageKey).toBeUndefined()
  const f = await SharedFile.findById(r.body._id)
  expect((await readFile('.private/test/' + f.storageKey)).equals(data)).toBe(
    false,
  )
  const url = path + '/files/' + f.id
  await call(url + '/download', null, users[outsider].cookie).expect(403)
  const guest = users[clients.indexOf(peers[1]) - 1]
  expect(
    (await call(url + '/download', null, guest.cookie).expect(200)).body,
  ).toEqual(data)
  await upload(data, 'bad.png').expect(415)
  await upload(Buffer.alloc(10485761), 'large.txt').expect(400)
  expect(() => validate({ size: 1, originalname: '../secret.txt' })).toThrow()
  await call(url, null, users[0].cookie, 'delete').expect(204)
})
it('orders board updates, deduplicates, recovers snapshots and rejects stale writes', async () => {
  const op = {
    operationId: crypto.randomUUID(),
    type: 'pen',
    points: [
      [0, 0],
      [1, 1],
    ],
    epoch: 0,
  }
  const event = 'whiteboard:operation',
    received = once(peers[1], event + '-accepted')
  const replies = await Promise.all([
    emit(peers[0], event, op),
    emit(peers[1], event, { ...op, operationId: crypto.randomUUID() }),
  ])
  expect(replies.map((r) => r.result.revision).sort()).toEqual([1, 2])
  expect((await received)[0].revision).toBe(1)
  expect((await emit(peers[0], event, op)).status).toBe(409)
  expect(
    (await emit(peers[2], 'whiteboard:snapshot')).result.objects.length,
  ).toBe(2)
  const clear = { type: 'clear', operationId: crypto.randomUUID(), epoch: 0 }
  expect((await emit(peers[1], event, clear)).status).toBe(403)
  expect((await emit(peers[0], event, clear)).result.revision).toBe(3)
  expect((await emit(peers[1], event, op)).status).toBe(409)
  expect(
    (await call(path + '/whiteboard', null, users[0].cookie)).body.objects,
  ).toEqual([])
  await call(path + '/whiteboard', null, users[outsider].cookie).expect(403)
})
it('enforces locking, removal, reconnect snapshots, disconnect and ending', async () => {
  const cookie = users[0].cookie
  const guest = peers[1],
    user = users[clients.indexOf(guest) - 1]
  await call(path + '/end', {}, user.cookie).expect(403)
  await call(path + '/settings', { isLocked: true }, cookie, 'patch').expect(
    200,
  )
  const url = '/meetings/code/' + room.meetingCode
  await call(url, null, user.cookie).expect(423)
  await call(path + '/settings', { isLocked: false }, cookie, 'patch').expect(
    200,
  )
  const left = once(peers[0], 'room:participant-left')
  guest.close()
  await left
  const fresh = client(user)
  await once(fresh, 'connect')
  expect((await emit(fresh, 'room:join', room)).ok).toBe(true)
  expect((await emit(fresh, 'whiteboard:snapshot')).result.revision).toBe(3)
  await call(path + '/participants/' + user.id + '/remove', {}, cookie).expect(
    200,
  )
  expect((await emit(fresh, 'room:join', room)).status).toBe(403)
  await call(path + '/end', {}, cookie).expect(200)
  await call(url, null, cookie).expect(410)
  const record = (await call('/meetings/me', null, cookie)).body[0]
  expect(record.status).toBe('ended')
  expect(record.participantCount).toBe(4)
  await call('/auth/logout', {}, cookie).expect(204)
  await call('/auth/me', null, cookie).expect(401)
})
it('rejects cross-origin state changes and tampered ciphertext', async () => {
  await request(http)
    .post(base + '/auth/login')
    .set('Origin', 'https://invalid.example')
    .send(credentials(0))
    .expect(403)
  const { store, retrieve, erase } = await import('../src/services/storage.js')
  const file = await store(Buffer.from('authenticated content'))
  try {
    file.encryptionMetadata.tag = Buffer.alloc(16).toString('hex')
    await expect(retrieve(file)).rejects.toThrow()
  } finally {
    await erase(file.storageKey)
  }
})
