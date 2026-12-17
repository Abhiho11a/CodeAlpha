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
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
const hash = (b) => createHash('sha256').update(b).digest('hex')
async function instrument(p) {
  await p.addInitScript(() => {
    window.peers = []
    window.sockets = []
    const PC = window.RTCPeerConnection,
      WS = window.WebSocket
    window.RTCPeerConnection = class extends PC {
      constructor(...args) {
        super(...args)
        window.peers.push(this)
      }
    }
    window.WebSocket = class extends WS {
      constructor(...args) {
        super(...args)
        window.sockets.push(this)
      }
    }
  })
}
async function stats(p) {
  return p.evaluate(async () =>
    Promise.all(
      window.peers
        .filter((pc) => pc.connectionState !== 'closed')
        .map(async (pc) => {
          const stats = [...(await pc.getStats()).values()]
          const inbound = (k) =>
            stats.find((s) => s.type === 'inbound-rtp' && s.kind === k)
          const t = stats.find((s) => s.type === 'transport')
          return {
            state: pc.connectionState,
            ice: pc.iceConnectionState,
            local: pc.localDescription?.type,
            remote: pc.remoteDescription?.type,
            dtls: t?.dtlsState,
            cipher: t?.srtpCipher,
            audio: inbound('audio')?.bytesReceived,
            video: inbound('video')?.bytesReceived,
            frames: inbound('video')?.framesDecoded,
          }
        }),
    ),
  )
}
async function check(p, n) {
  await expect
    .poll(
      async () =>
        (await stats(p)).filter(
          (s) =>
            s.state === 'connected' &&
            ['completed', 'connected'].includes(s.ice) &&
            s.local !== s.remote &&
            s.dtls === 'connected' &&
            s.cipher &&
            s.audio > 0 &&
            s.video > 0 &&
            s.frames > 0,
        ).length,
      { timeout: 18000 },
    )
    .toBe(n)
  log('rtc', { stats: await stats(p) })
}
test('M02 continuous two-way media and chat over one minute', async ({
  page: host,
  browser,
  service,
}) => {
  const context = await browser.newContext({ baseURL: service.origin })
  try {
    const guest = await context.newPage()
    const pages = [host, guest]
    await Promise.all(pages.map(instrument))
    await Promise.all([signup(host, 'Dev Shah'), signup(guest, 'Ria Sen')])
    const url = await start(host)
    await enter(host)
    await enter(guest, url)
    await Promise.all(pages.map((p) => check(p, 1)))
    await Promise.all(pages.map((p) => click(p, 'Chat')))
    const sample = async () =>
      Promise.all(
        pages.map(async (p) => {
          const peers = await stats(p)
          expect(peers).toHaveLength(1)
          return peers[0]
        }),
      )
    const started = performance.now()
    let previous = await sample()
    for (let i = 0; i < 6; i++) {
      await delay(10000)
      const current = await sample()
      log('continuous', {
        elapsedMs: Math.round(performance.now() - started),
        rss: process.memoryUsage().rss,
        current,
      })
      for (const [index, peer] of current.entries()) {
        expect(peer.state).toBe('connected')
        for (const field of ['audio', 'video', 'frames'])
          expect(peer[field]).toBeGreaterThan(previous[index][field])
      }
      const sender = pages[i % 2]
      const text = 'Audio check ' + i
      await sender.getByPlaceholder('Message everyone').fill(text)
      await click(sender, 'Send')
      await expect(
        pages[1 - (i % 2)].getByText(text, { exact: true }),
      ).toBeVisible()
      previous = current
    }
    host.once('dialog', (d) => d.accept())
    await click(host, 'End meeting')
    await guest.waitForURL('**/dashboard')
  } finally {
    await context.close()
  }
})
test('M01 native media, late display, board, encrypted attachments and host', async ({
  browser,
  page: p,
  service,
}) => {
  const others = await Promise.all(
    [1, 2].map(() => browser.newContext({ baseURL: service.origin })),
  )
  try {
    const [q, r] = await Promise.all(others.map((c) => c.newPage()))
    const pages = [p, q, r]
    await Promise.all(pages.map(instrument))
    await Promise.all(
      pages.map((a, i) => signup(a, ['Mira Dev', 'Alex Sun', 'Noa Day'][i])),
    )
    const url = await start(p)
    await enter(p)
    await enter(q, url)
    await Promise.all([check(p, 1), check(q, 1)])
    await click(p, 'Share screen')
    await button(p, 'Stop sharing').waitFor()
    await enter(r, url)
    await expect(r.locator('.presenting video')).toHaveCount(1)
    await Promise.all(pages.map((a) => check(a, 2)))
    const frame = () =>
      r
        .locator('.presenting video')
        .evaluate((v) => v.getVideoPlaybackQuality().totalVideoFrames)
    const before = await frame()
    await expect.poll(frame).toBeGreaterThan(before)
    await click(p, 'Stop sharing')
    await expect(r.locator('.presenting')).toHaveCount(0)
    await expect(button(p, 'Disable camera')).toBeEnabled()
    await expect
      .poll(() =>
        p.evaluate(() =>
          window.peers.every((pc) =>
            pc
              .getSenders()
              .some(
                (s) =>
                  s.track?.kind === 'video' &&
                  !s.track.getSettings().displaySurface &&
                  s.track.readyState === 'live',
              ),
          ),
        ),
      )
      .toBe(true)
    await Promise.all(pages.map((a) => click(a, 'Board')))
    await Promise.all(pages.map((a) => a.getByText('Revision 0').waitFor()))
    await p.getByLabel('Ink').fill('#ff0000')
    await p.getByLabel('Thickness').press('ArrowRight')
    const box = await p.locator('canvas').boundingBox()
    await p.mouse.move(box.x + 10, box.y + 10)
    await p.mouse.down()
    await p.mouse.move(box.x + 85, box.y + 40, { steps: 6 })
    await p.mouse.up()
    await q.getByText('Revision 1').waitFor()
    await click(q, 'text')
    q.once('dialog', (d) => d.accept('Launch checklist'))
    await q.locator('canvas').click()
    await p.getByText('Revision 2').waitFor()
    await click(q, 'eraser')
    await Promise.all([p, q].map((a) => a.locator('canvas').click()))
    await r.getByText('Revision 4').waitFor()
    const db = service.db
    const room = await db
      .collection('meetings')
      .findOne({ meetingCode: url.split('/').at(-1) })
    const filter = { meetingId: room._id }
    const board = await db.collection('boards').findOne(filter)
    expect(board.objects.map((x) => x.revision)).toEqual([1, 2, 3, 4])
    expect(board.objects[0]).toMatchObject({ color: '#ff0000', width: 6 })
    expect(board.objects[1].text).toBe('Launch checklist')
    expect(board.objects.some((x) => x.type === 'eraser')).toBe(true)
    await shot(r, 'board-live')
    await r.evaluate(() => window.sockets.at(-1).close())
    await r.waitForFunction(() => window.sockets.length > 1)
    await r.getByText('Revision 4').waitFor()
    await check(r, 2)
    p.once('dialog', (d) => d.accept())
    await click(p, 'Clear')
    await q.getByText('Revision 5').waitFor()
    await click(p, 'Files')
    await click(q, 'Files')
    const files = [
      ['txt', 'text/plain', Buffer.from('Meeting notes')],
      ['png', 'image/png', await p.screenshot()],
      ['jpg', 'image/jpeg', await p.screenshot({ type: 'jpeg' })],
      ['pdf', 'application/pdf', await p.pdf()],
    ]
    for (const [ext, mimeType, buffer] of files) {
      const name = 'sample.' + ext
      const response = p.waitForResponse(
        (r) => r.request().method() === 'POST' && r.url().endsWith('/files'),
      )
      await p
        .getByLabel('Upload file')
        .setInputFiles({ name, mimeType, buffer })
      expect((await response).status()).toBe(201)
      const f = await db
        .collection('sharedfiles')
        .findOne({ ...filter, originalName: name })
      expect(f.fileSize).toBe(buffer.length)
      expect(f.uploaderId.equals(room.hostId)).toBe(true)
      const encrypted = await readFile(join(service.dir, f.storageKey))
      expect(hash(encrypted)).not.toBe(hash(buffer))
      const down = q.waitForEvent('download')
      await q
        .locator('article')
        .filter({ hasText: name })
        .getByText('Download')
        .click()
      const downloaded = await readFile(await (await down).path())
      log('file', {
        ext,
        size: f.fileSize,
        hashEqual: hash(downloaded) === hash(buffer),
        cipherDiffers: true,
      })
      expect(hash(downloaded)).toBe(hash(buffer))
      await p
        .locator('article')
        .filter({ hasText: name })
        .getByText('Delete')
        .click()
      await expect(q.getByText(name)).toHaveCount(0)
      expect(await db.collection('sharedfiles').countDocuments(filter)).toBe(0)
    }
    await click(p, 'People')
    await click(p, 'Lock meeting')
    await click(p, 'Unlock meeting')
    p.once('dialog', (d) => d.accept())
    await click(p, 'Remove Alex Sun')
    await q.waitForURL('**/dashboard')
    await q.goto(url)
    await q.getByText(/Removed from meeting/).waitFor()
    p.once('dialog', (d) => d.accept())
    await click(p, 'End meeting')
    await r.waitForURL('**/dashboard')
    const attendees = await db.collection('participants').find(filter).toArray()
    expect(attendees).toHaveLength(3)
    expect(attendees.filter((x) => x.removedAt)).toHaveLength(1)
    expect(attendees.every((x) => x.leftAt instanceof Date)).toBe(true)
    const ended = await db.collection('meetings').findOne({ _id: room._id })
    expect(ended.status).toBe('ended')
    expect(ended.endedAt >= ended.startedAt).toBe(true)
    log('database', {
      participants: attendees.length,
      removed: 1,
      ended: true,
      revisions: board.revision,
      filesRemaining: 0,
    })
  } finally {
    await Promise.all(others.map((c) => c.close()))
  }
})
