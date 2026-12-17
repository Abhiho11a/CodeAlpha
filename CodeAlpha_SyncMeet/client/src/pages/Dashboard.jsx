import { Link, useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { api } from '../services/api'
import { useSession } from '../context/Session'
import { Start } from '../features/meetings/Start'
import { History, ArrowUpRight, UsersRound, Video } from 'lucide-react'
export default function Dashboard({ history }) {
  const { user } = useSession(),
    location = useLocation()
  const { data, error } = useQuery({
    queryKey: ['history', user.id],
    queryFn: () => api('/meetings/me'),
  })
  return (
    <section>
      {location.state?.reason && <p role="status">{location.state.reason}</p>}
      {!history && (
        <>
          <h1>Welcome, {user.name.split(' ')[0]}</h1>
          <div className="grid gap-5 md:grid-cols-2 my-7">
            <Start />
            <Start join />
          </div>
        </>
      )}
      <div className="row">
        <History />
        <h2>{history ? 'Meeting history' : 'Recent meetings'}</h2>
        <Link to={history ? '/dashboard' : '/history'}>
          {history ? 'Dashboard' : 'View all'}
        </Link>
      </div>
      {error ? (
        <small>{error.message}</small>
      ) : !data ? (
        'Loading…'
      ) : !data.length ? (
        <p className="card my-4">
          Meetings you host or attend will appear here.
        </p>
      ) : (
        data.slice(0, history ? data.length : 5).map((m) => (
          <div className="row item" key={m._id}>
            <Video />
            <div>
              <strong>{m.title}</strong>
              <p>
                Hosted by {m.hostId === user.id ? 'you' : m.hostName} ·{' '}
                {new Date(m.createdAt).toLocaleString()}
              </p>
            </div>
            <UsersRound />
            {m.participantCount}
            {m.endedAt && m.startedAt && (
              <time>
                {Math.round(
                  (Date.parse(m.endedAt) - Date.parse(m.startedAt)) / 1000,
                )}
                s
              </time>
            )}
            <span>{m.status}</span>
            {m.status !== 'ended' && (
              <Link className="btn" to={'/meet/' + m.meetingCode}>
                Open <ArrowUpRight />
              </Link>
            )}
          </div>
        ))
      )}
    </section>
  )
}
