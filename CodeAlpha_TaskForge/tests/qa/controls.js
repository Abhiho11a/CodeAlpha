import assert from 'node:assert/strict'
import { chrome, login, go, button, text, submit } from './browser.js'
import { readFileSync, readdirSync } from 'node:fs'
export default async function controls({
  test,
  base,
  id,
  password,
  models,
  watch,
  metrics,
}) {
  const browser = await chrome()
  try {
    const p = await browser.newPage()
    const errors = watch(p)
    const u = await login(p, base, password)
    const project = await models.Project.findOne({ name: 'Website launch' })
    const projectId = project.id,
      path = base + '/projects/' + projectId
    await test('asset and session configuration', async () => {
      const cookies = await p.context().cookies()
      const session = cookies.find((c) => c.name === 'tf')
      assert(session.httpOnly && session.secure && session.sameSite === 'Lax')
      const response = await p.request.get(base + '/api/v1/auth/me', {
        headers: { Origin: base },
      })
      const h = response.headers()
      assert.equal(h['access-control-allow-origin'], base)
      assert.equal(h['access-control-allow-credentials'], 'true')
      assert(
        h['content-security-policy'] &&
          h['x-content-type-options'] === 'nosniff',
      )
      for (const file of readdirSync('client/dist/assets')) {
        const source = readFileSync('client/dist/assets/' + file, 'utf8')
        for (const marker of [
          password,
          process.env.JWT_SECRET,
          'mongodb://',
          'mongodb+srv://',
        ])
          assert(!source.includes(marker))
      }
    })
    await test('client validation and invalid credentials', async () => {
      const page = await browser.newPage()
      await go(page, base + '/register', 'Create your account')
      await button(page, 'Register').click()
      await page.getByRole('alert').first().waitFor()
      await go(page, base + '/login', 'Welcome back')
      await page.getByLabel('Email').fill('nobody' + id + '@example.test')
      await page.getByLabel(/Password/).fill(password)
      await submit(page, 'Log in', 'POST', 401)
      await text(page, 'Invalid credentials').waitFor()
      await page.close()
    })
    await test(
      'create then revoke pending invitation',
      async () => {
        await go(p, path + '/members', 'Team members')
        await p.getByLabel('Email address').fill('guest' + id + '@example.test')
        const link = await submit(p, 'Generate private link', 'POST', 201)
        await p.getByLabel('Invitation link').waitFor()
        const stored = await models.Invitation.findById(link._id).select(
          '+tokenHash',
        )
        assert(stored.tokenHash && stored.tokenHash !== link.token)
        p.once('dialog', (d) => d.accept())
        await submit(p, 'Revoke', 'POST', 201)
        await button(p, 'Revoke').waitFor({ state: 'hidden' })
        assert.equal(
          (await models.Invitation.findById(link._id)).status,
          'Revoked',
        )
      },
      p,
    )
    await test(
      'signed out private link survives sign-in and refresh',
      async () => {
        const signedOut = await browser.newPage()
        const email = 'join' + id + '@example.test'
        await p.getByLabel('Email address').fill(email)
        await submit(p, 'Generate private link', 'POST', 201)
        await p.getByLabel('Invitation link').waitFor()
        const link = await p.getByLabel('Invitation link').inputValue()
        await signedOut.goto(link)
        await text(signedOut, 'Welcome back').waitFor()
        await signedOut.reload()
        await text(signedOut, 'Create an account').click()
        await signedOut.getByLabel('Email').fill(email)
        await signedOut.getByLabel('Full name').fill('Guest QA')
        await signedOut.getByLabel(/Password/).fill(password)
        await submit(signedOut, 'Register', 'POST', 201)
        await button(signedOut, 'Accept invitation').waitFor()
        await signedOut.reload()
        await submit(signedOut, 'Accept invitation', 'POST', 201)
        await text(signedOut, 'Search & filter').waitFor()
        await go(signedOut, path + '/settings', 'Leave project')
        signedOut.once('dialog', (d) => d.accept())
        await submit(signedOut, 'Leave project', 'DELETE', 200)
        await signedOut.close()
      },
      p,
    )
    await test(
      'activity pagination and stable boundaries',
      async () => {
        const n = await models.ActivityLog.countDocuments({ projectId })
        await models.ActivityLog.insertMany(
          Array.from({ length: 52 - n }, (_, i) => ({
            projectId,
            actorId: u._id,
            actor: u.name,
            action: 'task:updated',
            entityType: 'Task',
            metadata: { title: 'Progress ' + i },
          })),
        )
        await go(p, path + '/activity', 'Recent activity')
        assert.equal(await p.locator('main .line').count(), 50)
        await button(p, 'Next').click()
        await button(p, 'Previous').waitFor()
        await p.waitForFunction(
          () => document.querySelectorAll('main .line').length === 2,
        )
        assert(await button(p, 'Next').isDisabled())
        await button(p, 'Previous').click()
        await p.waitForFunction(
          () => document.querySelectorAll('main .line').length === 50,
        )
      },
      p,
    )
    await test(
      'cancel project deletion',
      async () => {
        await go(p, path + '/settings', 'Project settings')
        p.once('dialog', (d) => d.dismiss())
        await button(p, 'Delete project').click()
        await p.reload()
        await text(p, 'Project settings').waitFor()
        assert(await models.Project.exists({ _id: projectId }))
      },
      p,
    )
    await test(
      'failed optimistic move rolls back',
      async () => {
        const title = 'Audit broken links'
        await go(p, path, title)
        await text(p, title).click()
        const task = await models.Task.findOne({ projectId, title })
        await p.route('**/api/v1/tasks/*/move', (r) =>
          r.fulfill({ status: 500, json: { error: 'Movement unavailable' } }),
        )
        const moved = p.waitForResponse(
          (r) => r.url().endsWith('/move') && r.status() === 500,
        )
        await p
          .getByRole('combobox', { name: 'Column' })
          .selectOption({ label: 'Done' })
        await moved
        await p.locator('.board[aria-busy=false]').waitFor()
        await p
          .locator('.lane')
          .filter({ hasText: 'To Do' })
          .getByText(title)
          .waitFor()
        assert.equal(
          (await models.Task.findById(task.id)).columnId,
          task.columnId,
        )
        await p.unroute('**/api/v1/tasks/*/move')
        await p.keyboard.press('Escape')
      },
      p,
    )
    await test(
      'slow API then empty task list recovers',
      async () => {
        let release
        const gate = new Promise((resolve) => (release = resolve))
        await p.route('**/api/v1/dashboard', async (r) => {
          await gate
          return r.fulfill({ json: { tasks: [], projects: [], activity: [] } })
        })
        try {
          await p.goto(base + '/tasks')
          await p.getByRole('status').waitFor()
        } finally {
          release()
        }
        await text(p, 'No matching tasks.').waitFor()
        await p.unroute('**/api/v1/dashboard')
        await p.reload()
        await p.locator('main .line').first().waitFor()
      },
      p,
    )
    await test('independent references and dense positions', async () => {
      const ms = await models.ProjectMembership.find({ projectId }),
        boards = await models.Board.find({ projectId }),
        cols = await models.Column.find({ projectId }),
        tasks = await models.Task.find({ projectId }),
        comments = await models.Comment.find({ projectId })
      assert.equal(
        ms.filter((m) => m.role === 'Owner' && m.userId === project.ownerId)
          .length,
        1,
      )
      assert.equal(new Set(ms.map((m) => m.userId)).size, ms.length)
      for (const t of tasks) {
        assert(cols.some((c) => c.id === t.columnId && c.boardId === t.boardId))
        assert(boards.some((b) => b.id === t.boardId))
        assert(ms.some((m) => m.userId === t.assigneeId))
        assert(t.createdAt instanceof Date && t.updatedAt >= t.createdAt)
      }
      for (const c of cols) {
        const positions = tasks
          .filter((t) => t.columnId === c.id)
          .map((t) => t.position)
          .sort((a, b) => a - b)
        assert.deepEqual(
          positions,
          positions.map((_, i) => i),
        )
      }
      assert(comments.every((c) => tasks.some((t) => t.id === c.taskId)))
      assert(
        (await models.ProjectMembership.collection.indexes()).some(
          (i) => i.unique && i.key.projectId && i.key.userId,
        ),
      )
      metrics.integrity = {
        members: ms.length,
        boards: boards.length,
        columns: cols.length,
        tasks: tasks.length,
        comments: comments.length,
      }
      return metrics.integrity
    })
    await test('no uncaught page exceptions', () =>
      assert.deepEqual(errors, []))
  } finally {
    await browser.close()
  }
}
