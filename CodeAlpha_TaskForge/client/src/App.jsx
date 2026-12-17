import { lazy, Suspense, useEffect, useState } from 'react'
import {
  Routes,
  Route,
  Link,
  NavLink,
  Navigate,
  useNavigate,
  useLocation,
} from 'react-router-dom'
import { io } from 'socket.io-client'
import { useQueryClient } from '@tanstack/react-query'
import {
  LayoutDashboard,
  PanelsTopLeft,
  ListChecks,
  Mail,
  Bell,
  Settings,
  LogOut,
  Menu,
  Search,
  Plus,
  ChevronRight,
} from 'lucide-react'
import {
  Context,
  useApp,
  api,
  origin,
  useData,
  Load,
  Brand,
  Avatar,
  Modal,
  Form,
  Field,
  ProjectForm,
  Activity,
  TaskList,
} from './shared'
import { readInvite } from './invitation'
import { Landing, Auth } from './Auth'
const Project = lazy(() => import('./Project'))
const links = [
  ['dashboard', LayoutDashboard, 'Dashboard'],
  ['projects', PanelsTopLeft, 'Projects'],
  ['tasks', ListChecks, 'My tasks'],
  ['invitations', Mail, 'Invitations'],
  ['notifications', Bell, 'Notifications'],
  ['settings', Settings, 'Settings'],
]
function Live({ projects }) {
  const client = useQueryClient()
  const ids = projects
    .map((p) => p._id)
    .sort()
    .join(',')
  useEffect(() => {
    const socket = io(origin || location.origin, { withCredentials: true })
    let timer
    const refresh = () => {
      clearTimeout(timer)
      timer = setTimeout(
        () =>
          client.invalidateQueries({
            predicate: (q) => q.queryKey[0] !== '/auth/me',
          }),
        100,
      )
    }
    socket.on('connect', () => {
      for (const id of ids.split(',').filter(Boolean))
        socket.emit('project:join', id, refresh)
      refresh()
    })
    socket.onAny(refresh)
    socket.on('disconnect', (reason) => {
      if (reason === 'io server disconnect') client.invalidateQueries()
    })
    return () => {
      clearTimeout(timer)
      socket.close()
    }
  }, [ids, client])
  return null
}
export default function App() {
  const client = useQueryClient(),
    navigate = useNavigate(),
    loc = useLocation()
  const [error, setError] = useState('')
  const me = useData('/auth/me')
  async function run(path, method, body, version) {
    try {
      const result = await api(path, method, body, version)
      await client.invalidateQueries()
      return result
    } catch (err) {
      if ([401, 403, 404, 409].includes(err.status))
        await client.invalidateQueries()
      throw err
    }
  }
  async function act(...args) {
    try {
      return await run(...args)
    } catch (e) {
      setError(e.message)
    }
  }
  async function login(create, data) {
    const user = await api(
      create ? '/auth/register' : '/auth/login',
      'POST',
      data,
    )
    client.clear()
    client.setQueryData(['/auth/me'], user)
  }
  async function logout() {
    if (await act('/auth/logout', 'POST', {})) {
      client.clear()
      navigate('/login')
    }
  }
  useEffect(() => {
    setError('')
  }, [loc.pathname])
  if (me.isPending) return <p role="status">Loading workspace…</p>
  if (me.error && me.error.status !== 401) return <Load query={me} />
  const user = me.isError ? null : me.data
  return (
    <Context.Provider value={{ user, login, logout, run, act, setError }}>
      {error && (
        <button role="alert" className="toast" onClick={() => setError('')}>
          {error} ×
        </button>
      )}
      <Routes>
        <Route path="/invite/:id" element={<InvitationLink />} />
        {user ? (
          <Route path="*" element={<Workspace />} />
        ) : (
          <>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Auth key="login" />} />
            <Route
              path="/register"
              element={<Auth key="register" registering />}
            />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </>
        )}
      </Routes>
    </Context.Provider>
  )
}
function InvitationLink() {
  const { user } = useApp(),
    navigate = useNavigate()
  useEffect(() => {
    sessionStorage.setItem(
      'invite',
      JSON.stringify({
        id: location.pathname.split('/').pop(),
        token: location.hash.slice(1),
      }),
    )
    navigate(user ? '/invitations' : '/login', { replace: true })
  }, [])
  return <p>Opening invitation…</p>
}
function Workspace() {
  const home = useData('/dashboard'),
    inbox = useData('/notifications')
  const { user, logout, run } = useApp(),
    nav = useNavigate(),
    loc = useLocation()
  const [open, toggle] = useState(false),
    [create, modal] = useState(false),
    [search, find] = useState('')
  useEffect(() => {
    toggle(false)
    find('')
  }, [loc.pathname, loc.search])
  return (
    <Load query={home}>
      {(data) => (
        <div className="shell">
          <Live projects={data.projects} />
          {open && (
            <button
              className="shade"
              aria-label="Close menu"
              onClick={() => toggle(false)}
            />
          )}
          <aside className={open ? 'open' : ''}>
            <Brand />
            <small>WORKSPACE</small>
            {links.map(([path, Icon, label]) => (
              <NavLink key={path} to={'/' + path}>
                <Icon />
                {label}
                {path === 'notifications' && !!inbox.data?.unread && (
                  <b>{inbox.data.unread}</b>
                )}
              </NavLink>
            ))}
            <header>
              <small>MY PROJECTS</small>
              <button aria-label="New project" onClick={() => modal(true)}>
                <Plus />
              </button>
            </header>
            {data.projects.map((p, i) => (
              <NavLink key={p._id} to={'/projects/' + p._id}>
                <i className={'dot d' + (i % 4)} />
                {p.name}
              </NavLink>
            ))}
            <button className="logout" onClick={logout}>
              <LogOut /> Log out
            </button>
          </aside>
          <div className="workspace">
            <div className="top">
              <button
                className="mobile"
                aria-label="Menu"
                onClick={() => toggle(true)}
              >
                <Menu />
              </button>
              <div className="search">
                <Search />
                <input
                  type="search"
                  aria-label="Search projects"
                  placeholder="Search projects…"
                  value={search}
                  onChange={(e) => find(e.target.value)}
                />
                {search && (
                  <section>
                    {data.projects
                      .filter((p) =>
                        p.name.toLowerCase().includes(search.toLowerCase()),
                      )
                      .map((p) => (
                        <Link
                          className="line"
                          key={p._id}
                          onClick={() => find('')}
                          to={'/projects/' + p._id}
                        >
                          {p.name}
                        </Link>
                      ))}
                    <button onClick={() => find('')}>Close search</button>
                  </section>
                )}
              </div>
              <Link
                aria-label={
                  inbox.data?.unread
                    ? 'Notifications, ' + inbox.data.unread + ' unread'
                    : 'Notifications'
                }
                to="/notifications"
              >
                <Bell />
                {inbox.data?.unread || ''}
              </Link>
              <Link to="/settings">
                <Avatar person={user} />
              </Link>
            </div>
            <main>
              <Routes>
                {['/', '/login', '/register'].map((path) => (
                  <Route
                    key={path}
                    path={path}
                    element={<Navigate replace to="/dashboard" />}
                  />
                ))}
                <Route
                  path="/dashboard"
                  element={<Home data={data} create={() => modal(true)} />}
                />
                <Route
                  path="/projects"
                  element={<Projects data={data} create={() => modal(true)} />}
                />
                <Route path="/tasks" element={<MyTasks data={data} />} />
                <Route
                  path="/projects/:id/:tab?"
                  element={
                    <Suspense fallback="Loading project…">
                      <Project key={loc.pathname} />
                    </Suspense>
                  }
                />
                <Route path="/notifications" element={<Inbox />} />
                <Route path="/invitations" element={<Invitations />} />
                <Route path="/settings" element={<Profile />} />
                <Route path="*" element={<Missing />} />
              </Routes>
            </main>
          </div>
          {create && (
            <Modal title="New project" close={() => modal(false)}>
              <ProjectForm
                submit={async (body) => {
                  const p = await run('/projects', 'POST', body)
                  modal(false)
                  nav('/projects/' + p._id + '/board')
                }}
              />
            </Modal>
          )}
        </div>
      )}
    </Load>
  )
}
export function Missing() {
  return (
    <section>
      <h1>Page not found</h1>
      <Link to="/dashboard">Back to dashboard</Link>
    </section>
  )
}
function Projects({ data, create }) {
  return (
    <>
      <header>
        <h2>Projects</h2>
        <button className="primary" onClick={create}>
          <Plus /> New project
        </button>
      </header>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {data.projects.map((p, i) => (
          <Link key={p._id} to={'/projects/' + p._id + '/board'}>
            <section className="project">
              <header>
                <span className="pill">{p.status}</span>
                <ChevronRight />
              </header>
              <h3>
                <i className={'dot d' + (i % 4)} />
                {p.name}
              </h3>
              <small>
                {p.role} · {p.dueDate || 'No deadline'}
              </small>
            </section>
          </Link>
        ))}
      </div>
      {!data.projects.length && (
        <section>
          Create your first project or open an invitation link to join a team.
        </section>
      )}
    </>
  )
}
function Home({ data, create }) {
  const { user } = useApp(),
    owned = data.projects.filter((p) => p.ownerId === user._id).length
  const upcoming = data.tasks
    .filter((t) => !t.done && !t.overdue && t.dueDate)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
  return (
    <>
      <h1>Welcome, {user.name.split(' ')[0]}</h1>
      <div className="stats">
        {[
          ['Owned', owned],
          ['Joined', data.projects.length - owned],
          ['Assigned', data.tasks.length],
          ['Overdue', data.tasks.filter((t) => t.overdue).length],
          ['Completed', data.tasks.filter((t) => t.done).length],
        ].map(([label, n]) => (
          <section key={label}>
            <small>{label}</small>
            <h2>{n}</h2>
          </section>
        ))}
      </div>
      <Projects data={data} create={create} />
      <h2>Upcoming deadlines</h2>
      <TaskList projects={data.projects} tasks={upcoming.slice(0, 6)} />
      <Activity rows={data.activity} />
    </>
  )
}
function MyTasks({ data }) {
  const [filter, set] = useState('All')
  return (
    <>
      <header>
        <h1>My tasks</h1>
        <Field
          label="Show"
          options={['All', 'Open', 'Overdue', 'Completed']}
          onChange={(e) => set(e.target.value)}
        />
      </header>
      <TaskList
        projects={data.projects}
        tasks={data.tasks.filter(
          (t) =>
            filter === 'All' ||
            (filter === 'Open'
              ? !t.done
              : filter === 'Overdue'
                ? t.overdue
                : t.done),
        )}
      />
    </>
  )
}
export function Pages({ page, set, hasMore }) {
  return (
    <div className="actions">
      <button disabled={page === 1} onClick={() => set(page - 1)}>
        Previous
      </button>
      {page}
      <button disabled={!hasMore} onClick={() => set(page + 1)}>
        Next
      </button>
    </div>
  )
}
function Inbox() {
  const [page, set] = useState(1),
    query = useData('/notifications?page=' + page),
    { act } = useApp()
  return (
    <Load query={query}>
      {(d) => (
        <section>
          <header>
            <h1>Notifications</h1>
            <button onClick={() => act('/notifications/read-all', 'PATCH', {})}>
              Mark all read
            </button>
          </header>
          {!d.items.length && <p>All caught up.</p>}
          {d.items.map((n) => (
            <div className="line" key={n._id}>
              <div className="grow">
                {n.message}
                <small>{new Date(n.createdAt).toLocaleString()}</small>
              </div>
              <button
                onClick={() =>
                  act('/notifications/' + n._id + '/read', 'PATCH', {
                    isRead: !n.isRead,
                  })
                }
              >
                {n.isRead ? 'Mark unread' : 'Mark read'}
              </button>
            </div>
          ))}
          <Pages page={page} set={set} hasMore={d.hasMore} />
        </section>
      )}
    </Load>
  )
}
function Invitations() {
  const q = useData('/invitations/me'),
    { run } = useApp(),
    nav = useNavigate()
  const link = readInvite() || {}
  return (
    <Load query={q}>
      {(rows) => (
        <section>
          <h1>Invitations</h1>
          <p>
            Open the private link shared by your inviter and sign in with the
            invited address.
          </p>
          {!rows.length && <p>No invitations yet.</p>}
          {link.id && !rows.some((i) => i._id === link.id) && (
            <p className="error">Invitation unavailable for this account.</p>
          )}
          {rows.map((i) => (
            <div className="line" key={i._id}>
              <div className="grow">
                {i.role} · {i.status}
                <small>
                  {i.invitedEmail} · Expires{' '}
                  {new Date(i.expiresAt).toLocaleDateString()}
                </small>
              </div>
              {i.status === 'Pending' && i._id === link.id && (
                <Form
                  save="Accept invitation"
                  submit={async () => {
                    const m = await run(
                      '/invitations/' + i._id + '/accept',
                      'POST',
                      { token: link.token },
                    )
                    sessionStorage.removeItem('invite')
                    nav('/projects/' + m.projectId)
                  }}
                />
              )}
            </div>
          ))}
        </section>
      )}
    </Load>
  )
}
function Profile() {
  const { user, run } = useApp(),
    [saved, set] = useState(false)
  return (
    <section onChange={() => set(false)}>
      <h1>User settings</h1>
      <p>{user.email}</p>
      <Form
        key={user.updatedAt}
        submit={async (data) => {
          set(false)
          await run('/auth/me', 'PATCH', data)
          set(true)
        }}
      >
        <Field label="Name" name="name" defaultValue={user.name} required />
        <Field
          label="Avatar initials"
          name="avatar"
          maxLength={4}
          defaultValue={user.avatar}
        />
      </Form>
      {saved && <p role="status">Profile saved.</p>}
    </section>
  )
}
