import { useEffect, useState, useRef } from 'react'
import { Send } from 'lucide-react'
import { send, api } from '../../services/api'
export function useChat(socket, path, open, error) {
  const [messages, set] = useState([]),
    [unread, count] = useState(0),
    visible = useRef(open)
  visible.current = open
  useEffect(() => {
    if (open) count(0)
  }, [open])
  useEffect(() => {
    if (!socket) return
    let active = true
    const receive = (m) => {
      set((list) => [...list, m].slice(-100))
      if (!visible.current) count((n) => n + 1)
    }
    socket.on('chat:message', receive)
    api(path + '/messages')
      .then((data) => {
        if (active)
          set((list) =>
            Array.from(
              new Map([...data, ...list].map((m) => [m._id, m])).values(),
            )
              .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
              .slice(-100),
          )
      })
      .catch(error)
    return () => {
      active = false
      socket.off('chat:message', receive)
    }
  }, [socket, path])
  return { messages, unread }
}
export default function Chat({ socket, messages, error }) {
  const end = useRef(),
    pending = useRef()
  useEffect(() => {
    end.current.scrollIntoView({ block: 'nearest' })
  }, [messages])
  return (
    <>
      <div className="feed">
        {messages.map((m) => (
          <article key={m._id}>
            <strong>{m.name}</strong>{' '}
            <time>{new Date(m.createdAt).toLocaleTimeString()}</time>
            <p>{m.content}</p>
          </article>
        ))}
        <div ref={end} />
      </div>
      <form
        className="flex gap-2"
        onSubmit={async (e) => {
          e.preventDefault()
          const input = e.target.elements.message
          const content = input.value.trim()
          if (!content) return
          if (pending.current?.content !== content)
            pending.current = { clientMessageId: crypto.randomUUID(), content }
          try {
            await send(socket, 'chat:send', pending.current)
            if (input.value.trim() === content) input.value = ''
            pending.current = null
          } catch (e) {
            error(e)
          }
        }}
      >
        <input placeholder="Message everyone" maxLength={2000} name="message" />
        <button aria-label="Send">
          <Send />
        </button>
      </form>
    </>
  )
}
