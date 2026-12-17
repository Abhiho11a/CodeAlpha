import { chrome, go, login, button } from './browser.js'
import assert from 'node:assert/strict'
import axe from 'axe-core'
export default async function views({
  test,
  base,
  password,
  models,
  metrics,
  root,
  run,
  watch,
}) {
  const browser = await chrome()
  try {
    const project = await models.Project.findOne({ name: 'Website launch' }),
      P = '/projects/' + project.id
    const task = await models.Task.findOne({ projectId: project.id })
    const screens = [
      ['/dashboard', 'Welcome, Mira'],
      ['/projects', 'New project'],
      ['/tasks', /Show/],
      ['/notifications', 'Mark all read'],
      ['/invitations', /Open the private/],
      ['/settings', 'User settings'],
      [P, 'Audit broken links'],
      [P + '/board', 'Search & filter'],
      [P + '/overview', 'Search across boards'],
      [P + '/members', 'Team members'],
      [P + '/activity', 'Recent activity'],
      [P + '/analytics', 'Open tasks by teammate'],
      [P + '/settings', 'Project settings'],
    ]
    const cases = [
      ...screens,
      [P + '/other', 'Page not found'],
      ['/other', 'Page not found'],
      ['/projects/bad', 'Retry'],
      ['/projects/' + '0'.repeat(24), 'Retry'],
      [P + '/board?task=' + task.id, 'Discussion'],
      [P + '/board?board=' + task.boardId, 'Add task'],
      ['/', 'Welcome, Mira'],
      ['/login', 'Welcome, Mira'],
      ['/register', 'Welcome, Mira'],
    ]
    metrics.axe = {}
    metrics.render = []
    const sizes = [
      [360, 800],
      [390, 844],
      [768, 1024],
      [1024, 768],
      [1280, 720],
      [1440, 900],
      [1920, 1080],
    ]
    for (const [width, height] of [
      [1440, 900],
      [390, 844],
    ]) {
      const p = await browser.newPage({ viewport: { width, height } })
      const errors = watch(p),
        consoleErrors = []
      p.on('console', (msg) => {
        if (
          msg.type() === 'error' &&
          !/^Failed to load resource: the server responded with a status of (400|401|404)/.test(
            msg.text(),
          )
        )
          consoleErrors.push(msg.text())
      })
      const visit = async (path, marker, guest = false) => {
        const title = path
          .replace(P, '/projects/:id')
          .replace(/[0-9a-f]{24}/g, ':key')
        await test(
          (guest ? 'guest ' : 'signed ') + title + ' ' + width,
          async () => {
            const before = errors.length
            await go(p, base + path, marker)
            await p.evaluate(() => document.fonts.ready)
            const dims = []
            for (const [w, h] of width === 1440 ? sizes : [[width, height]]) {
              await p.setViewportSize({ width: w, height: h })
              const result = await p.evaluate(async () => {
                await new Promise(requestAnimationFrame)
                return [
                  document.documentElement.scrollWidth - innerWidth,
                  document.body.innerText.length,
                ]
              })
              if (result[0] > 1 || !result[1]) dims.push([w, ...result])
            }
            await p.setViewportSize({ width, height })
            assert.deepEqual(errors.slice(before), [])
            assert.deepEqual(dims, [])
            if (guest && path !== '/' && path !== '/register')
              assert.equal(new URL(p.url()).pathname, '/login')
            if (path === P + '/board' || (guest && path === '/'))
              await p.screenshot({
                path:
                  root +
                  '/screenshots/' +
                  run +
                  '-' +
                  width +
                  (guest ? '-landing' : '-board') +
                  '.png',
              })
            metrics.render.push([
              title,
              width,
              await p.evaluate(() =>
                Math.round(
                  performance.getEntriesByType('navigation')[0]
                    .domContentLoadedEventEnd,
                ),
              ),
              await p.evaluate(
                () =>
                  performance
                    .getEntriesByType('resource')
                    .filter((r) => r.name.includes('/api/')).length,
              ),
            ])
          },
          p,
        )
        if (
          width === 1440 &&
          ((guest && ['/', '/login', '/register'].includes(path)) ||
            (!guest && screens.some((r) => r[0] === path)))
        ) {
          await test(
            'axe ' + title,
            async () => {
              await p.evaluate(axe.source)
              const violations = await p.evaluate(async () =>
                (
                  await window.axe.run({
                    runOnly: {
                      type: 'tag',
                      values: [
                        'wcag2a',
                        'wcag2aa',
                        'wcag21a',
                        'wcag21aa',
                        'wcag22aa',
                      ],
                    },
                  })
                ).violations.map((v) => [
                  v.id,
                  v.nodes.length,
                  v.nodes[0].target,
                  v.nodes[0].failureSummary.slice(0, 220),
                ]),
              )
              metrics.axe[title] = violations
              assert.deepEqual(
                violations.map((v) => v[0]),
                [],
              )
            },
            p,
          )
        }
      }
      for (const [path, marker] of [
        ['/', /Plan smarter/],
        ['/login', 'Welcome back'],
        ['/register', 'Create your account'],
        ['/invite/bad#invalid', 'Welcome back'],
      ])
        await visit(path, marker, true)
      if (width === 1440) {
        for (const mode of ['guest', 'invalid', 'expired']) {
          if (mode === 'invalid')
            await p
              .context()
              .addCookies([{ name: 'tf', value: 'invalid', url: base }])
          if (mode === 'expired') {
            const u = await login(p, base, password)
            await models.Session.updateMany(
              { userId: u._id },
              { expiresAt: new Date(0) },
            )
          }
          for (const [path] of screens)
            await test(
              mode + ' redirect ' + path.replace(P, '/projects/:id'),
              async () => {
                await go(p, base + path, 'Welcome back')
                assert.equal(new URL(p.url()).pathname, '/login')
              },
              p,
            )
        }
      }
      await login(p, base, password)
      for (const [path, marker] of cases) await visit(path, marker)
      if (width === 390)
        await test(
          'mobile sidebar navigation',
          async () => {
            await button(p, 'Menu').click()
            await p.locator('aside').getByText('My tasks').click()
            await p.locator('main h1').getByText('My tasks').waitFor()
          },
          p,
        )
      await test('unexpected console errors ' + width, () =>
        assert.deepEqual(consoleErrors, []),
      )
      await p.close()
    }
  } finally {
    await browser.close()
  }
}
