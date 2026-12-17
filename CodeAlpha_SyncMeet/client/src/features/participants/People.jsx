import { api } from '../../services/api'
import { Lock, LockOpen, UserMinus } from 'lucide-react'
export default function People({ people, host, path, error, locked }) {
  return (
    <>
      {host && (
        <button
          onClick={() =>
            api(path + '/settings', { isLocked: !locked }, 'PATCH').catch(error)
          }
        >
          {locked ? <LockOpen /> : <Lock />}
          {locked ? 'Unlock meeting' : 'Lock meeting'}
        </button>
      )}
      {people.map((p) => (
        <div key={p.sid} className="row">
          <b className={'avatar ' + p.avatar}>{p.name[0]}</b>
          <div>
            {p.name}
            <p>
              {p.role} · {p.microphone ? 'Mic on' : 'Muted'}
            </p>
          </div>
          {host && p.role !== 'host' && (
            <button
              className="off"
              aria-label={'Remove ' + p.name}
              onClick={() =>
                confirm('Remove ' + p.name + ' permanently?') &&
                api(path + '/participants/' + p.userId + '/remove', {}).catch(
                  error,
                )
              }
            >
              <UserMinus />
            </button>
          )}
        </div>
      ))}
    </>
  )
}
