import {
  test,
  expect,
  signup,
  start,
  enter,
  button,
  click,
  shot,
  log,
} from './fixture.js'
test('R02 denied permissions and receive only entry', async ({
  page: p,
  context,
  service,
}) => {
  const cdp = await context.newCDPSession(p)
  const { targetInfo } = await cdp.send('Target.getTargetInfo')
  for (const name of ['microphone', 'camera'])
    await cdp.send('Browser.setPermission', {
      permission: { name },
      setting: 'denied',
      browserContextId: targetInfo.browserContextId,
      origin: service.origin,
    })
  await signup(p)
  await start(p)
  await expect(p.getByRole('alert')).toContainText(/unavailable/)
  await button(p, 'Enable microphone').waitFor()
  await button(p, 'Enable camera').waitFor()
  await enter(p)
  await expect(button(p, 'People')).toHaveText('1')
  await shot(p, 'denied')
  await click(p, 'Leave')
  await p.waitForURL('**/dashboard')
})
test('R03 empty history, interrupted upload and recovery', async ({
  page: p,
  service,
  context,
}) => {
  await context.grantPermissions(['camera', 'microphone'])
  await signup(p)
  await p.getByText(/will appear here/).waitFor()
  await p.route('**/meetings/me', (r) => r.abort('internetdisconnected'))
  await p.goto('/history')
  await expect(p.getByText('Failed to fetch')).toBeVisible()
  await p.unroute('**/meetings/me')
  await p.reload()
  await p.getByText(/will appear here/).waitFor()
  await p.goto('/create')
  await start(p)
  await enter(p)
  await click(p, 'Files')
  const file = {
    name: 'work.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('work'),
  }
  await p.route('**/files', (r) =>
    r.request().method() === 'POST'
      ? r.abort('internetdisconnected')
      : r.continue(),
  )
  await p.getByLabel('Upload file').setInputFiles(file)
  await expect(p.getByRole('alert')).toContainText('Failed to fetch')
  expect(
    await service.db
      .collection('sharedfiles')
      .countDocuments({ originalName: 'work.txt' }),
  ).toBe(0)
  await p.unroute('**/files')
  await click(p, 'Dismiss')
  await p.getByLabel('Upload file').setInputFiles(file)
  await p.getByText('work.txt').waitFor()
  await click(p, 'Delete')
  await expect(p.getByText('work.txt')).toHaveCount(0)
  log('upload', { interrupted: 0, retry: 1 })
})
