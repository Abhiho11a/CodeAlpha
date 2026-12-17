import { it, expect, beforeAll, afterAll } from 'vitest'
import { MongoMemoryReplSet } from 'mongodb-memory-server-core'
import mongoose from 'mongoose'
import { randomBytes } from 'node:crypto'
import supertest from 'supertest'
import { io } from 'socket.io-client'
import { once } from 'node:events'
import { createApp } from './app.js'
import { Invite } from './models.js'
import { summarize } from './reports.js'
let db,
  app,
  url,
  owner,
  member,
  other,
  p,
  b,
  cols,
  t,
  t2,
  invite,
  comment,
  sock,
  alien
const password = randomBytes(16).toString('hex')
beforeAll(async () => {
  process.env.JWT_SECRET = randomBytes(32).toString('hex')
  db = await MongoMemoryReplSet.create({
    binary: { version: '8.0.12' },
    replSet: { count: 1 },
  })
  await mongoose.connect(db.getUri())
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()))
  app = createApp()
  app.server.listen(0, '127.0.0.1')
  await once(app.server, 'listening')
  url = 'http://127.0.0.1:' + app.server.address().port
}, 180000)
afterAll(async () => {
  sock?.disconnect()
  alien?.disconnect()
  app?.io.close()
  await mongoose.disconnect()
  await db?.stop()
}, 30000)
async function send(user, verb, path, body, status, rev) {
  const client = supertest(app.server)
  const req = client[verb]('/api/v1' + path).set('X-TaskForge', '1')
  if (user) req.set('Cookie', user.cookie)
  if (rev !== undefined) req.set('X-Project-Version', String(rev))
  const r = await req.send(body)
  expect(r.status, verb + path + ' ' + JSON.stringify(r.body)).toBe(
    status ?? (verb === 'post' ? 201 : 200),
  )
  return r
}
const read = async (u, path, status) =>
  (await send(u, 'get', path, undefined, status)).body
const write = async (u, verb, path, body, status) => {
  const r = await send(u, verb, path, body, status, p?.version)
  if (r.headers['x-project-version'] && p)
    p.version = +r.headers['x-project-version']
  return r.body
}
async function register(name) {
  const r = await send(null, 'post', '/auth/register', {
    name,
    email: name + '@example.com',
    password,
  })
  return { ...r.body, cookie: r.headers['set-cookie'][0].split(';')[0] }
}
const project = () => '/projects/' + p._id
const inviteUser = () =>
  write(owner, 'post', project() + '/invitations', {
    invitedEmail: member.email,
    role: 'Member',
  })
const accept = (u, status) =>
  write(
    u,
    'post',
    '/invitations/' + invite._id + '/accept',
    { token: invite.token },
    status,
  )
const card = () => '/tasks/' + t._id
const connect = (u) =>
  io(url, {
    extraHeaders: { Cookie: u?.cookie || '' },
    transports: ['websocket'],
    forceNew: true,
    reconnection: false,
  })
const join = (s) => s.timeout(2500).emitWithAck('project:join', p._id)
it('counts semantic completion', () =>
  expect(summarize([{ done: true }, { done: false }], []).completion).toBe(50))
