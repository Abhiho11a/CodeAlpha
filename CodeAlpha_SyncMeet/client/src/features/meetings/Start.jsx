import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../services/api'
import { Plus, ArrowRight } from 'lucide-react'
export function Start({ join }) {
  const [error, set] = useState(''),
    nav = useNavigate()
  const [pending, busy] = useState(false)
  const intent = useRef()
  const submitting = useRef(false)
  return (
    <form
      className="card"
      onSubmit={async (e) => {
        e.preventDefault()
        if (submitting.current) return
        submitting.current = true
        busy(true)
        set('')
        const value = e.target.elements.value.value.trim()
        try {
          if (!join && intent.current?.title !== value)
            intent.current = {
              title: value,
              clientRequestId: crypto.randomUUID(),
            }
          const code = join
            ? value.split('/').pop()
            : (await api('/meetings', intent.current)).meetingCode
          if (!/^[a-f0-9]{32}$/.test(code)) throw Error('Invalid meeting code')
          nav('/meet/' + code)
        } catch (e) {
          set(e.message)
          submitting.current = false
          busy(false)
        }
      }}
    >
      <h2>{join ? 'Join meeting' : 'New meeting'}</h2>
      <input
        name="value"
        maxLength={join ? 512 : 80}
        required={join}
        placeholder={
          join ? 'Paste link or meeting code' : 'Meeting title (optional)'
        }
      />
      {error && <small role="alert">{error}</small>}
      <button disabled={pending} aria-busy={pending}>
        {join ? <ArrowRight /> : <Plus />}
        {join ? 'Join meeting' : 'Create meeting'}
      </button>
    </form>
  )
}
