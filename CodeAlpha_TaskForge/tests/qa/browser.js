import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
export const chrome = () =>
  chromium.launch({
    channel: process.env.BROWSER_CHANNEL || 'chrome',
    headless: true,
  })
export const text = (p, name) => p.getByText(name, { exact: true }).first()
export const button = (p, name) =>
  p.getByRole('button', { name, exact: true }).first()
export const select = (p, name, label) =>
  p.getByRole('combobox', { name, exact: true }).selectOption({ label })
export const login = async (page, base, password, name = 'mira') => {
  const r = await page.request.post(base + '/api/v1/auth/login', {
    headers: { 'X-TaskForge': '1' },
    data: { email: name + '@example.test', password },
  })
  assert.equal(r.status(), 200)
  return r.json()
}
export async function go(p, url, marker) {
  const r = await p.goto(url)
  assert(r.status() < 400)
  await p
    .getByText(marker, { exact: typeof marker === 'string' })
    .first()
    .waitFor()
}
export async function submit(p, name, method, status) {
  const [r] = await Promise.all([
    p.waitForResponse(
      (r) => r.request().method() === method && r.url().includes('/api/v1/'),
    ),
    button(p, name).click(),
  ])
  assert.equal(r.status(), status)
  return r.json()
}
