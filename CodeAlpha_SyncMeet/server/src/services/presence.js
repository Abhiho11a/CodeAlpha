import { Meeting, Participant } from '../models/index.js'
import { check } from '../utils/errors.js'
const queues = new Map(),
  rooms = new Map()
export function serial(id, fn) {
  const prior = queues.get(id) || Promise.resolve()
  const result = prior.then(fn)
  const tail = result
    .catch(() => {})
    .finally(() => {
      if (queues.get(id) === tail) queues.delete(id)
    })
  queues.set(id, tail)
  return result
}
export const live = (id) => rooms.get(String(id)) || new Map()
export const member = (id, uid) =>
  check(live(id).get(uid), 403, 'Join the meeting first')
export const roster = (id) => Array.from(live(id).values(), (s) => s.person)
export const broadcast = (id, event, data) =>
  live(id).forEach((s) => s.emit(event, data))
export const host = (m, u) => check(String(m.hostId) === u, 403, 'Host only')
export async function available(m, u) {
  check(m, 404, 'Invalid meeting code')
  check(m.status !== 'ended', 410, 'Meeting ended')
  check(!m.isLocked || String(m.hostId) === u, 423, 'Meeting locked')
  check(
    !(await Participant.exists({
      meetingId: m.id,
      userId: u,
      removedAt: { $ne: null },
    })),
    403,
    'Removed from meeting',
  )
  check(live(m.id).size < m.capacity, 409, 'Meeting full')
  return m
}
export async function join(s, meetingCode) {
  const { id: u, name, avatar } = s.user
  const found = check(
    await Meeting.findOne({ meetingCode }),
    404,
    'Invalid meeting code',
  )
  return serial(found.id, async () => {
    check(
      s.connected && !s.room && !live(found.id).has(u),
      409,
      'Already joined. Close the other tab or retry.',
    )
    const m = await available(await Meeting.findById(found.id), u)
    if (!m.startedAt) {
      m.startedAt = new Date()
      m.status = 'active'
      await m.save()
    }
    const role = String(m.hostId) === u ? 'host' : 'guest'
    await Participant.updateOne(
      { meetingId: m.id, userId: u },
      {
        $set: {
          role,
          participantStatus: 'present',
          lastJoinedAt: new Date(),
          leftAt: null,
        },
        $setOnInsert: { firstJoinedAt: new Date() },
      },
      { upsert: true },
    )
    s.room = m.id
    s.person = {
      userId: u,
      name,
      avatar,
      role,
      sid: s.id,
      microphone: false,
      camera: false,
      sharing: false,
    }
    const room = live(m.id)
    rooms.set(m.id, room)
    room.set(u, s)
    if (!s.connected) return leave(s)
    s.emit('room:joined', m)
    broadcast(m.id, 'room:participant-joined', s.person)
    broadcast(m.id, 'room:participants', roster(m.id))
    return m
  })
}
export async function leave(s, reason) {
  const id = s?.room
  if (!id || live(id).get(s.user.id) !== s) return
  s.room = null
  clearTimeout(s.shareTimer)
  s.reserved = false
  live(id).delete(s.user.id)
  if (!live(id).size) rooms.delete(id)
  if (reason) s.emit('room:' + reason)
  broadcast(id, 'room:participant-left', s.person)
  broadcast(id, 'room:participants', roster(id))
  await Participant.updateOne(
    { meetingId: id, userId: s.user.id, removedAt: null },
    { leftAt: new Date(), participantStatus: 'left' },
  )
}
