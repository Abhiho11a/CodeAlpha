import assert from 'node:assert/strict'
import { chrome, login, go } from './browser.js'
export default async function load({
  test,
  base,
  password,
  models,
  metrics,
  watch,
}) {
  const browser = await chrome()
  try {
    const page = await browser.newPage()
    watch(page)
    const user = await login(page, base, password)
    const board = await models.Board.findOne(),
      sample = await models.Task.findOne({ boardId: board.id })
    const count = await models.Task.countDocuments()
    const rows = Array.from({ length: 200 }, (_, i) => ({
      projectId: board.projectId,
      boardId: board.id,
      columnId: sample.columnId,
      createdBy: user._id,
      assigneeId: user._id,
      title: 'Schedule ' + i,
      priority: 'Medium',
      labels: ['QA'],
      position: i + 10,
    }))
    const offset = await models.Task.countDocuments({
      columnId: sample.columnId,
    })
    rows.forEach((t, i) => (t.position = i + offset))
    await models.Task.insertMany(rows)
    const path = '/projects/' + board.projectId
    const cookie = (await page.context().cookies()).find((c) => c.name === 'tf')
    const headers = { Cookie: 'tf=' + cookie.value }
    metrics.load = []
    for (const n of [1, 5, 10, 25, 50]) {
      const ok = await test('bounded reads ' + n, async () => {
        const samples = [],
          start = performance.now(),
          cpu = process.cpuUsage()
        let failed = 0
        await Promise.all(
          Array.from({ length: n }, async (_, index) => {
            for (let k = 0; k < 3; k++) {
              const url = [
                '/dashboard',
                path + '/dashboard',
                path + '/tasks?q=Schedule',
              ][(k + index) % 3]
              const t = performance.now(),
                r = await fetch(base + '/api/v1' + url, { headers })
              const d = await r.json()
              if (
                !r.ok ||
                (url.includes('?')
                  ? d.length !== 200
                  : url === '/dashboard'
                    ? d.tasks.length < 200
                    : d.active < 200)
              )
                failed++
              samples.push(performance.now() - t)
            }
          }),
        )
        const elapsed = performance.now() - start
        samples.sort((a, b) => a - b)
        const q = (f) => Math.round(samples[Math.ceil(samples.length * f) - 1])
        const usage = process.cpuUsage(cpu)
        const stat = {
          n,
          requests: samples.length,
          failed,
          rps: Math.round((samples.length * 1000) / elapsed),
          avg: Math.round(samples.reduce((a, b) => a + b) / samples.length),
          p50: q(0.5),
          p95: q(0.95),
          p99: q(0.99),
          rssMiB: Math.round(process.memoryUsage().rss / 1048576),
          cpuMs: Math.round((usage.system + usage.user) / 1000),
        }
        metrics.load.push(stat)
        assert.equal(failed, 0)
        assert.equal(await models.Task.countDocuments(), count + 200)
        return stat
      })
      if (!ok) break
    }
    await test(
      'browser navigation and large list search',
      async () => {
        await page.addInitScript(() => {
          window.metrics = { cls: 0 }
          for (const type of ['largest-contentful-paint', 'layout-shift'])
            new PerformanceObserver((list) => {
              for (const item of list.getEntries())
                if (item.entryType === 'layout-shift') {
                  if (!item.hadRecentInput) window.metrics.cls += item.value
                } else window.metrics.lcp = item.startTime
            }).observe({ type, buffered: true })
        })
        const requests = []
        page.on('request', (r) => {
          if (r.url().includes('/api/'))
            requests.push(
              new URL(r.url()).pathname.replace(/[a-f0-9]{24}/g, ':id'),
            )
        })
        await go(page, base + path + '/overview', 'Schedule 199')
        await page.waitForFunction(
          () => performance.getEntriesByName('first-contentful-paint').length,
        )
        const start = performance.now()
        await page.getByLabel('Search across boards').fill('Schedule 199')
        await page.locator('main .line').nth(1).waitFor({ state: 'hidden' })
        assert.equal(await page.locator('main .line').count(), 1)
        metrics.paint = {
          searchMs: Math.round(performance.now() - start),
          ...(await page.evaluate(() => ({
            ...window.metrics,
            fcp: performance.getEntriesByName('first-contentful-paint')[0]
              .startTime,
          }))),
          requests,
        }
        return metrics.paint
      },
      page,
    )
  } finally {
    await browser.close()
  }
}
