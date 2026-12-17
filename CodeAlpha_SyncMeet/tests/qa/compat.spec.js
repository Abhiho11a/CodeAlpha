import {
  test,
  expect,
  click,
  signup,
  start,
  enter,
  log,
  button,
  shot,
} from './fixture.js'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
const hash = (b) => createHash('sha256').update(b).digest('hex')
test('C01 two accounts, profile, history, realtime and downloads', async ({
  page: p,
  browser,
  browserName,
  service,
}) => {
  log('engine', { browserName, version: browser.version() })
  const c = await browser.newContext({ baseURL: service.origin })
  try {
    const q = await c.newPage()
    const [d] = await Promise.all([signup(p, 'Asha Rao'), signup(q, 'Jay Lin')])
    await p.getByRole('link', { name: d.name }).click()
    await p.getByLabel('Display name').fill('Asha M.')
    await p.locator('select').selectOption('mint')
    await click(p, 'Edit profile')
    await p.waitForURL('**/dashboard')
    await p.reload()
    await expect(p.getByRole('link', { name: 'Asha M.' })).toBeVisible()
    const url = await start(p)
    await enter(p)
    await q.goto('/join')
    await q.getByPlaceholder('Paste link or meeting code').fill(url)
    await click(q, 'Join meeting')
    await enter(q)
    await expect(button(p, 'People')).toHaveText('2')
    await click(p, 'Chat')
    await click(q, 'Chat')
    await p.getByPlaceholder('Message everyone').fill('Review notes ✓')
    await click(p, 'Send')
    await expect(q.getByText('Review notes ✓')).toBeVisible()
    await click(p, 'Files')
    await click(q, 'Files')
    const buffer = Buffer.from('Design minutes — 2026')
    await p
      .getByLabel('Upload file')
      .setInputFiles({ name: 'minutes.txt', mimeType: 'text/plain', buffer })
    const got = q.waitForEvent('download')
    await q.getByText('Download').click()
    expect(hash(await readFile(await (await got).path()))).toBe(hash(buffer))
    await shot(q, 'compat-' + browserName)
    await click(q, 'Leave')
    await q.waitForURL('**/dashboard')
    await expect(q.locator('.item')).toContainText('Hosted by Asha M.')
    await expect(q.locator('.item')).toContainText('2')
    await click(q, 'Sign out')
    await q.waitForURL('**/')
    await p.goto('/history')
    await p.reload()
    await expect(p.getByText('Weekly review')).toBeVisible()
    await click(p, 'Sign out')
    await p.waitForURL('**/')
    await p.goto('/history')
    await p.waitForURL('**/login')
    await p.getByLabel('Email').fill(d.email)
    await p.getByLabel('Password').fill(d.password)
    await click(p, 'Sign in')
    await p.waitForURL('**/history')
    await expect(p.getByText('Weekly review')).toBeVisible()
  } finally {
    await c.close()
  }
})
