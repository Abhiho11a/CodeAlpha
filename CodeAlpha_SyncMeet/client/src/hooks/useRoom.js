import { useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import { api, send, origin } from '../services/api'
import { Mesh } from '../features/media/Mesh'
export function useRoom(meeting, tracks, exit, error) {
  const [details, info] = useState({}),
    mesh = useRef(),
    [people, roster] = useState([]),
    [remote, update] = useState({}),
    [socket, set] = useState(),
    [status, state] = useState('Connecting…')
  useEffect(() => {
    if (!meeting) return
    const s = io(origin || window.location.origin, {
      withCredentials: true,
      transports: ['websocket'],
    })
    let current = [],
      alive = true,
      sequence = 0
    const pending = []
    const buffer = (event, data) => {
      if (event.startsWith('webrtc:') && !mesh.current)
        pending.push([event.slice(7), data.from, data.value])
    }
    s.onAny(buffer)
    s.on('room:joined', info)
    for (const event of ['room:locked', 'room:unlocked'])
      s.on(event, (isLocked) => info((prev) => ({ ...prev, isLocked })))
    s.on('room:participants', (list) => {
      current = list
      roster(list)
      mesh.current?.sync(list)
      update((prev) =>
        Object.fromEntries(
          Object.entries(prev).filter(([id]) => list.some((p) => p.sid === id)),
        ),
      )
    })
    s.on('connect', async () => {
      const turn = ++sequence
      try {
        await send(s, 'room:join', { meetingCode: meeting.meetingCode })
        const config = await api('/meetings/' + meeting._id + '/ice-config')
        if (!alive || sequence !== turn) return
        const m = (mesh.current = new Mesh(
          s,
          config,
          tracks.current,
          (id, p) => update((v) => ({ ...v, [id]: p })),
          error,
        ))
        m.sync(current)
        for (const [kind, id, value] of pending.splice(0))
          m.receive(id, kind, value)
        set(s)
        state('')
      } catch (e) {
        if (alive && turn === sequence) exit(e.message)
      }
    })
    s.on('disconnect', (reason) => {
      sequence++
      pending.length = 0
      mesh.current?.destroy()
      mesh.current = null
      set(null)
      update({})
      roster([])
      if (alive) {
        if (s.active) state('Reconnecting…')
        else exit(reason)
      }
    })
    s.on('connect_error', (e) =>
      s.active ? state('Network unavailable · retrying…') : exit(e.message),
    )
    s.on('room:ended', () => exit('Meeting ended'))
    s.on('room:removed', () => exit('Removed by host'))
    return () => {
      alive = false
      sequence++
      mesh.current?.destroy()
      mesh.current = null
      s.removeAllListeners()
      s.offAny(buffer)
      s.close()
    }
  }, [meeting])
  return { details, mesh, socket, status, people, remote }
}
