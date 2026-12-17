import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { X, Layers, CalendarDays, ArrowUpRight } from 'lucide-react'
export const Context = createContext(null),
  useApp = () => useContext(Context)
export const origin = import.meta.env.VITE_API_ORIGIN || ''
export async function api(path, method = 'GET', body, version, signal) {
  const res = await fetch(origin + '/api/v1' + path, {
    method,
    signal,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-TaskForge': '1',
      ...(version != null ? { 'X-Project-Version': String(version) } : {}),
    },
    body: JSON.stringify(body),
  })
  const json = await res.json().catch(() => ({ error: res.statusText }))
  if (!res.ok)
    throw Object.assign(new Error(json.error), { status: res.status })
  return json
}
export const useData = (path, enabled = true) =>
  useQuery({
    queryKey: [path],
    queryFn: ({ signal }) => api(path, 'GET', undefined, undefined, signal),
    enabled,
  })
export function Load({ query, children }) {
  if (query.isError)
    return (
      <section role="alert">
        {query.error.message}{' '}
        <button onClick={() => query.refetch()}>Retry</button>
      </section>
    )
  if (!query.data) return <p role="status">Loading…</p>
  return children(query.data)
}
export function Brand() {
  return (
    <Link to="/" className="brand">
      <i>
        <Layers size={23} />
      </i>
      TaskForge
    </Link>
  )
}
export function Avatar({ person }) {
  return (
    <span className="avatar" title={person?.name}>
      {person?.avatar ||
        person?.name
          .split(' ')
          .map((s) => s[0])
          .join('')
          .slice(0, 2)
          .toUpperCase() ||
        '–'}
    </span>
  )
}
export function Modal({ title, close, children }) {
  const ref = useRef()
  useEffect(() => {
    const d = ref.current
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog ref={ref} onCancel={close} aria-label={title}>
      <header>
        <h2>{title}</h2>
        <button aria-label="Close" onClick={close}>
          <X />
        </button>
      </header>
      {children}
    </dialog>
  )
}
export function Field({ label, options, area, ...props }) {
  const Tag = area ? 'textarea' : options ? 'select' : 'input'
  return (
    <label>
      {label}
      <Tag {...props}>
        {options?.map((o) => {
          const [value, text] = Array.isArray(o) ? o : [o, o]
          return (
            <option key={value} value={value}>
              {text}
            </option>
          )
        })}
      </Tag>
    </label>
  )
}
export function Form({
  children,
  submit,
  save = 'Save changes',
  version,
  onReload,
}) {
  const [error, set] = useState(''),
    [busy, wait] = useState(false),
    [base] = useState(version)
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault()
        wait(true)
        set('')
        try {
          const form = e.currentTarget
          await submit(Object.fromEntries(new FormData(form)), base)
          form.reset()
        } catch (err) {
          set(err.message)
        } finally {
          wait(false)
        }
      }}
    >
      {children}
      {base !== version && (
        <p className="error">
          New changes available.{' '}
          {onReload ? (
            <button type="button" onClick={onReload}>
              Discard draft and reload
            </button>
          ) : (
            'Reopen this form to review them.'
          )}
        </p>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button disabled={busy || base !== version} className="primary">
        {busy ? 'Saving…' : save}
      </button>
    </form>
  )
}
export function ProjectForm({ project, submit, onReload }) {
  return (
    <Form
      version={project?.version}
      onReload={onReload}
      submit={submit}
      save={project ? 'Save project' : 'Create project'}
    >
      <Field
        label="Project name"
        required
        name="name"
        maxLength={100}
        defaultValue={project?.name}
      />
      <Field
        label="Description"
        name="description"
        area
        defaultValue={project?.description}
      />
      <div className="pair">
        <Field
          type="date"
          label="Start date"
          name="startDate"
          defaultValue={project?.startDate}
        />
        <Field
          type="date"
          label="Due date"
          name="dueDate"
          defaultValue={project?.dueDate}
        />
      </div>
      <Field
        name="status"
        label="Status"
        options={['Active', 'Planning', 'On Hold', 'Completed', 'Archived']}
        defaultValue={project?.status}
      />
    </Form>
  )
}
export function Activity({ rows }) {
  return (
    <section>
      <h2>Recent activity</h2>
      {!rows.length && <p>No activity yet.</p>}
      {rows.map((a) => (
        <div className="line" key={a._id}>
          <Avatar person={{ name: a.actor }} />
          <div className="grow">
            <strong>{a.actor}</strong> · {a.action.replace(':', ' ')}{' '}
            {a.metadata?.title || a.metadata?.change || a.metadata?.role}
          </div>
          <small>{new Date(a.createdAt).toLocaleString()}</small>
        </div>
      ))}
    </section>
  )
}
export function TaskList({ tasks, projects }) {
  return (
    <section>
      {!tasks.length && <p>No matching tasks.</p>}
      {tasks.map((t) => (
        <Link
          className="line"
          key={t._id}
          to={'/projects/' + t.projectId + '/board?task=' + t._id}
        >
          <div className="grow">
            <strong>{t.title}</strong>
            <small>
              {projects.find((p) => p._id === t.projectId)?.name} ·{' '}
              {t.done ? 'Completed' : t.state}
            </small>
          </div>
          <span className={'pill ' + t.priority}>{t.priority}</span>
          {t.dueDate && (
            <span className={t.overdue ? 'error' : ''}>
              <CalendarDays size={15} /> {t.dueDate}
            </span>
          )}
          <ArrowUpRight size={16} />
        </Link>
      ))}
    </section>
  )
}
