import { useState, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  DndContext,
  useDraggable,
  useDroppable,
  DragOverlay,
  pointerWithin,
} from '@dnd-kit/core'
import { arrayMove } from '@dnd-kit/sortable'
import {
  Plus,
  GripVertical,
  Settings2,
  SlidersHorizontal,
  CalendarDays,
} from 'lucide-react'
import { useApp, Modal, Form, Field, Avatar, TaskList } from './shared'
import { TaskForm, Details, people, priorities } from './Task'
export function reorder(tasks, id, columnId, position) {
  const active = tasks.find((t) => t._id === id)
  const rest = tasks.filter((t) => t._id !== id)
  const dest = rest
    .filter((t) => t.columnId === columnId)
    .sort((a, b) => a.position - b.position)
  dest.splice(position, 0, { ...active, columnId })
  const other = rest.filter((t) => t.columnId !== columnId)
  return [
    ...other.filter((t) => t.columnId !== active.columnId),
    ...other
      .filter((t) => t.columnId === active.columnId)
      .sort((a, b) => a.position - b.position)
      .map((t, position) => ({ ...t, position })),
    ...dest.map((t, position) => ({ ...t, position })),
  ]
}
function Grip({ item, disabled }) {
  const { listeners, attributes, setNodeRef, isDragging } = useDraggable({
    id: item._id,
    data: item,
    disabled,
  })
  return disabled ? null : (
    <button
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className={'grip ' + (isDragging ? 'dragging' : '')}
      aria-label={'Drag ' + (item.title || item.name)}
    >
      <GripVertical size={16} />
    </button>
  )
}
function Card({ t, p, open, active }) {
  const { user } = useApp()
  const { setNodeRef, isOver } = useDroppable({
    id: t._id,
    data: t,
    disabled: !active?.title,
  })
  return (
    <article
      ref={setNodeRef}
      className={
        (isOver ? 'over ' : '') + (active?._id === t._id ? 'dragging' : '')
      }
    >
      <header>
        <span className={'pill ' + t.priority}>{t.priority}</span>
        <Grip
          item={t}
          disabled={p.role === 'Member' && t.assigneeId !== user._id}
        />
      </header>
      <button className="title" onClick={open}>
        {t.title}
      </button>
      <div className="labels">
        {t.labels.map((l, i) => (
          <span key={i}>{l}</span>
        ))}
      </div>
      <footer>
        <span className={t.overdue ? 'error' : ''}>
          {t.dueDate && (
            <>
              <CalendarDays size={14} /> {t.dueDate}
            </>
          )}
        </span>
        <Avatar person={p.members.find((m) => m.userId === t.assigneeId)} />
      </footer>
    </article>
  )
}
const states = ['todo', 'working', 'review', 'done']
function Lane({ col, rows, p, active, modal, show }) {
  const { setNodeRef, isOver } = useDroppable({ id: col._id, data: col })
  return (
    <div
      ref={setNodeRef}
      className={
        'lane ' +
        (isOver ? 'over ' : '') +
        (active?._id === col._id ? 'dragging' : '')
      }
    >
      <header>
        <Grip item={col} disabled={p.role === 'Member'} />
        <strong className="grow">
          <i className={'dot d' + states.indexOf(col.semanticStatus)} />
          {col.name} <small>{rows.length}</small>
        </strong>
        {p.role !== 'Member' && (
          <button
            aria-label={'Configure ' + col.name}
            onClick={() => modal({ kind: 'Edit column', col })}
          >
            <Settings2 size={16} />
          </button>
        )}
      </header>
      {rows.map((t) => (
        <Card
          key={t._id}
          t={t}
          p={p}
          active={active}
          open={() => show(t._id)}
        />
      ))}
      <button className="add" onClick={() => modal({ kind: 'New task', col })}>
        <Plus size={16} /> Add task
      </button>
    </div>
  )
}
export default function BoardView({ p }) {
  const [params, setParams] = useSearchParams(),
    { act, run } = useApp()
  const [dialog, modal] = useState(null),
    [active, drag] = useState(null),
    [pending, set] = useState(null),
    [filters, filter] = useState(null)
  const base = useRef(p.version)
  const selected = p.tasks.find((t) => t._id === params.get('task'))
  const board =
    p.boards.find(
      (b) => b._id === (selected?.boardId || params.get('board')),
    ) || p.boards[0]
  const path = '/boards/' + board._id
  const cols = p.columns.filter((c) => c.boardId === board._id)
  const items = p.tasks.filter((t) => t.boardId === board._id)
  const show = (task) =>
    setParams({ board: board._id, ...(task ? { task } : {}) })
  async function commit(path, body, preview, version) {
    if (pending) return
    set(preview)
    try {
      await act(path, 'PATCH', body, version ?? p.version)
    } finally {
      set(null)
    }
  }
  function move(id, columnId, position, v) {
    return commit(
      '/tasks/' + id + '/move',
      { columnId, position },
      { tasks: reorder(items, id, columnId, position) },
      v,
    )
  }
  function order(from, to, v) {
    const columns = arrayMove(cols, from, to)
    return commit(
      path + '/columns/reorder',
      { ids: columns.map((c) => c._id) },
      { columns },
      v,
    )
  }
  function drop({ active, over }) {
    const v = base.current
    drag(null)
    if (!over || active.id === over.id) return
    const a = active.data.current,
      o = over.data.current
    if (a.title) {
      const columnId = o.columnId || o._id
      move(
        a._id,
        columnId,
        o.title
          ? o.position
          : items.filter((t) => t.columnId === columnId && t._id !== a._id)
              .length,
        v,
      )
    } else order(a.position, o.position, v)
  }
  const kind = dialog?.kind,
    col = dialog?.col
  const close = () => modal(null)
  async function submit(data, v) {
    if (kind === 'New task')
      await run(path + '/tasks', 'POST', { ...data, columnId: col._id }, v)
    else if (kind === 'New board') {
      const b = await run('/projects/' + p._id + '/boards', 'POST', data, v)
      setParams({ board: b._id })
    } else if (kind === 'Rename board') await run(path, 'PATCH', data, v)
    else
      await run(
        col ? '/columns/' + col._id : path + '/columns',
        col ? 'PATCH' : 'POST',
        data,
        v,
      )
    close()
  }
  return (
    <>
      {((params.has('task') && !selected) ||
        (!selected &&
          params.has('board') &&
          !p.boards.some((b) => b._id === params.get('board')))) && (
        <div role="alert">
          {params.has('task') ? 'Task unavailable.' : 'Board unavailable.'}{' '}
          <button onClick={() => setParams({})}>Return to board</button>
        </div>
      )}
      <div className="toolbar">
        <select
          aria-label="Board"
          value={board._id}
          onChange={(e) => {
            setParams({ board: e.target.value })
            filter(null)
          }}
        >
          {p.boards.map((b) => (
            <option key={b._id} value={b._id}>
              {b.name}
            </option>
          ))}
        </select>
        {p.role !== 'Member' &&
          ['Rename board', 'New board', 'New column'].map((kind) => (
            <button key={kind} onClick={() => modal({ kind })}>
              {kind}
            </button>
          ))}
        <button className="ml-auto" onClick={() => filter(filters ? null : {})}>
          <SlidersHorizontal size={16} />
          {filters ? 'Back to board' : 'Search & filter'}
        </button>
      </div>
      {filters && !selected ? (
        <Filters p={p} f={filters} set={filter} />
      ) : (
        <>
          {pending && <p role="status">Saving order…</p>}
          <DndContext
            collisionDetection={pointerWithin}
            onDragStart={({ active }) => {
              base.current = p.version
              drag(active.data.current)
            }}
            onDragCancel={() => drag(null)}
            onDragEnd={drop}
          >
            <div className="board" aria-busy={!!pending}>
              {(pending?.columns || cols).map((c) => (
                <Lane
                  key={c._id}
                  col={c}
                  rows={(pending?.tasks || items)
                    .filter((t) => t.columnId === c._id)
                    .sort((a, b) => a.position - b.position)}
                  p={p}
                  active={active}
                  modal={modal}
                  show={show}
                />
              ))}
            </div>
            <DragOverlay>
              {active && (
                <div className="ghost">{active.title || active.name}</div>
              )}
            </DragOverlay>
          </DndContext>
        </>
      )}
      {dialog && (
        <Modal title={kind} close={close}>
          {kind === 'New task' ? (
            <TaskForm p={p} submit={submit} />
          ) : (
            <>
              <Form
                submit={submit}
                version={p.version}
                save={kind.startsWith('New') ? 'Create' : 'Save changes'}
              >
                <Field
                  label="Name"
                  required
                  name="name"
                  defaultValue={
                    col?.name || (kind === 'Rename board' ? board.name : '')
                  }
                />
                {kind.includes('column') && (
                  <Field
                    label="Status category"
                    name="semanticStatus"
                    options={states}
                    defaultValue={col?.semanticStatus}
                  />
                )}
              </Form>
              {col && (
                <>
                  <Field
                    label="Column position"
                    value={col.position}
                    options={cols.map((_, i) => [i, i + 1])}
                    onChange={(e) => {
                      order(col.position, +e.target.value)
                      close()
                    }}
                  />
                  <button
                    className="danger"
                    onClick={async () => {
                      if (
                        confirm('Delete empty column?') &&
                        (await act(
                          '/columns/' + col._id,
                          'DELETE',
                          {},
                          p.version,
                        ))
                      )
                        close()
                    }}
                  >
                    Delete column
                  </button>
                </>
              )}
            </>
          )}
        </Modal>
      )}
      {selected && (
        <Details
          key={selected._id}
          t={selected}
          p={p}
          close={() => show()}
          move={move}
        />
      )}
    </>
  )
}
function Filters({ p, f, set }) {
  const labels = [...new Set(p.tasks.flatMap((t) => t.labels))]
  const field = (key, label, options, type = 'text') => (
    <Field
      label={label}
      type={type}
      value={f[key] || ''}
      onChange={(e) => set({ ...f, [key]: e.target.value })}
      options={options && [['', 'Any'], ...options]}
    />
  )
  const rows = p.tasks.filter(
    (t) =>
      (!f.q ||
        (t.title + ' ' + t.description)
          .toLowerCase()
          .includes(f.q.toLowerCase())) &&
      (!f.assignee || f.assignee === (t.assigneeId || 'none')) &&
      (!f.priority || f.priority === t.priority) &&
      (!f.label || t.labels.includes(f.label)) &&
      (!f.date || f.date === t.dueDate) &&
      (!f.status || t.done === (f.status === 'Completed')),
  )
  return (
    <>
      <section>
        <h2>All project boards</h2>
        <div className="grid sm:grid-cols-3 gap-3">
          {field('q', 'Search text')}
          {field('assignee', 'Assignee', [
            ['none', 'Unassigned'],
            ...people(p),
          ])}
          {field('priority', 'Priority', priorities)}
          {field('label', 'Label', labels)}
          {field('date', 'Due date', null, 'date')}
          {field('status', 'Status', ['Open', 'Completed'])}
        </div>
      </section>
      <TaskList tasks={rows} projects={[p]} />
    </>
  )
}
