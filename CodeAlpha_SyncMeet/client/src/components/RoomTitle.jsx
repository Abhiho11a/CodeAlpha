import { useState, useEffect } from 'react'
import { Link2, Lock } from 'lucide-react'
import { elapsed } from '../utils/clock'
export function RoomTitle({ title, start, locked }) {
  const [now, clock] = useState('00:00'),
    [copied, set] = useState(false)
  useEffect(() => {
    const t = setInterval(() => clock(elapsed(start)), 1000)
    return () => clearInterval(t)
  }, [start])
  return (
    <div className="row title">
      <h1>{title}</h1>
      {locked && <Lock />}
      {start && <time>{now}</time>}
      <button
        className="plain"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(window.location.href)
            set(true)
            setTimeout(() => set(false), 2000)
          } catch {
            prompt('Copy invite link', window.location.href)
          }
        }}
      >
        <Link2 />
        {copied ? 'Copied' : 'Copy link'}
      </button>
    </div>
  )
}
