import { z } from 'zod'
import { Column, Task, Member, Comment } from './models.js'
import {
  check,
  parsePatch,
  found,
  column,
  name,
  task,
  id,
  version,
  comment,
} from './validators.js'
const scope = (c) => ({ projectId: c.pid, boardId: c.board.id })
export async function boardChange(c, op) {
  const filter = scope(c)
  const cols = await Column.find(filter).sort('position')
  if (op === 'rename')
    c.board.name = z.strictObject({ name }).parse(c.body).name
  if (op === 'create')
    await Column.create({
      ...filter,
      ...column.parse(c.body),
      position: cols.length,
    })
  if (op === 'edit') {
    c.column.set(parsePatch(column, c.body))
    await c.column.save()
  }
  if (op === 'delete') {
    check(
      cols.length > 1 &&
        !(await Task.exists({ ...filter, columnId: c.column.id })),
      409,
      'Keep one column and move all cards first',
    )
    await c.column.deleteOne()
    await Column.updateMany(
      { ...filter, position: { $gt: c.column.position } },
      { $inc: { position: -1 } },
    )
  }
  if (op === 'order') {
    const ids = z.array(id).length(cols.length).parse(c.body.ids)
    check(
      new Set(ids).size === cols.length &&
        cols.every((x) => ids.includes(x.id)),
      400,
      'Invalid columns',
    )
    for (const col of cols) {
      col.position = ids.indexOf(col.id)
      await col.save()
    }
  }
  await c.board.save()
  await c.record('board:updated', c.board)
  return c.board
}
async function assignment(c, userId) {
  if (userId)
    check(
      await Member.exists({ projectId: c.pid, userId }),
      400,
      'Assignee must belong to project',
    )
}
async function assigned(c, t) {
  if (t.assigneeId)
    await c.notify(
      [t.assigneeId],
      'assignment',
      t.id,
      'Assigned to you · ' + t.title,
    )
}
export async function createTask(c) {
  const data = task.extend({ columnId: id }).parse(c.body)
  check(c.manage || !data.assigneeId || data.assigneeId === c.uid)
  await assignment(c, data.assigneeId)
  const filter = { ...scope(c), columnId: data.columnId }
  check(
    await Column.exists({ ...scope(c), _id: data.columnId }),
    400,
    'Invalid column',
  )
  const t = await Task.create({
    ...data,
    ...filter,
    position: await Task.countDocuments(filter),
    createdBy: c.uid,
  })
  await c.record('task:created', t, {
    title: t.title,
    assigneeId: t.assigneeId,
  })
  await assigned(c, t)
  return t
}
export async function editTask(c) {
  const t = c.task
  const patch = parsePatch(task, c.body)
  const changes = {}
  for (const field of Object.keys(c.body)) {
    if (t[field] !== patch[field]) {
      if (['priority', 'assigneeId', 'dueDate'].includes(field))
        changes[field] = [t[field], patch[field]]
      t[field] = patch[field]
    }
  }
  await assignment(c, t.assigneeId)
  t.version++
  await t.save()
  await c.record('task:updated', t, { title: t.title, ...changes })
  if (changes.assigneeId) await assigned(c, t)
  return t
}
async function order(rows, columnId) {
  for (const [position, t] of rows.entries()) {
    if (t.position !== position || t.columnId !== columnId) {
      t.columnId = columnId
      t.position = position
      t.version++
      await t.save()
    }
  }
}
export async function move(c) {
  const t = c.task
  check(c.manage || t.assigneeId === c.uid)
  const { columnId, position } = z
    .strictObject({ columnId: id, position: version })
    .parse(c.body)
  const dest = found(await Column.findOne({ ...scope(c), _id: columnId }))
  const source = t.columnId
  const others = (col) =>
    Task.find({ ...scope(c), columnId: col, _id: { $ne: t.id } }).sort(
      'position',
    )
  const rows = await others(columnId)
  check(position <= rows.length, 400, 'Invalid position')
  if (source !== columnId) await order(await others(source), source)
  rows.splice(position, 0, t)
  await order(rows, columnId)
  await c.record('task:moved', t, {
    title: t.title,
    source,
    columnId,
    position,
  })
  if (source !== columnId)
    await c.notify(
      await recipients(c),
      'status',
      t.id,
      t.title + ' moved to ' + dest.name,
    )
  return t
}
async function recipients(c) {
  return Member.distinct('userId', {
    projectId: c.pid,
    userId: {
      $in: [c.task.createdBy, c.task.assigneeId, c.project.ownerId].filter(
        (x) => x && x !== c.uid,
      ),
    },
  })
}
export async function deleteTask(c) {
  const t = c.task
  await t.deleteOne()
  await Comment.deleteMany({ projectId: c.pid, taskId: t.id })
  await Task.updateMany(
    { ...scope(c), columnId: t.columnId, position: { $gt: t.position } },
    { $inc: { position: -1, version: 1 } },
  )
  await c.record('task:deleted', t, { title: t.title })
}
export async function discuss(c, op) {
  let row = c.comment
  if (row) check(row.authorId === c.uid)
  if (op === 'created') {
    row = await Comment.create({
      ...comment.parse(c.body),
      projectId: c.pid,
      taskId: c.task.id,
      authorId: c.uid,
      author: c.user.name,
    })
    await c.notify(
      await recipients(c),
      'comment',
      c.task.id,
      c.user.name + ' commented on ' + c.task.title,
    )
  } else if (op === 'updated') {
    row.set(comment.parse(c.body))
    await row.save()
  } else await row.deleteOne()
  await c.record('comment:' + op, row, { taskId: c.task.id })
  return row
}
