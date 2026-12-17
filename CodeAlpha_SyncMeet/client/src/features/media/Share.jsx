import { useEffect, useRef, useState } from 'react'
import { MonitorUp, MonitorOff } from 'lucide-react'
import { send } from '../../services/api'
export default function Share({
  socket,
  mesh,
  device,
  tracks,
  error,
  sharing,
  setSharing,
  occupied,
}) {
  const current = useRef(),
    [busy, set] = useState(false)
  function stop() {
    const session = current.current
    current.current = null
    if (session?.track) {
      session.track.stop()
      if (!device.alive.current) session.camera?.stop()
      const camera =
        session.camera?.readyState === 'live' ? session.camera : null
      tracks.current.video = camera
      mesh.current?.replace('video', camera).catch(error)
      device.refresh()
    }
    if (session?.reserved && socket.connected)
      send(socket, 'media:screen-share-stopped').catch(error)
    setSharing(false)
    set(false)
  }
  useEffect(() => () => stop(), [socket])
  async function start() {
    if (!navigator.mediaDevices?.getDisplayMedia)
      return error(
        Error('Screen capture unsupported. Try desktop Chrome over HTTPS.'),
      )
    const session = (current.current = {})
    set(true)
    try {
      await send(socket, 'media:screen-share-request')
      if (current.current !== session) return
      session.reserved = true
      const display = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      })
      const track = display.getVideoTracks()[0]
      if (current.current !== session || !socket.connected) return track.stop()
      session.camera = tracks.current.video
      session.track = track
      track.onended = stop
      await send(socket, 'media:screen-share-started')
      if (current.current !== session) return
      setSharing(true)
      await mesh.current.replace('video', track)
      device.refresh()
    } catch (e) {
      stop()
      error(e)
    } finally {
      set(false)
    }
  }
  const label = sharing ? 'Stop sharing' : 'Share screen'
  return (
    <button
      className={sharing ? '' : 'plain'}
      disabled={busy || (!sharing && occupied)}
      aria-label={label}
      title={label}
      onClick={sharing ? stop : start}
    >
      {sharing ? <MonitorOff /> : <MonitorUp />}
    </button>
  )
}
