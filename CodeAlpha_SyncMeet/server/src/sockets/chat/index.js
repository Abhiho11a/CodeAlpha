import { z } from 'zod'
import { model, id } from '../../models/index.js'
import { member, broadcast } from '../../services/presence.js'
import { check } from '../../utils/errors.js'
const Message = model(
  'Message',
  {
    meetingId: id,
    senderId: id,
    name: String,
    clientMessageId: String,
    content: String,
  },
  { meetingId: 1, senderId: 1, clientMessageId: 1 },
)
export function chat(s, on) {
  let recent = []
  on('chat:send', async (data, meetingId) => {
    const now = Date.now()
    recent = recent.filter((t) => now - t < 10000)
    check(recent.length < 12, 429, 'Wait a few seconds before sending more')
    recent.push(now)
    const { clientMessageId, content } = z
      .object({
        clientMessageId: z.uuid(),
        content: z.string().trim().min(1).max(2000),
      })
      .parse(data)
    const key = { meetingId, senderId: s.user.id, clientMessageId }
    const existing = await Message.findOne(key)
    if (existing) return existing
    const msg = await Message.create({ ...key, name: s.user.name, content })
    broadcast(meetingId, 'chat:message', msg)
    return msg
  })
}
export async function messages(req, res) {
  member(req.mid, req.user.id)
  res.json(
    (
      await Message.find({ meetingId: req.mid }).sort({ _id: -1 }).limit(100)
    ).reverse(),
  )
}
