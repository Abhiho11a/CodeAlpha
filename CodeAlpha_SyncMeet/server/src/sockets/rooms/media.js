import { z } from 'zod'
import { broadcast, roster, live } from '../../services/presence.js'
import { check } from '../../utils/errors.js'
export function media(s, on) {
  for (const kind of ['microphone', 'camera']) {
    const event = 'media:' + kind + '-state'
    on(event, (data, id) => {
      s.person[kind] = z.boolean().parse(data?.enabled)
      broadcast(id, event, s.person)
      broadcast(id, 'room:participants', roster(id))
    })
  }
}

export function presentation(s, on) {
  const release = (id) => {
    clearTimeout(s.shareTimer)
    s.reserved = false
    s.person.sharing = false
    broadcast(id, 'media:screen-share-stopped', s.person)
    broadcast(id, 'room:participants', roster(id))
  }
  on('media:screen-share-request', (_, id) => {
    check(
      !Array.from(live(id).values()).some((p) => p.reserved),
      409,
      'Another participant is presenting',
    )
    s.reserved = true
    s.shareTimer = setTimeout(() => {
      if (s.room === id) release(id)
    }, 60000)
  })
  on('media:screen-share-started', (_, id) => {
    check(s.reserved, 409, 'Share expired. Try again.')
    clearTimeout(s.shareTimer)
    s.person.sharing = true
    broadcast(id, 'media:screen-share-started', s.person)
    broadcast(id, 'room:participants', roster(id))
  })
  on('media:screen-share-stopped', (_, id) => release(id))
}
