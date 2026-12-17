import { randomBytes, createHash } from 'node:crypto'
import { z } from 'zod'
import {
  User,
  Member,
  Invite,
  Task,
  Project,
  Board,
  Column,
  Comment,
  Notice,
  Log,
} from './models.js'
import {
  check,
  parsePatch,
  found,
  email,
  role,
  project,
  name,
} from './validators.js'
const hash = (s) => createHash('sha256').update(s).digest('hex')
export async function addBoard(projectId, name) {
  const board = await Board.create({ projectId, name })
  await Column.insertMany(
    ['To Do', 'In Progress', 'In Review', 'Done'].map((name, position) => ({
      projectId,
      boardId: board.id,
      name,
      position,
      semanticStatus: ['todo', 'working', 'review', 'done'][position],
    })),
  )
  return board
}
function dates(p) {
  check(
    !p.startDate || !p.dueDate || p.dueDate >= p.startDate,
    400,
    'Due date precedes start',
  )
}
export async function create(c) {
  const fields = project.parse(c.body)
  dates(fields)
  const p = (c.project = await Project.create({ ...fields, ownerId: c.uid }))
  c.pid = p.id
  await Member.create({ projectId: p.id, userId: c.uid, role: 'Owner' })
  await addBoard(p.id, 'Main board')
  await c.record('project:created', p)
  return p
}
export async function update(c) {
  const p = c.project
  const patch = parsePatch(project, c.body)
  for (const key of Object.keys(c.body)) p[key] = patch[key]
  dates(p)
  await p.save()
  await c.record('project:updated', p)
  return p
}
export async function destroy(c) {
  for (const model of [
    Task,
    Comment,
    Column,
    Board,
    Invite,
    Member,
    Notice,
    Log,
  ])
    await model.deleteMany({ projectId: c.pid })
  await c.project.deleteOne()
  c.deleted = true
  c.emit('p:' + c.pid, 'project:deleted', { projectId: c.pid })
}
export async function members({ pid }) {
  const rows = await Member.find({ projectId: pid }).lean()
  const users = await User.find({ _id: { $in: rows.map((r) => r.userId) } })
    .select('name avatar')
    .lean()
  const profiles = new Map(
    users.map(({ _id, name, avatar }) => [_id, { name, avatar }]),
  )
  return rows.map((row) => ({ ...row, ...profiles.get(row.userId) }))
}
export async function expire(filter) {
  await Invite.updateMany(
    { ...filter, status: 'Pending', expiresAt: { $lte: new Date() } },
    { status: 'Expired' },
  )
}
export async function invite(c) {
  const { invitedEmail, role: level } = z
    .strictObject({ invitedEmail: email, role })
    .parse(c.body)
  check(c.owner || level === 'Member')
  const user = await User.findOne({ email: invitedEmail })
  const projectId = c.pid
  check(
    !user || !(await Member.exists({ projectId, userId: user.id })),
    409,
    'Already a member',
  )
  await expire({ projectId, invitedEmail })
  const token = randomBytes(32).toString('hex')
  const row = await Invite.create({
    projectId,
    invitedEmail,
    role: level,
    invitedBy: c.uid,
    tokenHash: hash(token),
    status: 'Pending',
    expiresAt: new Date(Date.now() + 604800000),
  })
  await c.record('invitation:created', row)
  if (user)
    await c.notify(
      [user.id],
      'invitation',
      row.id,
      'New invitation from ' + c.user.name,
    )
  return { _id: row.id, token, expiresAt: row.expiresAt }
}
export async function accept(c) {
  const i = c.invitation
  check(
    i.status === 'Pending' && i.expiresAt > Date.now(),
    409,
    'Invitation closed or expired',
  )
  check(i.tokenHash === hash(z.string().length(64).parse(c.body.token)))
  const m = await Member.create({
    userId: c.uid,
    projectId: c.pid,
    role: i.role,
  })
  i.status = 'Accepted'
  i.acceptedAt = new Date()
  i.tokenHash = undefined
  await i.save()
  await c.record('member:updated', m, { change: 'joined', userId: c.uid })
  await c.notify(
    [c.uid, c.project.ownerId],
    'membership',
    m.id,
    c.user.name + ' joined ' + c.project.name,
  )
  return m
}
export async function revoke(c) {
  const i = c.invitation
  check(c.owner || i.invitedBy === c.uid)
  check(
    i.status === 'Pending' && i.expiresAt > Date.now(),
    409,
    'Already closed',
  )
  i.status = 'Revoked'
  await i.save()
  await c.record('invitation:revoked', i)
}
export async function change(c) {
  const m = found(await Member.findOne({ projectId: c.pid, userId: c.target }))
  check(m.role !== 'Owner')
  m.role = z.strictObject({ role }).parse(c.body).role
  await m.save()
  await c.record('member:updated', m, { userId: c.target, role: m.role })
  await c.notify(
    [c.target],
    'membership',
    m.id,
    'Your role in ' + c.project.name + ' is now ' + m.role,
  )
  return m
}
export async function remove(c) {
  check(c.owner || c.uid === c.target)
  const where = { projectId: c.pid, userId: c.target }
  const m = found(await Member.findOne(where))
  check(m.role !== 'Owner', 403, 'Owner cannot leave')
  await m.deleteOne()
  await Task.updateMany(
    { projectId: c.pid, assigneeId: c.target },
    { $set: { assigneeId: null }, $inc: { version: 1 } },
  )
  await Invite.updateMany(
    { projectId: c.pid, invitedBy: c.target, status: 'Pending' },
    { status: 'Revoked' },
  )
  await Notice.deleteMany({ projectId: c.pid, recipientId: c.target })
  await c.record('member:updated', m, { change: 'left', userId: c.target })
  c.removed = c.target
  await c.notify(
    [c.target, c.project.ownerId],
    'membership',
    m.id,
    'Project membership ended',
  )
}
export async function newBoard(c) {
  const b = await addBoard(c.pid, z.strictObject({ name }).parse(c.body).name)
  await c.record('board:updated', b)
  return b
}
