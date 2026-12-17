import { test, expect, signup, log } from './fixture.js'
test('L01 bounded history traffic keeps record counts stable', async ({
  page,
  service,
}) => {
  const d = await signup(page)
  const { db, origin } = service
  const user = await db.collection('users').findOne({ email: d.email })
  const headers = { Origin: origin }
  for (let i = 0; i < 40; i++) {
    const res = await page.request.post('/api/v1/meetings', {
      headers,
      data: { title: 'Workshop ' + i },
    })
    expect(res.status()).toBe(201)
  }
  const collection = db.collection('meetings')
  const queryStart = performance.now()
  expect(await collection.countDocuments({ hostId: user._id })).toBe(40)
  log('dbRead', { count: 40, ms: performance.now() - queryStart })
  for (const concurrency of [1, 5, 10, 25, 50]) {
    const times = []
    const mem = process.memoryUsage().rss,
      cpu = process.cpuUsage(),
      start = performance.now()
    let errors = 0
    for (let batch = 0; batch < 2; batch++)
      await Promise.all(
        Array.from({ length: concurrency }, async () => {
          const t = performance.now()
          const r = await page.request.get('/api/v1/meetings/me')
          if (r.status() !== 200 || (await r.json()).length !== 40) errors++
          times.push(performance.now() - t)
        }),
      )
    const elapsed = performance.now() - start,
      used = process.cpuUsage(cpu)
    times.sort((a, b) => a - b)
    const p = (q) =>
      Math.round(times[Math.ceil(times.length * q) - 1] * 10) / 10
    log('load', {
      concurrency,
      n: times.length,
      errors,
      avg: Math.round(times.reduce((a, b) => a + b) / times.length),
      median: p(0.5),
      p95: p(0.95),
      p99: p(0.99),
      rps: Math.round((times.length * 1000) / elapsed),
      cpuMs: Math.round((used.user + used.system) / 1000),
      rssDeltaMB: Math.round((process.memoryUsage().rss - mem) / 1048576),
    })
    expect(errors).toBe(0)
  }
  expect(await collection.countDocuments({ hostId: user._id })).toBe(40)
})
