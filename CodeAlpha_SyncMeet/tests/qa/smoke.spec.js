import {
  test,
  expect,
  click,
  signup,
  start,
  enter,
  button,
  log,
  shot,
} from './fixture.js'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
const axe = readFileSync(
  createRequire(import.meta.url).resolve('axe-core/axe.min.js'),
  'utf8',
)
test('S01 routes, keyboard, layouts, axe and timings', async ({
  page: p,
  monitor,
  service,
}) => {
  await p.addInitScript(() => {
    window.metrics = { cls: 0, long: 0 }
    for (const type of ['largest-contentful-paint', 'layout-shift', 'longtask'])
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          if (type === 'layout-shift' && !e.hadRecentInput)
            window.metrics.cls += e.value
          if (type === 'longtask')
            window.metrics.long += Math.max(0, e.duration - 50)
          if (type === 'largest-contentful-paint')
            window.metrics.lcp = e.startTime
        }
      }).observe({ type, buffered: true })
  })
  await p.goto('/')
  await p.getByText('Get started').waitFor()
  await p.keyboard.press('Tab')
  expect(await p.evaluate(() => document.activeElement.tagName)).toBe('A')
  await signup(p)
  const url = await start(p)
  const sizes = [
    [360, 800],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1280, 720],
    [1440, 900],
    [1920, 1080],
  ]
  const issues = []
  for (const [key, path, match] of [
    ['home', '/', 'Collaborate'],
    ['register', '/register', 'Create account'],
    ['login', '/login', 'Sign in'],
    ['dashboard', '/dashboard', 'Welcome'],
    ['history', '/history', 'Meeting history'],
    ['create', '/create', 'Create meeting'],
    ['join', '/join', 'Join meeting'],
    ['profile', '/profile', 'Edit profile'],
    ['fallback', '/unknown', 'Page not found'],
    ['lobby', url, 'Join now'],
    ['room', url, 'Leave'],
  ]) {
    const r = await p.goto(path)
    expect(r.status()).toBe(200)
    await p.locator('main').getByText(match).first().waitFor()
    if (key === 'room') {
      await enter(p)
      await click(p, 'People')
      await button(p, 'Lock meeting').waitFor()
    }
    if (key === 'history') await p.locator('.item').first().waitFor()
    for (const [width, height] of sizes) {
      await p.setViewportSize({ width, height })
      const overflow = await p.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      )
      if (overflow) issues.push({ key, width, overflow })
      if (
        [390, 1440].includes(width) &&
        ['home', 'dashboard', 'room', 'profile'].includes(key)
      )
        await shot(p, key + '-' + width)
    }
    if (key === 'home')
      log(
        'paint',
        await p.evaluate(() => ({
          ...window.metrics,
          fcp: performance.getEntriesByName('first-contentful-paint')[0]
            ?.startTime,
          heap: performance.memory?.usedJSHeapSize,
        })),
      )
    await p.evaluate(axe)
    const v = await p.evaluate(async () =>
      (
        await window.axe.run({
          runOnly: {
            type: 'tag',
            values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'],
          },
        })
      ).violations.map((v) => ({
        id: v.id,
        nodes: v.nodes.map((n) => [n.target[0], n.failureSummary.slice(-150)]),
      })),
    )
    if (v.length) {
      issues.push({ key, v })
      await shot(p, 'axe-' + key)
    }
  }
  log('layout', { sizes: sizes.length, pages: 11, issues })
  expect(
    monitor.filter(
      (e) => e[0] === 'exception' || (e[0] === 'http' && e[1] >= 500),
    ),
  ).toEqual([])
  expect(service.db.databaseName).toMatch(/^syncmeet_qa_/)
  expect(issues).toEqual([])
})
