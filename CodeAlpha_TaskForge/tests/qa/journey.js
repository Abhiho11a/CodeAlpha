import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { button, chrome, go, select, submit, text } from './browser.js'
export default async function journey({
  test,
  base,
  id,
  models,
  watch,
  metrics,
}) {
  const browser = await chrome()
  const {
    User,
    Project,
    ProjectMembership: Member,
    Task,
    Board,
    Column,
    Comment,
    Notification,
  } = models
  const users = [],
    errors = [],
    title = 'Release checklist',
    name = 'Community launch'
  try {
    for (const who of ['Owner', 'Manager', 'Member', 'Outsider']) {
      const page = await browser.newPage({
          viewport: { width: 1440, height: 900 },
        }),
        email = who.toLowerCase() + id + '@example.test',
        password = randomBytes(15).toString('hex')
      errors.push(watch(page))
      users.push({ page, email, password, who })
      await test(
        'register ' + who,
        async () => {
          await go(page, base + '/register', 'Create your account')
          await page.getByLabel('Full name').fill(who + ' QA')
          await page.getByLabel('Email').fill(email)
          await page.getByLabel(/Password/).fill(password)
          const data = await submit(page, 'Register', 'POST', 201)
          await text(page, 'Welcome, ' + who).waitFor()
          assert.equal(await User.countDocuments({ email }), 1)
          const stored = await User.findById(data._id).select('+passwordHash')
          assert.match(stored.passwordHash, /^\$2[aby]\$12\$/)
          await page.reload()
          await text(page, 'Welcome, ' + who).waitFor()
        },
        page,
      )
    }
    const [a, g, m, x] = users.map((u) => u.page)
    const modal = (p) => p.getByRole('dialog')
    const close = async (p) => {
      await p.keyboard.press('Escape')
      await modal(p).waitFor({ state: 'hidden' })
    }
    let path, projectId, boardId, taskId
    await test(
      'create private group with keyboard and default columns',
      async () => {
        await button(a, 'New project').press('Enter')
        assert(
          await modal(a).evaluate((d) => d.contains(document.activeElement)),
        )
        await a.getByLabel('Project name').fill(name)
        const data = await submit(a, 'Create project', 'POST', 201)
        projectId = data._id
        path = base + '/projects/' + projectId
        await button(a, 'Configure To Do').waitFor()
        assert.equal(
          await Member.countDocuments({ projectId, role: 'Owner' }),
          1,
        )
        assert.equal(await Column.countDocuments({ projectId }), 4)
      },
      a,
    )
    if (!path) throw Error('project setup failed')
    await test(
      'outsider project denial',
      async () => {
        await go(x, path, 'Retry')
        assert.equal(
          (
            await x.request.get(base + '/api/v1/projects/' + projectId)
          ).status(),
          404,
        )
        assert.equal(await x.getByText(name).count(), 0)
      },
      x,
    )
    await go(a, path + '/members', 'Team members')
    for (const { page, who, email } of users.slice(1, 3))
      await test(
        'invite and accept ' + who,
        async () => {
          await a.getByLabel('Email address').fill(email)
          await select(a, 'Role', who)
          const row = await submit(a, 'Generate private link', 'POST', 201)
          await a.locator('input[aria-label="Invitation link"]').waitFor()
          await a.waitForFunction(
            (key) =>
              document
                .querySelector('[aria-label="Invitation link"]')
                ?.value.includes(key),
            row._id,
          )
          await page.goto(await a.getByLabel('Invitation link').inputValue())
          await submit(page, 'Accept invitation', 'POST', 201)
          await text(a, who + ' QA').waitFor()
          await text(page, 'Search & filter').waitFor()
          assert.equal(await Member.countDocuments({ projectId, role: who }), 1)
          assert.equal(
            await page.evaluate(() => sessionStorage.getItem('invite')),
            null,
          )
        },
        page,
      )
    await test(
      'manager creates board, renames and configures column',
      async () => {
        await button(g, 'New board').click()
        await modal(g).getByLabel('Name').fill('Release')
        boardId = (await submit(g, 'Create', 'POST', 201))._id
        await modal(g).waitFor({ state: 'hidden' })
        await button(g, 'Rename board').click()
        await modal(g).getByLabel('Name').fill('Delivery')
        await submit(g, 'Save changes', 'PATCH', 200)
        await modal(g).waitFor({ state: 'hidden' })
        await button(g, 'New column').click()
        await modal(g).getByLabel('Name').fill('Hold')
        await submit(g, 'Create', 'POST', 201)
        await button(g, 'Configure Hold').click()
        await modal(g).getByLabel('Name').fill('Paused')
        await submit(g, 'Save changes', 'PATCH', 200)
        await button(g, 'Configure Paused').click()
        const reordered = g.waitForResponse(
          (r) => r.url().endsWith('/columns/reorder') && r.status() === 200,
        )
        await select(g, 'Column position', '2')
        await reordered
        await g.locator('.lane').nth(1).getByText('Paused').waitFor()
        assert.equal(
          (await Column.findOne({ boardId, name: 'Paused' })).position,
          1,
        )
        assert.equal((await Board.findById(boardId)).name, 'Delivery')
      },
      g,
    )
    const board = path + '/board?board=' + boardId
    await Promise.all([a, m, g].map((p) => go(p, board, 'Search & filter')))
    await test(
      'owner creates two cards and live delivery',
      async () => {
        for (const t of [title, 'Share briefing']) {
          await button(a, 'Add task').click()
          await a.getByLabel('Title').fill(t)
          await a.getByLabel(/Labels/).fill('launch, QA')
          await a.getByLabel('Due date').fill('2020-01-01')
          const data = await submit(a, 'Create task', 'POST', 201)
          if (t === title) taskId = data._id
          await text(m, t).waitFor()
          await text(g, t).waitFor()
          assert.equal((await Task.findById(data._id)).boardId, boardId)
        }
      },
      a,
    )
    await test(
      'manager assigns then reassigns and changes priority',
      async () => {
        await text(g, title).click()
        for (const person of ['Owner QA', 'Member QA']) {
          await button(g, 'Edit task').click()
          await select(g, 'Assignee', person)
          await select(g, 'Priority', 'High')
          await g.getByLabel('Due date').fill('2021-02-01')
          await submit(g, 'Save task', 'PATCH', 200)
          await modal(g)
            .getByText(new RegExp(person + ' .*High'))
            .waitFor()
          const t = await Task.findById(taskId)
          assert.equal(t.assigneeId, (await User.findOne({ name: person })).id)
          assert.deepEqual(
            [t.priority, t.dueDate, ...t.labels],
            ['High', '2021-02-01', 'launch', 'QA'],
          )
        }
        await m
          .locator('article')
          .filter({ hasText: title })
          .locator('[title="Member QA"]')
          .waitFor()
        await close(g)
      },
      g,
    )
    await test(
      'live assignment notification and read persistence',
      async () => {
        const unread = await Notification.countDocuments({
          recipientId: (await User.findOne({ name: 'Member QA' })).id,
          isRead: false,
        })
        assert(unread >= 1)
        await m
          .locator('.top a[href="/notifications"]')
          .filter({ hasText: String(unread) })
          .waitFor()
        await go(m, base + '/notifications', /Assigned to you/)
        await submit(m, 'Mark all read', 'PATCH', 200)
        await m.reload()
        await text(m, 'Mark unread').waitFor()
        assert.equal(
          await Notification.countDocuments({
            recipientId: (await User.findOne({ name: 'Member QA' })).id,
            isRead: false,
          }),
          0,
        )
        await submit(m, 'Mark unread', 'PATCH', 200)
        await submit(m, 'Mark read', 'PATCH', 200)
      },
      m,
    )
    await go(m, board, title)
    await test(
      'member discussion, owner reply, edit and removal',
      async () => {
        await text(a, title).click()
        await text(m, title).click()
        for (const [p, other, content] of [
          [m, a, 'Ready to review'],
          [a, m, 'Review approved'],
        ]) {
          await p.getByLabel('Add a comment').fill(content)
          await submit(p, 'Post comment', 'POST', 201)
          await text(other, content).waitFor()
        }
        await button(m, 'Edit').click()
        await m.getByLabel('Edit comment').fill('Reviewed')
        await submit(m, 'Save changes', 'PATCH', 200)
        await text(a, 'Reviewed').waitFor()
        assert.equal(await Comment.countDocuments({ taskId }), 2)
        m.once('dialog', (d) => d.accept())
        await submit(m, 'Delete', 'DELETE', 200)
        await text(a, 'Reviewed').waitFor({ state: 'hidden' })
        assert.equal(await Comment.countDocuments({ taskId }), 1)
      },
      m,
    )
    await test(
      'member reorder and status reflected in owner session',
      async () => {
        await select(m, 'Position', '2')
        await a.waitForFunction(() =>
          document
            .querySelectorAll('.lane:first-child article')[1]
            ?.innerText.includes('Release checklist'),
        )
        assert.equal((await Task.findById(taskId)).position, 1)
        await select(m, 'Column', 'In Progress')
        await a
          .locator('.lane')
          .filter({ hasText: 'In Progress' })
          .getByText(title)
          .waitFor()
        assert.equal(
          (await Column.findById((await Task.findById(taskId)).columnId))
            .semanticStatus,
          'working',
        )
        await close(a)
        await close(m)
        await m.reload()
        await m
          .locator('.lane')
          .filter({ hasText: 'In Progress' })
          .getByText(title)
          .waitFor()
      },
      m,
    )
    await test(
      'project filters across boards',
      async () => {
        await button(a, 'Search & filter').click()
        await a.getByLabel('Search text').fill('checklist')
        for (const [field, value] of [
          ['Assignee', 'Member QA'],
          ['Label', 'QA'],
          ['Priority', 'High'],
          ['Status', 'Open'],
        ])
          await select(a, field, value)
        await a.getByLabel('Due date').fill('2021-02-01')
        await text(a, title).waitFor()
        assert.equal(await text(a, 'Share briefing').count(), 0)
        await select(a, 'Status', 'Completed')
        await text(a, 'No matching tasks.').waitFor()
        await button(a, 'Back to board').click()
      },
      a,
    )
    await test(
      'analytics against persisted tasks',
      async () => {
        await go(a, path + '/analytics', 'Open tasks by teammate')
        const ts = await Task.find({ projectId }),
          cols = await Column.find({ projectId })
        const count = (cat) =>
          ts.filter(
            (t) => cols.find((c) => c.id === t.columnId).semanticStatus === cat,
          ).length
        const done = count('done'),
          active = ts.length - done
        const overdue = ts.filter(
          (t) =>
            t.dueDate &&
            t.dueDate < new Date().toISOString().slice(0, 10) &&
            cols.find((c) => c.id === t.columnId).semanticStatus !== 'done',
        ).length
        const api = await (
          await a.request.get(
            base + '/api/v1/projects/' + projectId + '/dashboard',
          )
        ).json()
        const stats = [
          active,
          done,
          count('working'),
          overdue,
          Math.round((100 * done) / ts.length) + '%',
        ].map(String)
        assert.deepEqual(await a.locator('.stats h2').allTextContents(), stats)
        for (const row of api.workload) {
          const u = await User.findOne({ name: row.name })
          assert.equal(
            row.count,
            ts.filter(
              (t) =>
                t.assigneeId === (u?.id ?? null) &&
                cols.find((c) => c.id === t.columnId).semanticStatus !== 'done',
            ).length,
          )
        }
        for (const row of api.priorities)
          assert.equal(
            row.count,
            ts.filter((t) => t.priority === row.name).length,
          )
        metrics.analytics = stats
        await go(m, base + '/dashboard', 'Welcome, Member')
        assert.equal(
          await m.locator('.stats h2').nth(2).innerText(),
          String(
            await Task.countDocuments({
              assigneeId: (await User.findOne({ name: 'Member QA' })).id,
            }),
          ),
        )
      },
      a,
    )
    await test(
      'logout, back button and login restore work',
      async () => {
        await button(m, 'Log out').click()
        await text(m, 'Welcome back').waitFor()
        await m.goBack()
        await text(m, 'Welcome back').waitFor()
        await m.getByLabel('Email').fill(users[2].email)
        await m.getByLabel(/Password/).fill(users[2].password)
        await submit(m, 'Log in', 'POST', 200)
        await go(m, board, title)
      },
      m,
    )
    await test(
      'delete task, child cleanup and live removal',
      async () => {
        await go(a, board, title)
        await text(a, title).click()
        a.once('dialog', (d) => d.accept())
        await submit(a, 'Delete task', 'DELETE', 200)
        await text(m, title).waitFor({ state: 'hidden' })
        assert.equal(await Task.countDocuments({ _id: taskId }), 0)
        assert.equal(await Comment.countDocuments({ taskId }), 0)
      },
      a,
    )
    await test(
      'remove empty custom column',
      async () => {
        await go(g, board, 'Search & filter')
        await button(g, 'Configure Paused').click()
        g.once('dialog', (d) => d.accept())
        await submit(g, 'Delete column', 'DELETE', 200)
        assert.equal(
          await Column.countDocuments({ boardId, name: 'Paused' }),
          0,
        )
      },
      g,
    )
    await test(
      'owner role change and removal',
      async () => {
        await go(a, path + '/members', 'Team members')
        await select(a, 'Role for Member QA', 'Manager')
        await button(m, 'New board').waitFor()
        a.once('dialog', (d) => d.accept())
        await a
          .locator('.line')
          .filter({ hasText: 'Member QA' })
          .getByText('Remove')
          .click()
        await button(m, 'Retry').waitFor()
        assert.equal(
          (
            await m.request.get(base + '/api/v1/projects/' + projectId)
          ).status(),
          404,
        )
        assert.equal(await Member.countDocuments({ projectId }), 2)
      },
      a,
    )
    await test(
      'manager leaves via settings',
      async () => {
        await go(g, path + '/settings', 'Leave project')
        g.once('dialog', (d) => d.accept())
        await submit(g, 'Leave project', 'DELETE', 200)
        assert.equal(await Member.countDocuments({ projectId }), 1)
      },
      g,
    )
    await test(
      'project archive and delete',
      async () => {
        await go(a, path + '/settings', 'Project settings')
        await select(a, 'Status', 'Archived')
        await submit(a, 'Save project', 'PATCH', 200)
        assert.equal((await Project.findById(projectId)).status, 'Archived')
        a.once('dialog', (d) => d.accept())
        await submit(a, 'Delete project', 'DELETE', 200)
        assert.equal(await Board.countDocuments({ projectId }), 0)
      },
      a,
    )
    await test('no runtime exceptions or broken assets', () =>
      assert.deepEqual(errors.flat(), []))
  } finally {
    await browser.close()
  }
}
