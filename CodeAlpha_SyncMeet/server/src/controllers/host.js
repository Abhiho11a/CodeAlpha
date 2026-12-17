import { z } from 'zod'
import { Meeting, Participant, User } from '../models/index.js'
import { check } from '../utils/errors.js'
import { serial, host, broadcast, leave, live } from '../services/presence.js'
const manage = (fn) => async (req, res) =>
  serial(req.mid, async () => {
    const m = check(await Meeting.findById(req.mid), 404, 'Invalid meeting')
    host(m, req.user.id)
    check(m.status !== 'ended', 410, 'Meeting ended')
    await fn(req, m)
    res.json(m)
  })
export const lock = manage(async (req, m) => {
  m.isLocked = z.boolean().parse(req.body?.isLocked)
  await m.save()
  broadcast(m.id, m.isLocked ? 'room:locked' : 'room:unlocked', m.isLocked)
})
export const remove = manage(async (req, m) => {
  const userId = req.params.user
  check(userId !== req.user.id)
  check(
    await Participant.findOneAndUpdate(
      { meetingId: m.id, userId },
      {
        participantStatus: 'removed',
        removedAt: new Date(),
        leftAt: new Date(),
      },
    ),
    404,
    'Unknown participant',
  )
  await leave(live(m.id).get(userId), 'removed')
})
export const end = manage(async (req, m) => {
  m.status = 'ended'
  m.endedAt = new Date()
  await m.save()
  await Promise.all([...live(m.id).values()].map((s) => leave(s, 'ended')))
})
export async function history(req, res) {
  const ids = await Participant.distinct('meetingId', { userId: req.user.id })
  const meetings = await Meeting.find({
    $or: [{ hostId: req.user.id }, { _id: { $in: ids } }],
  })
    .sort({ createdAt: -1 })
    .lean()
  if (!meetings.length) return res.json([])
  const otherHosts = new Set(meetings.map((meeting) => String(meeting.hostId)))
  otherHosts.delete(req.user.id)
  const [counts, hosts] = await Promise.all([
    Participant.aggregate([
      { $match: { meetingId: { $in: meetings.map((m) => m._id) } } },
      { $group: { _id: '$meetingId', count: { $sum: 1 } } },
    ]),
    otherHosts.size
      ? User.find({ _id: { $in: [...otherHosts] } }).select('name').lean()
      : [],
  ])
  const names = new Map(hosts.map((u) => [String(u._id), u.name]))
  names.set(req.user.id, req.user.name)
  const totals = new Map(counts.map((c) => [String(c._id), c.count]))
  res.json(
    meetings.map((m) => ({
      ...m,
      hostName: names.get(String(m.hostId)),
      participantCount: totals.get(String(m._id)) || 0,
    })),
  )
}
