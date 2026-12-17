import { chromium } from 'playwright-core'
import { MongoMemoryReplSet } from 'mongodb-memory-server-core'
import { randomBytes } from 'node:crypto'
import mongoose from 'mongoose'
import { createApp } from './app.js'
import { seed } from './demo.js'
import { once } from 'node:events'
import assert from 'node:assert/strict'
process.env.NODE_ENV = 'production'
process.env.JWT_SECRET = randomBytes(32).toString('hex')
const password = randomBytes(16).toString('hex')
const db = await MongoMemoryReplSet.create({
  binary: { version: '8.0.12' },
  replSet: { count: 1 },
})
let browser, app
try {
  await mongoose.connect(db.getUri())
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()))
  await seed(password)
  const server = (app = createApp()).server
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = 'http://127.0.0.1:' + server.address().port
  // Set origin before constructing the test app, reusing the ephemeral HTTP port.
  await new Promise((resolve) => app.io.close(resolve))
  process.env.CLIENT_ORIGIN = base
  app = createApp()
  app.server.listen(Number(new URL(base).port), '127.0.0.1')
  await once(app.server, 'listening')
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || 'chrome',
    headless: true,
  })
  const errors = []
  async function login(name, width) {
    const page = await browser.newPage({ viewport: { width, height: 900 } })
    page.setDefaultTimeout(8000)
    page.on('pageerror', (e) => {
      errors.push(e.message)
      console.log(e.message)
    })
    page.on('response', (r) => {
      if (r.status() >= 400 && r.status() !== 401)
        console.log(r.status(), r.url())
    })
    await page.goto(base)
    if (process.env.SCREENSHOTS && width === 1440)
      await page.screenshot({ path: 'docs/landing.png' })
    await page.getByRole('link', { name: 'Log in' }).click()
    await page.getByLabel('Email').fill(name + '@example.test')
    await page.getByLabel('Password').fill(password)
    await page.getByRole('button', { name: 'Log in' }).click()
    await page.getByText('Website launch', { exact: true }).last().click()
    await page.getByText('Audit broken links', { exact: true }).waitFor()
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    )
    if (process.env.SCREENSHOTS)
      await page.screenshot({ path: 'docs/board-' + width + '.png' })
    return page
  }
  const a = await login('mira', 1440),
    b = await login('ava', 390)
  await a.getByText('Audit broken links', { exact: true }).click()
  await a.getByLabel('Add a comment').fill('Ready for launch')
  await a.getByText('Post comment').click()
  await a.getByText('Ready for launch').waitFor()
  await a
    .getByRole('combobox', { name: 'Column' })
    .selectOption({ label: 'Done' })
  await b
    .locator('.lane')
    .filter({ hasText: 'Done' })
    .getByText('Audit broken links')
    .waitFor()
  await b.getByText('Audit broken links', { exact: true }).click()
  await b.getByText('Ready for launch').waitFor()
  await a.keyboard.press('Escape')
  await a.getByRole('link', { name: 'analytics' }).click()
  await a.locator('.recharts-bar').first().waitFor()
  await a.getByRole('link', { name: 'board', exact: true }).click()
  const grip = a.getByLabel('Drag Map navigation hierarchy')
  const dest = a
    .locator('.lane')
    .filter({ hasText: 'To Do' })
    .getByText('Add task')
  const start = await grip.boundingBox(),
    end = await dest.boundingBox()
  await a.mouse.move(start.x + 6, start.y + 6)
  await a.mouse.down()
  await a.mouse.move(end.x + 20, end.y + 10, { steps: 25 })
  await a.mouse.up()
  await b.keyboard.press('Escape')
  await b
    .locator('.lane')
    .filter({ hasText: 'To Do' })
    .getByText('Map navigation hierarchy')
    .waitFor()
  await a.getByRole('button', { name: 'New project' }).click()
  await a.getByLabel('Project name').fill('Browser project')
  await a.getByRole('button', { name: 'Create project' }).click()
  await a.getByRole('heading', { name: 'Browser project' }).waitFor()
  await a.getByRole('link', { name: 'members' }).click()
  await a.getByLabel('Email address').fill('ava@example.test')
  await a.getByText('Generate private link').click()
  const link = await a.getByLabel('Invitation link').inputValue()
  await b.goto(link)
  await b.getByText('Accept invitation').click()
  await b.getByRole('heading', { name: 'Browser project' }).waitFor()
  await a.getByText('Ava Chen').waitFor()
  await a.getByRole('link', { name: 'board', exact: true }).click()
  await a.getByText('Add task').first().click()
  await a.getByLabel('Title').fill('Invited user test')
  await a
    .getByRole('combobox', { name: 'Assignee' })
    .selectOption({ label: 'Ava Chen' })
  await a.getByRole('button', { name: 'Create task' }).click()
  await b.getByText('Invited user test').waitFor()
  assert.deepEqual(errors, [])
  console.log(
    'PASS seed, two browser sessions, mobile width, board sync, comments analytics, drag, creation, invitation and assignment',
  )
} finally {
  await browser?.close()
  app?.io.close()
  await mongoose.disconnect()
  await db.stop()
}
