import {
  test,
  expect,
  signup,
  button,
  click,
  start,
  enter,
  shot,
  log,
} from './fixture.js'
const fail = (r) =>
  r.fulfill({ status: 500, json: { error: 'Service unavailable' } })
test('SM-01 failed logout offers retry', async ({ page: p, monitor }) => {
  await signup(p)
  await p.route('**/api/v1/auth/logout', fail)
  const failed = p.waitForResponse('**/api/v1/auth/logout')
  await click(p, 'Sign out')
  await failed
  await shot(p, 'logout')
  await expect(p.getByRole('alert')).toContainText(/sign out/i)
  await p.unroute('**/api/v1/auth/logout')
  await click(p, 'Retry sign out')
  await p.waitForURL('**/')
  expect(monitor.filter((e) => e[0] === 'exception')).toEqual([])
})
test('SM-02 other tab clears signed-out history', async ({
  page: p,
  context,
}) => {
  await signup(p)
  await start(p)
  await p.goto('/dashboard')
  const q = await context.newPage()
  await q.goto('/history')
  await q.getByText('Weekly review', { exact: true }).waitFor()
  await click(p, 'Sign out')
  await p.waitForURL('**/')
  await q.bringToFront()
  await shot(q, 'other-tab')
  await expect(q).toHaveURL(/\/$|\/login$/)
  await expect(q.getByText('Weekly review')).toHaveCount(0)
  await q.goBack()
  await expect(q.getByText('Weekly review')).toHaveCount(0)
})
test('SM-03 repeated create makes one record', async ({ page: p, service }) => {
  await signup(p)
  await p.goto('/create')
  await p.locator('main input').fill('Sprint review')
  const gate = Promise.withResolvers()
  let requests = 0
  await p.route('**/api/v1/meetings', async (r) => {
    requests++
    await gate.promise
    await r.continue()
  })
  try {
    await button(p, 'Create meeting').dblclick()
  } finally {
    gate.resolve()
  }
  await button(p, 'Join now').waitFor()
  await p.goto('/history')
  await p.locator('.item').first().waitFor()
  await shot(p, 'duplicate')
  const records = await service.db
    .collection('meetings')
    .countDocuments({ title: 'Sprint review' })
  log('create', { records, requests })
  expect({ records, requests }).toEqual({ records: 1, requests: 1 })
})
test('SM-04 session outage retries without misdirecting', async ({
  page: p,
}) => {
  await signup(p)
  await p.route('**/api/v1/auth/me', fail)
  await p.goto('/history')
  await p.locator('main').waitFor()
  await shot(p, 'auth-outage')
  await expect(p.getByRole('alert')).toBeVisible()
  await p.unroute('**/api/v1/auth/me')
  await click(p, 'Retry')
  await expect(p.getByText('Meeting history')).toBeVisible()
})
test('SM-05 board recovery from snapshot failure', async ({ page: p }) => {
  await signup(p)
  await start(p)
  await enter(p)
  await p.route('**/whiteboard', fail)
  await click(p, 'Board')
  await p.getByRole('alert').first().waitFor()
  await p.unroute('**/whiteboard')
  await shot(p, 'board')
  await click(p, 'Retry board')
  await p.getByText('Revision 0').waitFor()
  await p.locator('canvas').click()
  await p.getByText('Revision 1').waitFor()
})
test('SM-06 meeting rejects invalid envelope', async ({ page: p, service }) => {
  const u = await signup(p)
  const headers = { Origin: service.origin }
  const res = await p.request.post('/api/v1/meetings', { headers, data: [] })
  const user = await service.db.collection('users').findOne({ email: u.email })
  const count = await service.db
    .collection('meetings')
    .countDocuments({ hostId: user._id })
  log('array', { status: res.status(), count })
  expect([res.status(), count]).toEqual([400, 0])
})
test('SM-07 file list gives empty feedback', async ({ page: p }) => {
  await signup(p)
  await start(p)
  await enter(p)
  const loaded = p.waitForResponse('**/files')
  await click(p, 'Files')
  expect(await (await loaded).json()).toEqual([])
  await shot(p, 'files')
  await expect(p.locator('aside')).toContainText(/no files/i)
})
test('SM-08 profile validation names the field', async ({ page: p }) => {
  await signup(p)
  await p.goto('/profile')
  await p.getByLabel('Display name').fill('   ')
  await click(p, 'Edit profile')
  await expect(p.getByRole('alert')).not.toBeEmpty()
  await shot(p, 'profile-validation')
  await expect(p.getByRole('alert')).toContainText(/display name/i)
})
