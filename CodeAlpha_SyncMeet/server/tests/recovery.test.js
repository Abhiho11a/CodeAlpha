import '../src/config/env.js'
import mongoose from 'mongoose'
import { it, expect } from 'vitest'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { createServer } from 'node:net'
import { once } from 'node:events'
import { createInterface } from 'node:readline'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
it('R01 survives backend process replacement and database restart', () =>
  restart(false))
it.each([1, 2, 3])(
  'R04.%i acknowledged writes survive an abrupt database exit',
  () => restart(true),
)

async function restart(abrupt) {
  const mongo = await MongoMemoryServer.create({
    instance: { storageEngine: 'wiredTiger' },
  })
  const uri = mongo.getUri('syncmeet_qa_restart')
  if (!uri.startsWith('mongodb://127.0.0.1:')) throw Error('Non-local database')
  const storage = await mkdtemp(join(tmpdir(), 'syncmeet-restart-'))
  const srv = createServer()
  srv.listen(0, '127.0.0.1')
  await once(srv, 'listening')
  const port = srv.address().port
  srv.close()
  await once(srv, 'close')
  const origin = 'http://127.0.0.1:' + port
  let child
  async function launch() {
    child = spawn(process.execPath, ['server/src/index.js'], {
      windowsHide: true,
      env: {
        ...process.env,
        NODE_ENV: 'test',
        MONGO_URI: uri,
        ORIGIN: origin,
        PORT: String(port),
        STORAGE_DIR: storage,
        S3_BUCKET: '',
        TURN_SECRET: '',
        TURN_URLS: '',
        STUN_URLS: '',
      },
    })
    const lines = createInterface({ input: child.stdout })
    for await (const line of lines) if (line.includes('SyncMeet ready')) return
    throw Error('Test server failed to start')
  }
  async function stop() {
    if (child && child.exitCode === null && !child.killed) {
      const stopped = once(child, 'exit')
      child.kill()
      await stopped
    }
  }
  try {
    const api = origin + '/api/v1'
    await launch()
    const headers = { Origin: origin, 'Content-Type': 'application/json' }
    const login = await fetch(api + '/auth/register', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        name: 'Morgan',
        email: randomUUID() + '@example.test',
        password: randomUUID(),
      }),
    })
    expect(login.status).toBe(200)
    headers.Cookie = login.headers.get('set-cookie').split(';')[0]
    const created = await fetch(api + '/meetings', {
      method: 'POST',
      headers,
      body: JSON.stringify({ title: 'Design review' }),
    })
    expect(created.status).toBe(201)
    const meeting = await created.json()
    async function verifyDatabase(flush) {
      const connection = await mongoose.createConnection(uri).asPromise()
      try {
        const users = await connection.db.collection('users').countDocuments()
        const meetings = await connection.db
          .collection('meetings')
          .countDocuments()
        console.info({ abrupt, flush, users, meetings })
        expect.soft({ users, meetings }).toEqual({ users: 1, meetings: 1 })
        if (flush) await connection.db.admin().command({ fsync: 1 })
      } finally {
        await connection.close()
      }
    }
    if (abrupt) {
      // Only terminate the child created by this test, immediately after HTTP 201.
      const proc = mongo.instanceInfo.instance.mongodProcess
      const closed = once(proc, 'close')
      expect(proc.kill('SIGKILL')).toBe(true)
      await closed
    }
    await stop()
    if (!abrupt) await verifyDatabase(true)
    await mongo.stop({ doCleanup: false })
    await mongo.start(true)
    expect(mongo.getUri('syncmeet_qa_restart')).toBe(uri)
    await verifyDatabase(false)
    await launch()
    const history = await fetch(api + '/meetings/me', { headers })
    expect(history.status).toBe(200)
    const rows = await history.json()
    expect(rows).toHaveLength(1)
    expect(rows[0]._id).toBe(meeting._id)
  } finally {
    await stop()
    await mongo.stop()
    await rm(storage, { recursive: true, force: true })
  }
}
