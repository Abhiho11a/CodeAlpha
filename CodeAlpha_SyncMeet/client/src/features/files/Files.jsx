import { useState, useEffect } from 'react'
import { api, base } from '../../services/api'
import { useSession } from '../../context/Session'
export default function Files({ socket, path, error, host }) {
  const { user } = useSession(),
    [list, set] = useState(null),
    [failed, setFailed] = useState(false),
    [busy, wait] = useState(false)
  const url = path + '/files'
  useEffect(() => {
    let seq = 0
    const load = () => {
      const n = ++seq
      api(url)
        .then((data) => {
          if (n === seq) {
            setFailed(false)
            set(data)
          }
        })
        .catch((e) => {
          if (n === seq) {
            setFailed(true)
            error(e)
          }
        })
    }
    load()
    socket.on('file:shared', load).on('file:deleted', load)
    return () => {
      socket.off('file:shared', load).off('file:deleted', load)
    }
  }, [socket, url])
  return (
    <>
      <label>
        Share PDF, TXT, PNG or JPEG
        <input
          aria-label="Upload file"
          disabled={busy}
          type="file"
          accept=".pdf,.txt,.png,.jpg,.jpeg"
          onChange={async (e) => {
            const f = e.target.files[0]
            if (!f) return
            e.target.value = ''
            const data = new FormData()
            data.append('file', f)
            wait(true)
            try {
              await api(url, data)
            } catch (e) {
              error(e)
            } finally {
              wait(false)
            }
          }}
        />
      </label>
      {busy && 'Uploading…'}
      <div className="feed">
        {!failed && !list && <p role="status">Loading files…</p>}
        {!failed && list?.length === 0 && (
          <p role="status">No files shared yet.</p>
        )}
        {list?.map((f) => (
          <article key={f._id}>
            <strong>{f.originalName}</strong>
            <p>
              {f.fileSize} bytes · {f.name}
            </p>
            <time>{new Date(f.createdAt).toLocaleString()}</time>
            <a
              className="btn"
              download
              href={base + url + '/' + f._id + '/download'}
            >
              Download
            </a>
            {(host || user.id === f.uploaderId) && (
              <button
                className="plain"
                onClick={() =>
                  api(url + '/' + f._id, undefined, 'DELETE').catch(error)
                }
              >
                Delete
              </button>
            )}
          </article>
        ))}
      </div>
    </>
  )
}
