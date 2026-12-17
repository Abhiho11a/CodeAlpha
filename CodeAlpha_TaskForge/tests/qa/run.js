import { MongoMemoryReplSet } from 'mongodb-memory-server-core'
import mongoose from 'mongoose'
import { randomBytes } from 'node:crypto'
import { createApp } from '../../server/app.js'
import { seed } from '../../server/demo.js'
import { once } from 'node:events'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { createServer } from 'node:net'
import assert from 'node:assert/strict'
const run = process.env.QA_RUN || 'latest'
assert.match(run, /^[a-zA-Z0-9_-]+$/)
const root = 'qa-artifacts',
  results = [],
  metrics = {},
  logs = []
for (const dir of ['logs', 'reports', 'screenshots', 'traces', 'videos'])
  mkdirSync(root + '/' + dir, { recursive: true })
const db = await MongoMemoryReplSet.create({
  binary: { version: '8.0.12' },
  replSet: { count: 1 },
})
const suites = [
  'api',
  'journey',
  'views',
  'faults',
  'compat',
  'controls',
  'load',
]
const redact = (s) =>
  String(s)
    .replace(/[0-9a-f]{24,}/gi, '[private]')
    .replace(/[\w.-]+@example.test/gi, '[account]')
    .replaceAll(process.env.USERPROFILE || 'private-home', '[home]')
    .replace(/tf=[^\s]+/g, '[cookie]')
    .slice(0, 500)
async function execute(suite) {
  const id = randomBytes(6).toString('hex'),
    password = randomBytes(18).toString('hex')
  const uri = db.getUri('qa_' + id)
  assert(uri.startsWith('mongodb://127.0.0.1:'))
  await mongoose.connect(uri)
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()))
  if (['views', 'faults', 'compat', 'controls', 'load'].includes(suite))
    await seed(password)
  const probe = createServer().listen(0, '127.0.0.1')
  await once(probe, 'listening')
  const port = probe.address().port,
    base = 'http://127.0.0.1:' + port
  await new Promise((r) => probe.close(r))
  Object.assign(process.env, {
    NODE_ENV: 'production',
    CLIENT_ORIGIN: base,
    JWT_SECRET: randomBytes(48).toString('hex'),
  })
  let app
  async function restart() {
    if (app) await new Promise((r) => app.io.close(r))
    app = createApp()
    app.server.listen(port, '127.0.0.1')
    await once(app.server, 'listening')
    assert.equal((await fetch(base)).status, 200)
    assert.deepEqual(await (await fetch(base + '/api/v1/health')).json(), {
      ok: true,
    })
  }
  let count = 0
  async function test(name, fn, page) {
    const row = {
      suite,
      id: suite + '-' + String(++count).padStart(3, '0'),
      name,
      status: 'PASS',
    }
    const start = performance.now()
    try {
      row.actual = (await fn()) ?? 'Assertions matched'
    } catch (e) {
      row.status = e.blocked ? 'BLOCKED' : 'FAIL'
      row.actual = redact(e.message)
      console.log(row.id, name, row.actual)
      if (page && !page.isClosed())
        await page
          .screenshot({
            path: root + '/screenshots/' + run + '-' + row.id + '.png',
            mask: [page.locator('input')],
            timeout: 2000,
          })
          .catch(() => {})
    }
    row.ms = Math.round(performance.now() - start)
    results.push(row)
    return row.status === 'PASS'
  }
  const watch = (page) => {
    page.setDefaultTimeout(5500)
    const errors = []
    page.on('pageerror', (e) => errors.push(redact(e.message)))
    page.on('console', (m) => {
      if (m.type() === 'error') logs.push([suite, 'console', redact(m.text())])
    })
    page.on('response', (r) => {
      if (r.status() >= 400) {
        logs.push([suite, r.status(), redact(new URL(r.url()).pathname)])
        if (
          ['stylesheet', 'image', 'script', 'font'].includes(
            r.request().resourceType(),
          )
        )
          errors.push('asset ' + r.status())
      }
    })
    page.on('requestfailed', (r) => {
      if (['stylesheet', 'image', 'script', 'font'].includes(r.resourceType()))
        errors.push(redact(r.failure()?.errorText))
    })
    return errors
  }
  try {
    await restart()
    const mod = await import('./' + suite + '.js')
    await mod.default({
      base,
      id,
      password,
      run,
      root,
      test,
      metrics,
      logs,
      watch,
      restart,
      models: mongoose.models,
      routes: JSON.parse(readFileSync('tests/qa/routes.json')),
    })
  } catch (e) {
    await test('suite interrupted', () => {
      throw e
    })
    console.log(redact(e.stack))
  } finally {
    if (app) await new Promise((r) => app.io.close(r))
    await mongoose.disconnect()
  }
}
try {
  for (const suite of suites.filter(
    (s) => !process.env.QA_ONLY || process.env.QA_ONLY === s,
  )) {
    await execute(suite)
    console.log(suite, results.filter((r) => r.suite === suite).length)
  }
  assert(results.length)
} finally {
  await db.stop()
  const output = JSON.stringify({ results, metrics, logs }, null, 2)
  writeFileSync(root + '/reports/' + run + '.json', output)
  writeFileSync(
    root + '/reports/' + run + '.html',
    '<!doctype html><meta charset=utf-8><title>TaskForge QA</title><h1>TaskForge QA</h1><pre>' +
      output.replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
      '</pre>',
  )
  const failures = results.filter((r) => r.status === 'FAIL')
  console.log(
    results.length,
    'cases',
    failures.length,
    'failures',
    results.filter((r) => r.status === 'BLOCKED').length,
    'blocked',
  )
  if (failures.length) process.exitCode = 1
  else if (results.some((r) => r.status === 'BLOCKED')) process.exitCode = 2
}