it('rejects anonymous access and missing CSRF header', async () => {
  await read(null, '/projects', 401)
  await supertest(app.server).post('/api/v1/auth/register').expect(403)
})
it('registers three users and hides hashes', async () => {
  owner = await register('Owner')
  member = await register('Member')
  other = await register('Other')
  expect(owner.passwordHash).toBeUndefined()
  expect((await read(owner, '/auth/me')).name).toBe('Owner')
}, 15000)
it('checks login credentials and revokes logout sessions', async () => {
  await send(
    null,
    'post',
    '/auth/login',
    { email: owner.email, password: password + 'x' },
    401,
  )
  const r = await send(
    null,
    'post',
    '/auth/login',
    { email: owner.email, password },
    200,
  )
  const user = { cookie: r.headers['set-cookie'][0].split(';')[0] }
  await send(user, 'post', '/auth/logout', {}, 200)
  await read(user, '/auth/me', 401)
})
it('creates project, owner and board atomically', async () => {
  p = await write(owner, 'post', '/projects', { name: 'Launch' })
  p = await read(owner, project())
  b = p.boards[0]._id
  cols = p.columns
  expect(cols).toHaveLength(4)
  expect(p.members[0].role).toBe('Owner')
})
it('isolates project, members, logs and boards', async () => {
  await send(other, 'post', '/projects', { name: 'Private' })
  for (const path of [
    project(),
    project() + '/members',
    project() + '/activity',
    '/boards/' + b,
  ])
    await read(other, path, 404)
  expect(await read(other, '/projects')).toHaveLength(1)
})
it('rejects expired invitations', async () => {
  invite = await inviteUser()
  await Invite.updateOne({ _id: invite._id }, { expiresAt: new Date(0) })
  await accept(member, 409)
})
it('issues one pending secret, rejects duplicates and wrong accounts', async () => {
  invite = await inviteUser()
  await write(
    owner,
    'post',
    project() + '/invitations',
    { invitedEmail: member.email, role: 'Member' },
    409,
  )
  await accept(other, 404)
  await write(
    member,
    'post',
    '/invitations/' + invite._id + '/accept',
    { token: 'x'.repeat(64) },
    403,
  )
})
it('accepts once and prevents duplicate membership', async () => {
  await accept(member)
  await accept(member, 409)
  await write(
    owner,
    'post',
    project() + '/invitations',
    { invitedEmail: member.email, role: 'Member' },
    409,
  )
})
it('restricts role changes and protects owner', async () => {
  const path = project() + '/members/' + member._id
  await write(member, 'patch', path, { role: 'Manager' }, 403)
  await write(owner, 'patch', path, { role: 'Manager' })
  await write(member, 'delete', project() + '/members/' + owner._id, {}, 403)
  await write(owner, 'patch', path, { role: 'Member' })
})
it('authenticates sockets and checks room membership', async () => {
  const bad = connect()
  await once(bad, 'connect_error')
  bad.close()
  sock = connect(member)
  alien = connect(other)
  await Promise.all([once(sock, 'connect'), once(alien, 'connect')])
  expect(await join(alien)).toBe(false)
  expect(await join(sock)).toBe(true)
})
const add = (fields, status) =>
  write(
    owner,
    'post',
    '/boards/' + b + '/tasks',
    {
      title: 'Draft launch',
      columnId: cols[0]._id,
      assigneeId: member._id,
      ...fields,
    },
    status,
  )
