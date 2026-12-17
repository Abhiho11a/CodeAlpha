import { z } from 'zod'
import { id, model } from '../../models/index.js'
import { check } from '../../utils/errors.js'
import { broadcast, member } from '../../services/presence.js'
const Board = model('Board', {
  meetingId: { type: id, unique: true },
  revision: { type: Number, default: 0 },
  epoch: { type: Number, default: 0 },
  objects: [Object],
})
const fraction = z.number().min(0).max(1)
const schema = z.object({
  operationId: z.uuid(),
  epoch: z.int().nonnegative(),
  type: z.enum(['pen', 'eraser', 'text', 'clear']),
  points: z
    .array(z.tuple([fraction, fraction]))
    .max(200)
    .default([]),
  text: z.string().trim().max(160).optional(),
  color: z
    .string()
    .regex(/^#[a-f0-9]{6}$/i)
    .default('#202436'),
  width: z.int().min(1).max(30).default(4),
})
async function snapshot(meetingId) {
  return (await Board.findOne({ meetingId })) || new Board({ meetingId })
}
export async function readBoard(req, res) {
  member(req.mid, req.user.id)
  res.json(await snapshot(req.mid))
}
export function board(s, on) {
  on('whiteboard:snapshot', async (_, id) => {
    const data = await snapshot(id)
    s.emit('whiteboard:snapshot', data)
    return data
  })
  on('whiteboard:operation', async (data, meetingId) => {
    const op = schema.parse(data),
      b = await snapshot(meetingId)
    check(op.epoch === b.epoch, 409, 'Board cleared. Retry your drawing.')
    check(
      !b.objects.some((o) => o.operationId === op.operationId),
      409,
      'Duplicate operation',
    )
    const clearing = op.type === 'clear'
    if (clearing) {
      check(s.person.role === 'host')
      b.epoch++
      b.objects = []
    } else {
      check(
        op.points.length && (op.type !== 'text' || op.text),
        400,
        'Empty drawing',
      )
      check(
        b.objects.length < 400,
        409,
        'Board full. Export and ask host to clear.',
      )
    }
    const accepted = {
      ...op,
      meetingId,
      authorId: s.user.id,
      revision: ++b.revision,
      epoch: b.epoch,
      timestamp: new Date(),
    }
    if (!clearing) b.objects.push(accepted)
    await b.save()
    broadcast(
      meetingId,
      clearing ? 'whiteboard:cleared' : 'whiteboard:operation-accepted',
      accepted,
    )
    return { revision: b.revision }
  })
}
