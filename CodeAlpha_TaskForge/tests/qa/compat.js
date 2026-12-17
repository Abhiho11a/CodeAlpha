import { firefox, webkit } from 'playwright-core'
import { chrome, button, go, text, select, submit } from './browser.js'
import assert from 'node:assert/strict'
export default async function compat({ base, password, test, metrics, watch }) {
  metrics.browsers = {}
  for (const [name, start] of [
    ['Chrome', chrome],
    ['Firefox', () => firefox.launch()],
    ['WebKit', () => webkit.launch()],
  ]) {
    let browser
    try {
      await test(
        name + ' login, navigation, task creation, reload, live movement',
        async () => {
          try {
            browser = await start()
          } catch (error) {
            error.blocked = true
            throw error
          }
          metrics.browsers[name] = browser.version()
          const pages = [],
            errors = []
          for (const user of ['mira', 'ava']) {
            const p = await browser.newPage()
            pages.push(p)
            errors.push(watch(p))
            await go(p, base + '/login', 'Welcome back')
            await p.getByLabel('Email').fill(user + '@example.test')
            await p.getByLabel(/Password/).fill(password)
            await submit(p, 'Log in', 'POST', 200)
            await p
              .locator('main')
              .getByText('Website launch', { exact: true })
              .click()
            await text(p, 'Audit broken links').waitFor()
          }
          const [a, b] = pages,
            title = name + ' review'
          await button(a, 'Add task').click()
          await a.getByLabel('Title').fill(title)
          await select(a, 'Assignee', 'Ava Chen')
          await submit(a, 'Create task', 'POST', 201)
          await text(b, title).click()
          await select(b, 'Column', 'Done')
          const card = a
            .locator('.lane')
            .filter({ hasText: 'Done' })
            .getByText(title)
          await card.waitFor()
          await a.reload()
          await card.waitFor()
          assert.deepEqual(errors.flat(), [])
          return browser.version()
        },
      )
    } finally {
      await browser?.close()
    }
  }
}
