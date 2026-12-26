import { Meeting } from './models/index.js'
import { serial, broadcast, leave, live } from './services/presence.js'
export const site = 'SyncMeet'
export const sections = {
  meetings: 'title status isLocked hostId startedAt endedAt createdAt',
  participants: 'meetingId userId role participantStatus lastJoinedAt leftAt',
  sharedfiles: 'meetingId uploaderId mimeType fileSize createdAt expiresAt',
  messages: 'meetingId senderId createdAt',
}
export function disconnect(id, io) {
  io?.in('user:' + id).disconnectSockets(true)
}
export async function change(section, id, action) {
  if (
    section !== 'meetings' ||
    !['Lock', 'Unlock', 'End meeting'].includes(action)
  )
    return false
  return serial(id, async () => {
    const m = await Meeting.findById(id)
    if (!m || m.status === 'ended') return false
    if (action === 'End meeting') {
      m.status = 'ended'
      m.endedAt = new Date()
      await m.save()
      await Promise.all([...live(id).values()].map((s) => leave(s, 'ended')))
    } else {
      m.isLocked = action === 'Lock'
      await m.save()
      broadcast(id, m.isLocked ? 'room:locked' : 'room:unlocked', m.isLocked)
    }
    return true
  })
}
