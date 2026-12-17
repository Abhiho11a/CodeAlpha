import { test as base, expect } from '@playwright/test'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { randomBytes, randomUUID } from 'node:crypto'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { mkdirSync, appendFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import mongoose from 'mongoose'
export { expect }
const run = process.env.QA_RUN || 'current'
if (!/^[\w-]+$/.test(run)) throw Error('Use a simple QA run identifier')
for (const dir of ['logs', 'screenshots', 'reports'])
  mkdirSync('qa-artifacts/' + dir, { recursive: true })
export function log(type, data) {
  appendFileSync(
    'qa-artifacts/logs/' + run + '.jsonl',
    JSON.stringify({ type, ...data }) + '\n',
  )
}
export const shot = (p, name) =>
  p.screenshot({
    path: 'qa-artifacts/screenshots/' + run + '-' + name + '.png',
    fullPage: true,
  })
export const button = (p, name) => p.getByRole('button', { name, exact: true })
export const click = (p, name) => button(p, name).click()
export function person(name) {
  return {
    name,
    email: randomUUID() + '@example.test',
    password: randomBytes(16).toString('hex'),
  }
}
export async function signup(p, name = 'Mira Dev') {
  const d = person(name)
  await p.goto('/register')
  for (const [label, v] of [
    ['Display name', name],
    ['Email', d.email],
    ['Password', d.password],
  ])
    await p.getByLabel(label).fill(v)
  await click(p, 'Create account')
  await p.waitForURL('**/dashboard')
  return d
}
export async function start(p, title = 'Weekly review') {
  await p.getByPlaceholder('Meeting title (optional)').fill(title)
  await click(p, 'Create meeting')
  await button(p, 'Join now').waitFor()
  return p.url()
}
export async function enter(p, url) {
  if (url) await p.goto(url)
  await click(p, 'Join now')
  await button(p, 'People').waitFor()
}
export const test = base.extend({
  service: [
    async ({ browserName }, use) => {
      const tag = 'syncmeet_qa_' + randomBytes(6).toString('hex')
      const dir = mkdtempSync(join(tmpdir(), 'syncmeet-test-'))
      Object.assign(process.env, {
        NODE_ENV: 'test',
        ORIGIN: 'http://127.0.0.1',
        FILE_KEY: randomBytes(32).toString('hex'),
        JWT_SECRET: randomBytes(32).toString('hex'),
        S3_BUCKET: '',
        STORAGE_DIR: dir,
        STUN_URLS: '',
        TURN_URLS: '',
        TURN_SECRET: '',
        RELAY_ONLY: 'false',
        MAX_MB: '10',
        ROOM_MB: '50',
        RETENTION_HOURS: '24',
      })
      const { default: dotenv } = await import('dotenv')
      dotenv.config({ path: 'server/.env', quiet: true })
      const db = await MongoMemoryServer.create({
        instance: { ip: '127.0.0.1' },
      })
      const uri = db.getUri(tag)
      if (!uri.startsWith('mongodb://127.0.0.1:') || !uri.endsWith('/' + tag))
        throw Error('Refusing non-test database')
      const http = createServer()
      http.listen(0, '127.0.0.1')
      await once(http, 'listening')
      const origin = 'http://127.0.0.1:' + http.address().port
      process.env.ORIGIN = origin
      process.env.MONGO_URI = uri
      const { app } = await import('../../server/src/app.js')
      const { connect } = await import('../../server/src/config/db.js')
      const { sockets } =
        await import('../../server/src/sockets/rooms/index.js')
      await connect()
      if (mongoose.connection.name !== tag) throw Error('Database mismatch')
      http.on('request', app)
      const io = sockets(http, app)
      try {
        const health = await fetch(origin + '/api/v1/health')
        expect(await health.json()).toEqual({ ok: true })
        log('boot', {
          browserName,
          port: http.address().port,
          health: health.status,
          database: 'ephemeral loopback',
        })
        await use({ origin, db: mongoose.connection.db, dir, io })
      } finally {
        await io.close()
        await mongoose.disconnect()
        await db.stop()
        rmSync(dir, { recursive: true, force: true })
      }
    },
    { scope: 'worker' },
  ],
  baseURL: async ({ service }, use) => use(service.origin),
  monitor: [
    async ({ context, browserName }, use, info) => {
      const events = []
      context.on('page', (p) => {
        p.on('pageerror', (e) => events.push(['exception', e.name]))
        p.on('console', (m) => {
          if (m.type() === 'error')
            events.push([
              'console',
              m
                .text()
                .slice(0, 60)
                .replace(/[a-f0-9]{20,}/gi, '[id]'),
            ])
        })
        p.on('response', (r) => {
          if (r.status() >= 400)
            events.push([
              'http',
              r.status(),
              new URL(r.url()).pathname.replace(/[a-f0-9]{20,}/gi, '[id]'),
            ])
        })
        p.on('requestfailed', (r) =>
          events.push(['failed', r.resourceType(), r.failure()?.errorText]),
        )
      })
      await use(events)
      log('browser', { test: info.title, browserName, events })
    },
    { auto: true },
  ],
})
