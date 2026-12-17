import { useState } from 'react'
import { Form, Field, Load, useData, useApp, Modal } from './shared'
export const priorities = ['Low', 'Medium', 'High', 'Urgent']
export const people = (p) => p.members.map((m) => [m.userId, m.name])
export function TaskForm({ p, t, submit }) {
  const { user } = useApp()
  return (
    <Form
      version={p.version}
      save={t ? 'Save task' : 'Create task'}
      submit={(data, v) =>
        submit(
          {
            ...data,
            assigneeId: data.assigneeId || null,
            labels: data.labels
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
          },
          v,
        )
      }
    >
      <Field
        label="Title"
        name="title"
        required
        defaultValue={t?.title}
        maxLength={100}
      />
      <Field
        area
        label="Description"
        name="description"
        defaultValue={t?.description}
      />
      <div className="pair">
        <Field
          label="Assignee"
          name="assigneeId"
          options={[
            ['', 'Unassigned'],
            ...people(p).filter(
              ([id]) => p.role !== 'Member' || id === user._id,
            ),
          ]}
          defaultValue={t?.assigneeId || ''}
        />
        <Field
          label="Priority"
          name="priority"
          options={priorities}
          defaultValue={t?.priority || 'Medium'}
        />
      </div>
      <div className="pair">
        <Field
          label="Due date"
          type="date"
          name="dueDate"
          defaultValue={t?.dueDate}
        />
        <Field
          label="Labels (comma separated)"
          name="labels"
          defaultValue={t?.labels.join(', ')}
        />
      </div>
    </Form>
  )
}
export function Details({ p, t, close, move }) {
  const { user, run, act } = useApp(),
    path = '/tasks/' + t._id
  const [edit, set] = useState(false)
  const columns = p.columns.filter((c) => c.boardId === t.boardId)
  return (
    <Modal title="Task details" close={close}>
      {edit ? (
        <>
          <TaskForm
            p={p}
            t={t}
            submit={async (data, v) => {
              await run(path, 'PATCH', data, v)
              set(false)
            }}
          />
          <button onClick={() => set(false)}>Cancel editing</button>
        </>
      ) : (
        <>
          <h2>{t.title}</h2>
          <p className="whitespace-pre-wrap">{t.description}</p>
          <p>
            {p.members.find((m) => m.userId === t.assigneeId)?.name ||
              'Unassigned'}{' '}
            · {t.priority} · {t.dueDate || 'No deadline'}
          </p>
          <p>{t.labels.join(' · ')}</p>
          {(p.role !== 'Member' || user._id === t.assigneeId) && (
            <div className="pair">
              <Field
                label="Column"
                value={t.columnId}
                options={columns.map((c) => [c._id, c.name])}
                onChange={(e) => move(t._id, e.target.value, 0)}
              />
              <Field
                label="Position"
                value={t.position}
                options={p.tasks
                  .filter((x) => x.columnId === t.columnId)
                  .map((_, i) => [i, i + 1])}
                onChange={(e) => move(t._id, t.columnId, +e.target.value)}
              />
            </div>
          )}
          <div className="actions">
            {p.role !== 'Member' && (
              <button onClick={() => set(true)}>Edit task</button>
            )}
            {p.role === 'Owner' && (
              <button
                className="error"
                onClick={async () => {
                  if (
                    confirm('Delete task and comments?') &&
                    (await act(path, 'DELETE', {}, p.version))
                  )
                    close()
                }}
              >
                Delete task
              </button>
            )}
          </div>
        </>
      )}
      <Comments p={p} path={path} />
    </Modal>
  )
}
export function Comments({ p, path }) {
  const query = useData(path + '/comments'),
    { user, act, run } = useApp(),
    [edit, set] = useState('')
  return (
    <>
      <h3>Discussion</h3>
      <Load query={query}>
        {(rows) => (
          <>
            {!rows.length && <p>No comments yet.</p>}
            {rows.map((r) => (
              <div key={r._id} className="comment">
                <strong>{r.author}</strong>
                <small>
                  {new Date(r.createdAt).toLocaleString()}{' '}
                  {r.updatedAt !== r.createdAt ? '· edited' : ''}
                </small>
                {edit === r._id ? (
                  <>
                    <Form
                      version={p.version}
                      submit={async (body, v) => {
                        await run('/comments/' + r._id, 'PATCH', body, v)
                        set('')
                      }}
                    >
                      <Field
                        area
                        required
                        name="content"
                        label="Edit comment"
                        defaultValue={r.content}
                      />
                    </Form>
                    <button onClick={() => set('')}>Cancel</button>
                  </>
                ) : (
                  <>
                    <p className="whitespace-pre-wrap">{r.content}</p>
                    {r.authorId === user._id && (
                      <>
                        <button onClick={() => set(r._id)}>Edit</button>
                        <button
                          onClick={() => {
                            if (confirm('Delete this comment?'))
                              act('/comments/' + r._id, 'DELETE', {}, p.version)
                          }}
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </>
                )}
              </div>
            ))}
          </>
        )}
      </Load>
      <Form
        save="Post comment"
        submit={(body) => run(path + '/comments', 'POST', body, p.version)}
      >
        <Field label="Add a comment" area name="content" required />
      </Form>
    </>
  )
}
