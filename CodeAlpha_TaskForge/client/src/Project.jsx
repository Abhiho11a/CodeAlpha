import { lazy, Suspense, useState } from 'react'
import { NavLink, useNavigate, useParams } from 'react-router-dom'
import { Copy } from 'lucide-react'
import {
  Activity,
  Form,
  Field,
  Avatar,
  ProjectForm,
  Load,
  useApp,
  useData,
  TaskList,
} from './shared'
import { Pages, Missing } from './App'
import BoardView from './Board'
const Analytics = lazy(() => import('./Analytics'))
export default function Project() {
  const { id, tab = 'board' } = useParams(),
    path = '/projects/' + id,
    q = useData(path)
  return (
    <Load query={q}>
      {(p) => (
        <>
          <header>
            <h1>{p.name}</h1>
            <span className="pill">{p.role}</span>
          </header>
          <nav className="tabs">
            {[
              'board',
              'overview',
              'members',
              'analytics',
              'activity',
              'settings',
            ].map((k) => (
              <NavLink
                className={tab === k ? 'active' : ''}
                key={k}
                to={path + '/' + k}
              >
                {k}
              </NavLink>
            ))}
          </nav>
          {tab === 'overview' ? (
            <Overview p={p} />
          ) : tab === 'board' ? (
            <BoardView p={p} />
          ) : tab === 'members' ? (
            <Team p={p} path={path} />
          ) : tab === 'analytics' ? (
            <Suspense fallback="Loading chart…">
              <Analytics data={p.analytics} />
            </Suspense>
          ) : tab === 'activity' ? (
            <History path={path} />
          ) : tab === 'settings' ? (
            <Settings p={p} path={path} />
          ) : (
            <Missing />
          )}
        </>
      )}
    </Load>
  )
}
function History({ path }) {
  const [page, set] = useState(1),
    q = useData(path + '/activity?pagination=true&page=' + page)
  return (
    <Load query={q}>
      {({ items: rows, hasMore }) => (
        <>
          <Activity rows={rows} />
          <Pages page={page} set={set} hasMore={hasMore} />
        </>
      )}
    </Load>
  )
}
function Overview({ p }) {
  const [term, set] = useState('')
  return (
    <>
      <section>
        <h2>
          {p.status} · {p.analytics.completion}% complete
        </h2>
        <p>{p.description}</p>
        <small>
          {p.startDate || 'No start date'} → {p.dueDate || 'No deadline'}
        </small>
      </section>
      <Field
        label="Search across boards"
        type="search"
        onChange={(e) => set(e.target.value)}
      />
      <TaskList
        projects={[p]}
        tasks={p.tasks.filter((t) =>
          (t.title + ' ' + t.description)
            .toLowerCase()
            .includes(term.toLowerCase()),
        )}
      />
    </>
  )
}
function Settings({ p, path }) {
  const { act, run, user } = useApp(),
    nav = useNavigate()
  const owner = p.role === 'Owner'
  const [editor, reset] = useState(0)
  return (
    <section>
      <h2>Project settings</h2>
      {owner && (
        <ProjectForm
          key={editor}
          onReload={() => reset((n) => n + 1)}
          project={p}
          submit={async (data, v) => {
            await run(path, 'PATCH', data, v)
            reset((n) => n + 1)
          }}
        />
      )}
      <button
        className="danger"
        onClick={async () => {
          if (
            confirm(
              owner
                ? 'Permanently delete this project and its history?'
                : 'Leave this project?',
            ) &&
            (await act(
              owner ? path : path + '/members/' + user._id,
              'DELETE',
              {},
              p.version,
            ))
          )
            nav('/projects')
        }}
      >
        {owner ? 'Delete project' : 'Leave project'}
      </button>
    </section>
  )
}
function Team({ p, path }) {
  const { run, act, user } = useApp(),
    [link, set] = useState(''),
    [copied, mark] = useState(false)
  const owner = p.role === 'Owner'
  return (
    <>
      {p.role !== 'Member' && (
        <section>
          <h2>Invite a teammate</h2>
          <Form
            key={p.version}
            version={p.version}
            save="Generate private link"
            submit={async (body, v) => {
              const row = await run(path + '/invitations', 'POST', body, v)
              set(location.origin + '/invite/' + row._id + '#' + row.token)
              mark(false)
            }}
          >
            <div className="pair">
              <Field
                label="Email address"
                name="invitedEmail"
                type="email"
                required
              />
              <Field
                label="Role"
                name="role"
                options={owner ? ['Member', 'Manager'] : ['Member']}
              />
            </div>
          </Form>
          {link && (
            <>
              <p>
                Share privately. This link is shown once and expires in seven
                days.
              </p>
              <input
                aria-label="Invitation link"
                readOnly
                value={link}
                onFocus={(e) => e.target.select()}
              />
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(link)
                    mark(true)
                  } catch {
                    alert('Select the link and copy it manually')
                  }
                }}
              >
                <Copy />
                {copied ? 'Copied' : 'Copy link'}
              </button>
            </>
          )}
          {p.invitations.map((i) => (
            <div className="line" key={i._id}>
              <span className="grow">{i.invitedEmail} · Pending</span>
              {(owner || i.invitedBy === user._id) && (
                <button
                  onClick={() => {
                    if (confirm('Revoke invitation?')) {
                      set('')
                      act(
                        '/invitations/' + i._id + '/revoke',
                        'POST',
                        {},
                        p.version,
                      )
                    }
                  }}
                >
                  Revoke
                </button>
              )}
            </div>
          ))}
        </section>
      )}
      <section>
        <h2>Team members</h2>
        {p.members.map((m) => (
          <div className="line" key={m.userId}>
            <Avatar person={m} />
            <strong className="grow">{m.name}</strong>
            {owner && m.role !== 'Owner' ? (
              <>
                <select
                  aria-label={'Role for ' + m.name}
                  value={m.role}
                  onChange={(e) =>
                    act(
                      path + '/members/' + m.userId,
                      'PATCH',
                      { role: e.target.value },
                      p.version,
                    )
                  }
                >
                  <option>Manager</option>
                  <option>Member</option>
                </select>
                <button
                  onClick={() => {
                    if (confirm('Remove member and clear their assignments?'))
                      act(
                        path + '/members/' + m.userId,
                        'DELETE',
                        {},
                        p.version,
                      )
                  }}
                >
                  Remove
                </button>
              </>
            ) : (
              m.role
            )}
          </div>
        ))}
      </section>
    </>
  )
}
