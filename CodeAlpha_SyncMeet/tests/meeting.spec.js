import { test, expect } from '@playwright/test'
async function signup(browser, i) {
  const page = await browser.newPage()
  await page.addInitScript(() => {
    window.captures = []
    for (const method of ['getUserMedia', 'getDisplayMedia']) {
      const native = navigator.mediaDevices[method]?.bind(
        navigator.mediaDevices,
      )
      if (native)
        navigator.mediaDevices[method] = async (options) => {
          const stream = await native(options)
          window.captures.push(...stream.getTracks())
          return stream
        }
    }
  })
  await page.goto('/register')
  await page.getByLabel('Display name').fill('Person ' + i)
  await page.getByLabel('Email').fill('p' + i + '@example.org')
  await page.getByLabel('Password').fill('password123')
  await page.getByRole('button', { name: 'Create account' }).click()
  await page.waitForURL('**/dashboard')
  return page
}
async function join(p, url) {
  if (url) await p.goto(url)
  await expect
    .poll(() =>
      p
        .locator('video')
        .first()
        .evaluate((v) => v.videoWidth),
    )
    .toBeGreaterThan(0)
  await p.getByText('Join now').click()
}
async function media(p, n) {
  await expect
    .poll(
      () =>
        p
          .locator('video')
          .evaluateAll(
            (vs) =>
              vs.filter(
                (v) =>
                  !v.muted &&
                  v.videoWidth &&
                  v.currentTime > 0 &&
                  ['audio', 'video'].every((k) =>
                    v.srcObject
                      ?.getTracks()
                      .some(
                        (t) =>
                          t.kind === k && !t.muted && t.readyState === 'live',
                      ),
                  ),
              ).length,
          ),
      { timeout: 20000 },
    )
    .toBe(n)
}
test('mesh receives live audio and video', async ({ browser }) => {
  const [a, b] = await Promise.all([0, 1].map((i) => signup(browser, i)))
  await a.getByRole('button', { name: 'Create meeting' }).click()
  await join(a)
  await join(b, a.url())
  await Promise.all([a, b].map((p) => media(p, 1)))
  const [c, d] = await Promise.all([2, 3].map((i) => signup(browser, i)))
  await Promise.all([c, d].map((p) => join(p, a.url())))
  await Promise.all([a, b, c, d].map((p) => media(p, 3)))
  for (const k of ['camera', 'microphone']) {
    await a.getByLabel('Disable ' + k).click()
    await b
      .getByText(
        new RegExp('Person 0.*' + (k === 'camera' ? 'camera off' : 'muted')),
      )
      .waitFor({ timeout: 5000 })
    await a.getByLabel('Enable ' + k).click()
    await a.getByLabel('Disable ' + k).waitFor({ timeout: 5000 })
  }
  await a.getByLabel('Disable camera').click()
  await expect(b.getByText(/Person 0.*camera off/)).toBeVisible()
  await a.getByLabel('Share screen').click()
  await b.getByText(/Person 0.*presenting/).waitFor({ timeout: 8000 })
  await expect(b.getByLabel('Share screen')).toBeDisabled()
  expect(
    await a.evaluate(() =>
      window.captures.some(
        (t) => t.readyState === 'live' && t.getSettings().displaySurface,
      ),
    ),
  ).toBe(true)
  const before = await b
    .locator('.presenting video')
    .evaluate((v) => v.getVideoPlaybackQuality().totalVideoFrames)
  await expect
    .poll(() =>
      b
        .locator('.presenting video')
        .evaluate((v) => v.getVideoPlaybackQuality().totalVideoFrames),
    )
    .toBeGreaterThan(before + 3)
  await a.getByLabel('Stop sharing').click()
  await expect(b.locator('.presenting')).toHaveCount(0)
  await expect(a.getByLabel('Enable camera')).toBeVisible()
  await a.getByLabel('Enable camera').click()
  const panel = (page, name) =>
    page.getByRole('button', { name, exact: true }).click({ timeout: 5000 })
  await panel(a, 'Chat')
  await a.getByPlaceholder('Message everyone').fill('Hello team')
  await panel(a, 'Send')
  await expect(b.getByLabel('Chat')).toContainText('1')
  await panel(b, 'Chat')
  await expect(b.getByText('Hello team')).toBeVisible()
  await panel(a, 'Files')
  await panel(b, 'Files')
  await a
    .getByLabel('Upload file')
    .setInputFiles({
      name: 'report.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('secret'),
    })
  const download = b.waitForEvent('download', { timeout: 10000 })
  await b.getByText('Download').click({ timeout: 6000 })
  const file = await download
  expect(file.suggestedFilename()).toBe('report.txt')
  await panel(a, 'Board')
  await panel(b, 'Board')
  await expect(a.getByText('Revision 0')).toBeVisible()
  await a.locator('canvas').click({ position: { x: 50, y: 50 } })
  await expect(b.getByText('Revision 1')).toBeVisible()
  await panel(d, 'Leave')
  await expect(d).toHaveURL(/dashboard/)
  await media(a, 2)
  await join(d, a.url())
  await panel(d, 'Board')
  await expect(d.getByText('Revision 1')).toBeVisible()
  await panel(c, 'Board')
  await expect(c.getByText('Revision 1')).toBeVisible()
  await panel(d, 'Leave')
  await expect(d).toHaveURL(/dashboard/)
  await media(a, 2)
  a.once('dialog', (d) => d.accept())
  await panel(a, 'End meeting')
  for (const p of [a, b, c]) await expect(p).toHaveURL(/dashboard/)
  for (const p of [a, b, c, d])
    await expect
      .poll(() =>
        p.evaluate(() =>
          window.captures.every((t) => t.readyState === 'ended'),
        ),
      )
      .toBe(true)
})
