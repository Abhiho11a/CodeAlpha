import { z } from 'zod'
import { check } from '../../utils/errors.js'
import { live } from '../../services/presence.js'
export function signalling(s, on) {
  for (const kind of ['offer', 'answer', 'ice-candidate']) {
    const event = 'webrtc:' + kind
    on(
      event,
      (data, id) => {
        const target = [...live(id).values()].find((p) => p.id === data?.to)
        check(target && target !== s)
        const payload =
          kind === 'ice-candidate'
            ? z.object({
                candidate: z.string().max(4096),
                sdpMid: z.string().nullable(),
                sdpMLineIndex: z.number().nullable(),
                usernameFragment: z.string().nullable().optional(),
              })
            : z.object({ type: z.literal(kind), sdp: z.string().max(60000) })
        target.emit(event, { from: s.id, value: payload.parse(data.value) })
      },
      'instant',
    )
  }
}
