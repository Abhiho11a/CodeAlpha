import { useEffect, useState, useRef } from 'react'
import { send } from '../../services/api'
export function useDevices(active, tracks, mesh, socket, error) {
  const [devices, set] = useState([]),
    [stream, preview] = useState(),
    [busy, working] = useState(true)
  const alive = useRef(false),
    selected = useRef({}),
    generation = useRef({})
  const refresh = () =>
    preview(new MediaStream(Object.values(tracks.current).filter(Boolean)))
  async function change(kind, id, off = false) {
    const seq = (generation.current[kind] = (generation.current[kind] || 0) + 1)
    try {
      let track = null
      if (!off) {
        if (!navigator.mediaDevices?.getUserMedia)
          throw Error('Use HTTPS or localhost for camera and microphone.')
        const result = await navigator.mediaDevices.getUserMedia({
          [kind]: id ? { deviceId: { exact: id } } : true,
        })
        track = result.getTracks()[0]
        if (!alive.current || seq !== generation.current[kind])
          return track.stop()
        track.onended = () => {
          if (tracks.current[kind] !== track) return
          error(Error(kind + ' device disconnected'))
          change(kind, null, true)
        }
        selected.current[kind] = track.getSettings().deviceId
      }
      const previous = tracks.current[kind]
      tracks.current[kind] = track
      previous?.stop()
      refresh()
      await mesh.current?.replace(kind, track)
      if (track) set(await navigator.mediaDevices.enumerateDevices())
    } catch (e) {
      error(
        Error(kind + ' unavailable · ' + e.message + ' You can still join.'),
      )
    }
  }
  useEffect(() => {
    if (!active) return
    alive.current = true
    Promise.all(['audio', 'video'].map((k) => change(k))).finally(() =>
      working(false),
    )
    return () => {
      alive.current = false
      Object.values(tracks.current).forEach((t) => t?.stop())
    }
  }, [active])
  useEffect(() => {
    if (socket)
      for (const kind of ['audio', 'video'])
        send(
          socket,
          kind === 'audio' ? 'media:microphone-state' : 'media:camera-state',
          {
            enabled:
              kind === 'video' &&
              tracks.current.video?.getSettings().displaySurface
                ? false
                : !!tracks.current[kind],
          },
        ).catch(error)
  }, [stream, socket])
  return {
    alive,
    devices,
    selected: selected.current,
    change,
    stream,
    busy,
    refresh,
  }
}