it('validates assignee and column relationship', async () => {
  await add({ assigneeId: other._id }, 400)
  const second = await write(owner, 'post', project() + '/boards', {
    name: 'Other',
  })
  const foreign = (await read(owner, '/boards/' + second._id)).columns[0]
  await add({ columnId: foreign._id }, 400)
})
it('delivers committed task creation to authorized socket', async () => {
  const event = once(sock, 'task:created')
  t = await add()
  expect((await event)[0].entityId).toBe(t._id)
  expect((await read(member, '/tasks/me'))[0]._id).toBe(t._id)
})
it('blocks unrelated task access and restricted changes', async () => {
  await read(other, card(), 404)
  await write(member, 'patch', card(), { priority: 'High' }, 403)
  await write(other, 'post', card() + '/comments', { content: 'No' }, 404)
})
it('persists reordered positions and status', async () => {
  t2 = await add({ title: 'Second' })
  await write(member, 'patch', card() + '/move', {
    columnId: cols[0]._id,
    position: 1,
  })
  expect((await read(owner, '/boards/' + b + '/tasks'))[0]._id).toBe(t2._id)
  await write(member, 'patch', card() + '/move', {
    columnId: cols[3]._id,
    position: 0,
  })
  expect((await read(owner, project() + '/dashboard')).completion).toBe(50)
})
it('rejects stale and simultaneous edits', async () => {
  await send(owner, 'patch', card(), { title: 'Stale' }, 409, p.version - 1)
  const results = await Promise.all(
    ['A', 'B'].map((title) =>
      supertest(app.server)
        .patch('/api/v1' + card())
        .set('Cookie', owner.cookie)
        .set('X-TaskForge', '1')
        .set('X-Project-Version', String(p.version))
        .send({ title }),
    ),
  )
  expect(results.map((r) => r.status).sort()).toEqual([200, 409])
  p = await read(owner, project())
})
it('protects comments and allows author edits', async () => {
  comment = await write(member, 'post', card() + '/comments', {
    content: 'Please review',
  })
  const path = '/comments/' + comment._id
  await write(owner, 'patch', path, { content: 'Changed' }, 403)
  await write(other, 'delete', path, {}, 404)
  await write(member, 'patch', path, { content: 'Updated' })
  expect((await read(owner, card() + '/comments'))[0].content).toBe('Updated')
  await write(member, 'delete', path, {})
})
it('scopes persistent notifications and supports read state', async () => {
  const inbox = await read(member, '/notifications')
  expect(inbox.unread).toBeGreaterThan(0)
  await write(
    other,
    'patch',
    '/notifications/' + inbox.items[0]._id + '/read',
    {},
    404,
  )
  await write(member, 'patch', '/notifications/read-all', {})
  expect((await read(member, '/notifications')).unread).toBe(0)
})
it('recovers after reconnect', async () => {
  sock.disconnect()
  await write(owner, 'patch', card(), { title: 'Offline change' })
  sock.connect()
  await once(sock, 'connect')
  expect(await join(sock)).toBe(true)
  expect((await read(member, card())).title).toBe('Offline change')
})
it('evicts removed member, clears assignments and denies REST', async () => {
  await write(owner, 'delete', project() + '/members/' + member._id, {})
  expect(
    app.io.sockets.adapter.rooms.get('p:' + p._id)?.has(sock.id),
  ).toBeFalsy()
  expect(await join(sock)).toBe(false)
  await read(member, card(), 404)
  expect((await read(owner, card())).assigneeId).toBeNull()
})
it('rejects nonempty column deletion and preserves completion after rename', async () => {
  const path = '/columns/' + cols[3]._id
  await write(owner, 'delete', path, {}, 409)
  await write(owner, 'patch', path, { name: 'Shipped' })
  expect((await read(owner, project() + '/dashboard')).completed).toBe(1)
})
it('requires a complete column permutation and persists order', async () => {
  const path = '/boards/' + b + '/columns/reorder'
  const ids = cols.map((c) => c._id).reverse()
  await write(owner, 'patch', path, { ids: [ids[0], ...ids.slice(0, 3)] }, 400)
  await write(owner, 'patch', path, { ids })
  expect((await read(owner, '/boards/' + b)).columns.map((c) => c._id)).toEqual(
    ids,
  )
})
it('filters within the project and blocks former members', async () => {
  const path = project() + '/tasks?q=offline&completed=true&assigneeId=none'
  expect((await read(owner, path)).map((x) => x._id)).toEqual([t._id])
  await read(member, path, 404)
  await read(other, path, 404)
})
it('rejects acceptance after revocation', async () => {
  invite = await inviteUser()
  await write(owner, 'post', '/invitations/' + invite._id + '/revoke', {})
  await accept(member, 409)
})
it('archives without losing fields and deletes project resources', async () => {
  await write(owner, 'patch', project(), { status: 'Archived' })
  expect((await read(owner, project())).name).toBe('Launch')
  await write(owner, 'delete', project(), {})
  await read(owner, card(), 404)
  expect(await read(owner, '/projects')).toHaveLength(0)
  expect(await read(other, '/projects')).toHaveLength(1)
})
