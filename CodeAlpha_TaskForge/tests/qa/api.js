import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { io } from 'socket.io-client'
import { once } from 'node:events'
export default async function audit({
  test,
  base,
  id,
  password,
  models,
  routes,
  metrics,
  restart,
}) {
  const email = 'owner' + id + '@example.test',
    user = 'member' + id + '@example.test',
    secret = randomBytes(16).toString('hex')
  const refs = {},
    zero = '0'.repeat(24)
  let cookie = '',
    rev = 0,
    member,
    token
  const history = (metrics.api = {})
  async function request(i, body, auth = cookie, path, version = rev) {
    const [method, template] = routes[i][0].split(' ')
    const url = (path || template).replace(
      /:(\w)/g,
      (_, key) => refs[key] || zero,
    )
    const r = await fetch(base + '/api/v1' + url, {
      method,
      headers: {
        Cookie: auth,
        'Content-Type': 'application/json',
        'X-TaskForge': '1',
        'X-Project-Version': String(version),
      },
      body:
        method === 'GET'
          ? undefined
          : typeof body === 'string'
            ? body
            : JSON.stringify(body),
    })
    const raw = await r.text()
    assert(
      !raw.includes('passwordHash') &&
        !raw.includes('tokenHash') &&
        !raw.includes('node_modules') &&
        !raw.includes(process.env.JWT_SECRET),
    )
    const data = r.headers.get('content-type')?.includes('json')
      ? JSON.parse(raw)
      : null
    return {
      status: r.status,
      data,
      cookie: r.headers.get('set-cookie')?.split(';')[0],
      attributes: r.headers.get('set-cookie'),
      version: r.headers.get('x-project-version'),
    }
  }
  function shape(type, d) {
    if (type.endsWith('[]')) {
      assert(Array.isArray(d))
      for (const item of d) shape(type.slice(0, -2), item)
      return
    }
    const key = {
      ok: 'ok',
      User: 'email',
      Dashboard: 'projects',
      Project: 'name',
      Detail: 'boards',
      Stats: 'completion',
      Log: 'action',
      Task: 'title',
      Member: 'role',
      Link: 'token',
      Invite: 'status',
      Board: 'name',
      Comment: 'content',
      Inbox: 'items',
      Notification: 'isRead',
    }[type]
    if (['projects', 'boards', 'items'].includes(key))
      assert(Array.isArray(d[key]))
    else
      assert.equal(
        typeof d[key],
        key === 'completion'
          ? 'number'
          : ['ok', 'isRead'].includes(key)
            ? 'boolean'
            : 'string',
      )
  }
  async function check(i, kind, expected, body, auth, path, verify) {
    const [name, , , type] = routes[i]
    const record = (history[name] ??= {})
    await test(name + ' ' + kind, async () => {
      const r = await request(i, body, auth, path)
      record[kind] = r.status
      if (r.version !== null && r.status < 300) rev = +r.version
      assert.equal(r.status, expected)
      if (expected < 300) shape(type, r.data)
      else if (expected !== 429) assert.equal(typeof r.data.error, 'string')
      await verify?.(r.data, r)
      return r.status
    })
  }
  const happy = (i, body, verify, auth) =>
    check(
      i,
      'valid',
      routes[i][0].startsWith('POST') && ![2, 3].includes(i) ? 201 : 200,
      body,
      auth,
      undefined,
      verify,
    )
  await happy(0)
  await happy(1, { email, password, name: ' Owner Δ ' }, (d, r) => {
    cookie = r.cookie
    assert.equal(d.name, 'Owner Δ')
    assert.match(r.attributes, /HttpOnly.*Secure.*SameSite=Lax/)
  })
  await check(1, 'case duplicate', 409, {
    email: email.toUpperCase(),
    password,
    name: 'Dup',
  })
  await check(1, 'short', 400, { email, password: 'tiny', name: 'QA' })
  await check(1, 'role not in schema', 400, {
    email,
    password,
    name: 'QA',
    role: 'Manager',
  })
  await check(2, 'wrong password', 401, { email, password: secret })
  await check(2, 'unknown account', 401, { email: user, password })
  await happy(2, { email, password }, (d, r) => (cookie = r.cookie))
  await happy(4)
  await happy(5, { name: 'Kai Ω', avatar: 'K' })
  const reg = await request(1, { email: user, name: 'Vale', password: secret })
  member = reg.cookie
  refs.u = reg.data._id
  const expired = await request(2, { email: user, password: secret })
  const sid = (
    await models.Session.findOne({ userId: refs.u }).sort('-createdAt')
  ).id
  await models.Session.updateOne({ _id: sid }, { expiresAt: new Date(0) })
  for (const [i, [name, scope]] of routes.entries()) {
    if (scope !== 'public')
      for (const [kind, auth] of [
        ['guest', ''],
        ['invalid', 'tf=invalid'],
        ['expired session', expired.cookie],
      ])
        await check(i, kind, 401, {}, auth)
    if (!name.startsWith('GET')) await check(i, 'malformed', 400, '{')
  }
  await happy(8, { name: 'Roadmap 雪' }, (d) => (refs.p = d._id))
  await happy(9, undefined, (d) => {
    refs.b = d.boards[0]._id
    refs.c = d.columns[0]._id
    refs.cols = d.columns.map((c) => c._id)
  })
  await happy(10, { description: 'Launch' })
  for (const [i, [name, scope, fields]] of routes.entries()) {
    if (name.includes(':')) {
      for (const [kind, value, status] of [
        ['bad ID', 'bad', 400],
        ['absent ID', zero, 404],
      ]) {
        const path = name.split(' ')[1].replace(/:\w/, value)
        await check(i, kind, status, {}, undefined, path)
      }
    }
    if (scope.endsWith(' V') && name.includes(':p'))
      await check(i, 'unrelated', 404, {}, member)
    if (
      !name.startsWith('GET') &&
      !['–', 'empty nonfinal', 'isRead?'].includes(fields) &&
      ![18, 20, 28, 30, 34, 36, 38, 39, 27].includes(i)
    ) {
      if (!fields.startsWith('partial')) await check(i, 'empty', 400, {})
      await check(i, 'wrong type', 400, { name: 23 })
    }
  }
  await check(8, 'long name', 400, { name: 'x'.repeat(101) })
  await check(8, 'oversized', 413, { name: 'x'.repeat(33000) })
  await check(8, 'date range', 400, {
    name: 'X',
    startDate: '2026-09-02',
    dueDate: '2026-09-01',
  })
  for (const i of [13, 41])
    for (const q of ['page=0', 'page=-1', 'limit=101'])
      await check(i, q, 400, null, cookie, routes[i][0].split(' ')[1] + '?' + q)
  await happy(16, { invitedEmail: user, role: 'Member' }, (d) => {
    refs.i = d._id
    token = d.token
  })
  await check(16, 'duplicate', 409, { invitedEmail: user, role: 'Member' })
  await happy(17, null, null, member)
  await check(18, 'empty', 400, {}, member)
  await check(18, 'wrong type', 400, { token: 5 }, member)
  await happy(18, { token }, null, member)
  await check(18, 'replay', 409, { token }, member)
  await check(20, 'empty', 400, {})
  await check(20, 'wrong type', 400, { role: false })
  await happy(20, { role: 'Manager' })
  await check(11, 'manager', 403, {}, member)
  await check(
    16,
    'second invite',
    201,
    { invitedEmail: 'next@example.test', role: 'Member' },
    cookie,
    undefined,
    (d) => (refs.i = d._id),
  )
  await happy(19)
  await happy(23, { name: 'Second' }, null, member)
  await happy(25, { name: 'Delivery' })
  await happy(26, { name: 'Queue', semanticStatus: 'todo' })
  await happy(24, null, (d) => {
    refs.c = d.columns.at(-1)._id
    refs.cols = d.columns.map((c) => c._id)
  })
  await check(27, 'empty', 400, {})
  await check(27, 'wrong type', 400, { ids: false })
  await happy(27, { ids: [...refs.cols].reverse() })
  await check(28, 'wrong type', 400, { name: 8 })
  await happy(28, { name: 'Buffer' })
  await happy(29)
  refs.c = refs.cols[0]
  await check(30, 'empty', 400, {})
  await check(30, 'wrong type', 400, { title: false, columnId: refs.c })
  const socket = io(base, {
    extraHeaders: { Cookie: member },
    transports: ['websocket'],
    reconnection: false,
  })
  try {
    await test('recipient socket joins', async () => {
      await once(socket, 'connect', { signal: AbortSignal.timeout(3500) })
      assert.equal(
        await socket.timeout(2000).emitWithAck('project:join', refs.p),
        true,
      )
    })
    const events = []
    socket.onAny((e) => events.push(e))
    await happy(
      30,
      { title: 'Prepare launch', columnId: refs.c, assigneeId: refs.u },
      (d) => (refs.t = d._id),
    )
    await happy(33)
    await test('recipient events after assignment', () => {
      assert(
        events.includes('task:created') && events.includes('notification:new'),
      )
      return events.slice()
    })
  } finally {
    socket.close()
  }
  for (const i of [34, 36, 38]) {
    await check(i, 'wrong type', 400, { title: 7 })
    if (i !== 34) await check(i, 'empty', 400, {})
  }
  await happy(34, { labels: ['QA'], priority: 'Urgent', dueDate: '2020-01-01' })
  await check(36, 'negative', 400, { columnId: refs.c, position: -1 })
  await happy(36, { columnId: refs.cols[1], position: 0 }, null, member)
  await happy(38, { content: 'Ready for review' }, (d) => (refs.m = d._id))
  await check(39, 'empty', 400, {})
  await check(39, 'wrong type', 400, { content: 0 })
  await happy(39, { content: 'Reviewed' })
  for (const i of [6, 7, 12, 13, 14, 15, 22, 31, 32, 37])
    await happy(i, null, null, member)
  await happy(41, null, (d) => (refs.n = d.items[0]._id), member)
  await check(43, 'wrong type', 400, { isRead: 0 }, member)
  await happy(43, { isRead: true }, null, member)
  await happy(42, {}, null, member)
  await test('membership IDs match stored membership', async () => {
    const rows = (await request(15)).data
    const row = rows.find((x) => x.userId === refs.u)
    assert.equal(
      row._id,
      (await models.ProjectMembership.findOne({ userId: refs.u })).id,
    )
  })
  await test('parallel writes and one history change', async () => {
    const n = await models.ActivityLog.countDocuments()
    const rows = await Promise.all(
      ['A', 'B'].map((title) => request(34, { title })),
    )
    assert.deepEqual(rows.map((r) => r.status).sort(), [200, 409])
    rev++
    assert.equal(await models.ActivityLog.countDocuments(), n + 1)
    assert.equal(
      (await models.Task.findById(refs.t)).title,
      rows.find((r) => r.status === 200).data.title,
    )
  })
  await test('restart retains session, records and revision', async () => {
    await restart()
    const r = await request(9)
    assert.equal(r.data.version, rev)
    assert.equal(r.data.tasks.length, 1)
  })
  for (const i of [10, 28, 34]) {
    const original = await models.Project.findById(refs.p)
    const oldRev = original.version
    if (i === 28) refs.c = refs.cols[0]
    await check(i, 'empty patch', 400, {})
    await test('no revision change for empty ' + routes[i][0], async () =>
      assert.equal((await models.Project.findById(refs.p)).version, oldRev),
    )
  }
  await happy(40)
  await happy(35)
  await happy(21)
  await happy(11)
  await test('cascade has no residual project records', async () => {
    for (const m of Object.values(models))
      if (m.schema.path('projectId'))
        assert.equal(await m.countDocuments({ projectId: refs.p }), 0)
  })
  await happy(3)
  await check(4, 'logged out', 401)
  await test('shared authentication request budget', async () => {
    let status
    for (let n = 0; n < 41; n++) {
      status = (await request(2, {})).status
      if (status === 429) break
      assert.equal(status, 400)
    }
    assert.equal(status, 429)
    return status
  })
}
