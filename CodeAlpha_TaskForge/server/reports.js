import { Task, Column, Member, Project, Board, Log, Invite } from './models.js'
import { members, expire } from './projects.js'
import { z } from 'zod'
export function summarize(tasks, team) {
  const count = (f) => tasks.filter(f).length
  const completed = count((t) => t.done)
  return {
    active: tasks.length - completed,
    completed,
    inProgress: count((t) => t.state === 'working'),
    overdue: count((t) => t.overdue),
    completion: tasks.length ? Math.round((completed * 100) / tasks.length) : 0,
    priorities: ['Low', 'Medium', 'High', 'Urgent'].map((name) => ({
      name,
      count: count((t) => t.priority === name),
    })),
    workload: [...team, { userId: null, name: 'Unassigned' }].map((m) => ({
      name: m.name,
      count: count((t) => !t.done && t.assigneeId === m.userId),
    })),
  }
}
export async function tasks(filter, query = {}) {
  const { assigneeId, priority, label, dueDate, completed, q } = z
    .object({
      assigneeId: z.string(),
      priority: z.string(),
      label: z.string(),
      dueDate: z.string(),
      completed: z.enum(['true', 'false']),
      q: z.string().max(120),
    })
    .partial()
    .parse(query)
  const rows = await Task.find(filter).sort('position').lean()
  const cols = await Column.find({
    _id: { $in: [...new Set(rows.map((t) => t.columnId))] },
  })
    .select('semanticStatus')
    .lean()
  const states = new Map(cols.map((x) => [x._id, x.semanticStatus]))
  const today = new Date().toISOString().slice(0, 10)
  return rows
    .map((t) => {
      const state = states.get(t.columnId),
        done = state === 'done'
      return {
        ...t,
        state,
        done,
        overdue: !!t.dueDate && !done && t.dueDate < today,
      }
    })
    .filter(
      (t) =>
        (!assigneeId || assigneeId === (t.assigneeId || 'none')) &&
        (!priority || priority === t.priority) &&
        (!label || t.labels.includes(label)) &&
        (!dueDate || dueDate === t.dueDate) &&
        (!completed || String(t.done) === completed) &&
        (!q ||
          (t.title + ' ' + t.description)
            .toLowerCase()
            .includes(q.toLowerCase())),
    )
}
export async function home(c) {
  const rows = await Member.find({ userId: c.uid })
  const projectId = { $in: rows.map((r) => r.projectId) }
  const projects = await Project.find({ _id: projectId })
    .sort('-updatedAt')
    .lean()
  return {
    projects: projects.map((p) => ({
      ...p,
      role: rows.find((m) => m.projectId === p._id).role,
    })),
    tasks: await tasks({ projectId, assigneeId: c.uid }),
    activity: await Log.find({ projectId }).sort('-createdAt').limit(12),
  }
}
export async function detail(c) {
  const filter = { projectId: c.pid }
  const team = await members(c),
    items = await tasks(filter)
  if (c.manage) await expire(filter)
  return {
    ...c.project.toObject(),
    role: c.member.role,
    members: team,
    tasks: items,
    analytics: summarize(items, team),
    boards: await Board.find(filter),
    columns: await Column.find(filter).sort('position'),
    invitations: c.manage
      ? await Invite.find({ ...filter, status: 'Pending' })
      : [],
  }
}
export async function page(cursor, query, withInfo = false) {
  const num = z.coerce.number().int().min(1)
  const size = num.max(100).parse(query.limit ?? 50)
  const rows = await cursor
    .sort({ createdAt: -1, _id: -1 })
    .skip((num.parse(query.page ?? 1) - 1) * size)
    .limit(size + (withInfo ? 1 : 0))
  return withInfo
    ? { items: rows.slice(0, size), hasMore: rows.length > size }
    : rows
}
