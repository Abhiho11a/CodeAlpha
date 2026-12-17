import assert from 'node:assert/strict'
import { chrome, login, go, button, text, submit, select } from './browser.js'
export default async function faults({
  base,
  models,
  password,
  test,
  root,
  run,
  watch,
  metrics,
}) {
  const browser = await chrome()
  try {
    const p = await (await browser.newContext()).newPage(),
      other = await browser.newPage()
    const errors = watch(p)
    watch(other)
    const owner = await login(p, base, password)
    await login(other, base, password, 'leo')
    const project = await models.Project.findOne({ name: 'Website launch' })
    const path = base + '/projects/' + project.id
    await test(
      'dashboard 500 retry',
      async () => {
        const endpoint = '**/api/v1/dashboard'
        await p.route(endpoint, (r) =>
          r.fulfill({
            status: 500,
            json: { error: 'Temporarily unavailable' },
          }),
        )
        await go(p, base + '/dashboard', 'Retry')
        await p.unroute(endpoint)
        await button(p, 'Retry').click()
        await text(p, 'Welcome, Mira').waitFor()
      },
      p,
    )
    await test(
      'empty dashboard and cancelled project modal',
      async () => {
        await p.route('**/api/v1/dashboard', (r) =>
          r.fulfill({ json: { tasks: [], projects: [], activity: [] } }),
        )
        await go(p, base + '/projects', /Create your first project/)
        await button(p, 'New project').click()
        await p.keyboard.press('Escape')
        assert.equal(await p.getByRole('dialog').count(), 0)
        await p.unroute('**/api/v1/dashboard')
      },
      p,
    )
    await test(
      'aborted request recovery',
      async () => {
        await p.route('**/api/v1/invitations/me', (r) =>
          r.abort('internetdisconnected'),
        )
        await go(p, base + '/invitations', 'Retry')
        await p.unroute('**/api/v1/invitations/me')
        await Promise.race([
          button(p, 'Retry').click(),
          p.getByText(/Open the private/).waitFor(),
        ])
        await p.getByText(/Open the private/).waitFor()
      },
      p,
    )
    await test(
      'empty invitation list explains state',
      async () => {
        await p.route('**/api/v1/invitations/me', (r) =>
          r.fulfill({ json: [] }),
        )
        await go(p, base + '/invitations', /Open the private/)
        assert.match(await p.locator('main').innerText(), /no invitations/i)
      },
      p,
    )
    await p.unroute('**/api/v1/invitations/me')
    await test(
      'empty comment thread renders',
      async () => {
        await p.route('**/api/v1/tasks/*/comments', (r) =>
          r.fulfill({ json: [] }),
        )
        await go(p, path, 'Audit broken links')
        await text(p, 'Audit broken links').click()
        await text(p, 'No comments yet.').waitFor()
        await p.unroute('**/api/v1/tasks/*/comments')
      },
      p,
    )
    await test(
      'profile success cleared on failed edit',
      async () => {
        await go(p, base + '/settings', 'User settings')
        await p.getByLabel('Name', { exact: true }).fill('Mira Q')
        await submit(p, 'Save changes', 'PATCH', 200)
        await text(p, 'Profile saved.').waitFor()
        await p.getByLabel('Name', { exact: true }).fill('   ')
        await button(p, 'Save changes').click()
        await p.getByRole('alert').waitFor()
        assert.equal(await text(p, 'Profile saved.').count(), 0)
        assert.equal((await models.User.findById(owner._id)).name, 'Mira Q')
      },
      p,
    )
    await test(
      'board URL for missing task has useful feedback',
      async () => {
        await go(p, path + '/board?task=' + '0'.repeat(24), 'Search & filter')
        assert.match(
          await p.locator('main').innerText(),
          /task (not found|unavailable)/i,
        )
      },
      p,
    )
    await test(
      'board URL for missing board has useful feedback',
      async () => {
        await go(p, path + '/board?board=bad', 'Search & filter')
        assert.match(
          await p.locator('main').innerText(),
          /board (not found|unavailable)/i,
        )
      },
      p,
    )
    await test(
      'in-progress project draft survives teammate change',
      async () => {
        await go(p, path + '/settings', 'Project settings')
        await p.getByLabel('Project name').fill('Unsaved winter draft')
        await go(other, path, 'Audit broken links')
        const refreshed = p.waitForResponse(
          async (r) =>
            r.url().endsWith('/projects/' + project.id) &&
            r.status() === 200 &&
            r.request().method() === 'GET' &&
            r.json().then((d) => d.version > 0),
        )
        await button(other, 'Add task').click()
        await other.getByLabel('Title').fill('Confirm dates')
        await submit(other, 'Create task', 'POST', 201)
        await refreshed
        await p.waitForFunction(
          () =>
            document.querySelector('input[name=name]')?.value !==
              'Unsaved winter draft' ||
            document.body.innerText.includes('New changes available'),
        )
        assert.equal(
          await p.getByLabel('Project name').inputValue(),
          'Unsaved winter draft',
        )
        assert(await button(p, 'Save project').isDisabled())
        await button(p, 'Discard draft and reload').click()
        assert.equal(
          await p.getByLabel('Project name').inputValue(),
          'Website launch',
        )
      },
      p,
    )
    await test(
      'network interruption and reconnection',
      async () => {
        await go(p, path, 'Confirm dates')
        await p.context().setOffline(true)
        await button(other, 'Add task').click()
        await other.getByLabel('Title').fill('Check venue')
        await submit(other, 'Create task', 'POST', 201)
        await p.context().setOffline(false)
        await text(p, 'Check venue').waitFor()
      },
      p,
    )
    await p.context().setOffline(false)
    await test(
      'rapid submit and literal text rendered safely',
      async () => {
        await go(p, path, 'Check venue')
        await button(p, 'Add task').click()
        const title = 'QA <mark>Budget & costs</mark> Ω'
        await p.getByLabel('Title').fill(title)
        await button(p, 'Create task').dblclick()
        await text(p, title).waitFor()
        assert.equal(await p.locator('article mark').count(), 0)
        assert.equal(await models.Task.countDocuments({ title }), 1)
        await p.reload()
        await text(p, title).waitFor()
      },
      p,
    )
    await test(
      'navigation search and personal filter',
      async () => {
        await p.getByLabel('Search projects').fill('mobile')
        await p.locator('.search').getByText('Mobile beta').click()
        await text(p, 'Recruit pilot users').waitFor()
        await go(p, base + '/tasks', /Show/)
        await select(p, 'Show', 'Completed')
        assert(
          (await p.locator('main .line').allInnerTexts()).every((s) =>
            /Completed/.test(s),
          ),
        )
        await p.goBack()
        await text(p, 'Recruit pilot users').waitFor()
        await p.goForward()
        await p.locator('main h1').getByText('My tasks').waitFor()
      },
      p,
    )
    await test(
      'last full notification page stops at exactly fifty',
      async () => {
        const recipientId = owner._id
        const count = await models.Notification.countDocuments({ recipientId })
        await models.Notification.insertMany(
          Array.from({ length: 50 - count }, (_, i) => ({
            recipientId,
            message: 'Reminder ' + i,
            type: 'assignment',
            projectId: project.id,
          })),
        )
        await go(p, base + '/notifications', 'Mark all read')
        assert.equal(await p.locator('main .line').count(), 50)
        assert(await button(p, 'Next').isDisabled())
      },
      p,
    )
    await test(
      'notification pagination forwards and backwards',
      async () => {
        await models.Notification.create({
          recipientId: owner._id,
          message: 'Latest reminder',
          type: 'assignment',
          projectId: project.id,
        })
        await go(p, base + '/notifications', /Latest reminder/)
        await button(p, 'Next').click()
        await p.locator('main .line').nth(1).waitFor({ state: 'hidden' })
        await button(p, 'Previous').click()
        await p.getByText(/Latest reminder/).waitFor()
      },
      p,
    )
    await test(
      'invalid saved invitation does not crash page',
      async () => {
        await p.evaluate(() => sessionStorage.setItem('invite', '{'))
        await p.goto(base + '/invitations')
        await p.getByText(/Open the private/).waitFor()
      },
      p,
    )
    metrics.runtime = errors
    await test('no unexpected exceptions during recovery', () =>
      assert.deepEqual(errors, []))
    await p.evaluate(() => sessionStorage.clear())
    await test(
      'nested page refresh recovers after logout in second tab',
      async () => {
        await go(p, path, 'Check venue')
        const tab = await p.context().newPage()
        await go(tab, base + '/projects', 'New project')
        await button(tab, 'Log out').click()
        await text(tab, 'Welcome back').waitFor()
        await p.reload()
        await text(p, 'Welcome back').waitFor()
        await tab.close()
      },
      p,
    )
    // Trace an anonymous static page only. Authenticated traces could include private headers.
    await test(
      'public trace and keyboard navigation',
      async () => {
        await p.context().clearCookies()
        await p.goto('about:blank')
        await p.context().tracing.start({ screenshots: true, snapshots: true })
        try {
          await go(p, base + '/', /Plan smarter/)
          await p.keyboard.press('Tab')
          assert.equal(
            await p.evaluate(() => document.activeElement.tagName),
            'A',
          )
        } finally {
          await p
            .context()
            .tracing.stop({ path: root + '/traces/' + run + '-landing.zip' })
        }
      },
      p,
    )
  } finally {
    await browser.close()
  }
}
