import {
  MessageCircle,
  UsersRound,
  PenLine,
  Folder,
  PhoneOff,
  X,
} from 'lucide-react'
import { RoomTitle } from '../components/RoomTitle'
import People from '../features/participants/People'
import Board from '../features/whiteboard/Board'
import Files from '../features/files/Files'
import Chat, { useChat } from '../features/chat/Chat'
import Share from '../features/media/Share'
import Controls from '../features/media/Controls'
import { useDevices } from '../features/media/useDevices'
import { useState, useRef } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { api } from '../services/api'
import { Tile } from '../components/Tile'
import { useRoom } from '../hooks/useRoom'
export default function Call() {
  const { code } = useParams(),
    nav = useNavigate()
  const { data: info, error: loadError } = useQuery({
    queryKey: ['meeting', code],
    queryFn: () => api('/meetings/code/' + code),
    gcTime: 0,
  })
  const [meeting, enter] = useState(),
    [message, notice] = useState('')
  const [sharing, setSharing] = useState(false)
  const tracks = useRef({})
  const error = (e) => notice(e.message)
  const exit = (reason) => {
    nav('/dashboard', { state: { reason }, replace: true })
  }
  const { details, mesh, socket, status, people, remote } = useRoom(
    meeting,
    tracks,
    exit,
    error,
  )
  const device = useDevices(!!info, tracks, mesh, socket, error)
  const [panel, show] = useState('')
  const path = '/meetings/' + meeting?._id
  const { messages, unread } = useChat(socket, path, panel === 'Chat', error)
  const toggle = (name) => show(panel === name ? '' : name)
  const host = people.some((p) => p.sid === socket?.id && p.role === 'host')
  if (loadError)
    return <Link to="/dashboard">{loadError.message} · Return</Link>
  if (!info) return <p>Loading lobby…</p>
  return (
    <section className={meeting ? 'meeting' : 'lobby'}>
      <RoomTitle
        title={info.title}
        start={details.startedAt}
        locked={details.isLocked}
      />
      {message && (
        <small role="alert">
          {message}{' '}
          <button className="plain" onClick={() => notice('')}>
            Dismiss
          </button>
        </small>
      )}
      {meeting && <p>{status}</p>}
      <div className="stage">
        <div
          className={
            'grid gap-3 ' + (people.length > 1 ? 'md:grid-cols-2' : '')
          }
        >
          <Tile
            presenting={sharing}
            local
            stream={device.stream}
            name="You"
            state="Local"
          />
          {people
            .filter((p) => p.sid !== socket?.id)
            .map((p) => (
              <Tile
                presenting={p.sharing}
                hiddenVideo={!p.camera && !p.sharing}
                key={p.sid}
                name={
                  p.name +
                  (p.microphone ? '' : ' · muted') +
                  (p.camera ? '' : ' · camera off')
                }
                {...remote[p.sid]}
              />
            ))}
        </div>
        {socket && panel && (
          <aside className={panel === 'Board' ? 'card wide' : 'card'}>
            <div className="row">
              <h2>{panel}</h2>
              <button
                className="plain"
                aria-label="Close panel"
                onClick={() => show('')}
              >
                <X />
              </button>
            </div>
            {panel === 'People' && (
              <People
                {...{ people, host, path, error, locked: details.isLocked }}
              />
            )}
            {panel === 'Board' && (
              <Board
                {...{
                  socket,
                  path,
                  error,
                  host: people.some(
                    (p) => p.sid === socket.id && p.role === 'host',
                  ),
                }}
              />
            )}
            {panel === 'Files' && (
              <Files
                {...{
                  socket,
                  path,
                  error,
                  host: people.some(
                    (p) => p.sid === socket.id && p.role === 'host',
                  ),
                }}
              />
            )}
            {panel === 'Chat' && <Chat {...{ socket, messages, error }} />}
          </aside>
        )}
      </div>
      <div className="controls">
        <Controls sharing={sharing} device={device} />
        {socket && (
          <Share
            {...{
              socket,
              mesh,
              device,
              tracks,
              error,
              sharing,
              setSharing,
              occupied: people.some((p) => p.sharing),
            }}
          />
        )}
        {socket &&
          [MessageCircle, UsersRound, Folder, PenLine].map((Icon, i) => {
            const label = ['Chat', 'People', 'Files', 'Board'][i]
            return (
              <button
                key={label}
                title={label}
                aria-label={label}
                className={panel === label ? '' : 'plain'}
                onClick={() => toggle(label)}
              >
                <Icon />
                {i === 1 ? people.length : i === 0 && unread ? unread : ''}
              </button>
            )
          })}
        {host && socket && (
          <button
            className="off"
            onClick={() =>
              confirm('End this meeting for everyone?') &&
              api(path + '/end', {}).catch(error)
            }
          >
            End meeting
          </button>
        )}
        {!meeting && <button onClick={() => enter(info)}>Join now</button>}
        <button className="leave" onClick={() => exit()}>
          <PhoneOff />
          Leave
        </button>
      </div>
    </section>
  )
}
