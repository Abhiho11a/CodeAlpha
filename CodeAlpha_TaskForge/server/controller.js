import mongoose from 'mongoose'
import {
  Project,
  Member,
  Board,
  Column,
  Task,
  Comment,
  Invite,
  Notice,
  Log,
} from './models.js'
import { id, check, found, version } from './validators.js'
export async function resolve(params, user) {
  const c = { user, uid: user.id }
  for (const [key, value] of Object.entries(params)) {
    id.parse(value)
    if (key === 'projectId') c.pid = value
    else if (key === 'userId') c.target = value
    else {
      const Model = {
        board: Board,
        column: Column,
        task: Task,
        comment: Comment,
        invitation: Invite,
      }[key]
      c[key] = found(await Model.findById(value))
      c.pid = c[key].projectId
    }
  }
  if (c.comment)
    c.task = found(
      await Task.findOne({ _id: c.comment.taskId, projectId: c.pid }),
    )
  if (c.task || c.column)
    c.board = found(
      await Board.findOne({
        _id: (c.task || c.column).boardId,
        projectId: c.pid,
      }),
    )
  if (c.pid) {
    c.member = found(
      await Member.findOne({ projectId: c.pid, userId: user.id }),
    )
    c.owner = c.member.role === 'Owner'
    c.manage = c.member.role !== 'Member'
    c.project = found(await Project.findById(c.pid))
  }
  return c
}
export function controller(io, service, mode = 'read') {
  return async (req, res) => {
    const result = await mongoose.connection.transaction(
      async () => {
        const c = await resolve(
          ['accept', 'personal'].includes(mode) ? {} : req.params,
          req.user,
        )
        c.body = req.body ?? {}
        c.query = req.query
        c.params = req.params
        if (mode === 'accept') {
          c.invitation = found(
            await Invite.findOne({
              _id: id.parse(req.params.invitation),
              invitedEmail: req.user.email,
            }).select('+tokenHash'),
          )
          c.pid = c.invitation.projectId
          c.project = found(await Project.findById(c.pid))
        }
        if (c.pid && mode !== 'read') {
          if (mode === 'owner') check(c.owner)
          if (mode === 'manage') check(c.manage)
          const expected =
            mode === 'accept'
              ? c.project.version
              : version.parse(Number(req.get('X-Project-Version')))
          check(
            expected === c.project.version,
            409,
            'Project changed. Refresh and retry.',
          )
          c.project.version++
          await c.project.save()
          if (c.board) {
            c.board.version++
            await c.board.save()
          }
        }
        const events = []
        c.emit = (room, event, payload) => events.push({ room, event, payload })
        c.record = async (action, entity, metadata = {}) => {
          const entityId = entity.id
          await Log.create({
            projectId: c.pid,
            actorId: c.uid,
            actor: c.user.name,
            action,
            entityType: entity.constructor.modelName,
            entityId,
            metadata,
          })
          c.emit('p:' + c.pid, action, { projectId: c.pid, entityId })
        }
        c.notify = async (ids, type, entityId, message) => {
          for (const recipientId of new Set(ids.filter(Boolean))) {
            const note = await Notice.create({
              recipientId,
              actorId: c.uid,
              projectId: c.pid,
              type,
              entityId,
              message,
            })
            c.emit('u:' + recipientId, 'notification:new', { id: note.id })
          }
        }
        const data = await service(c)
        return {
          events,
          data,
          revision: c.project?.version,
          removed: c.removed,
          pid: c.pid,
          deleted: c.deleted,
        }
      },
      { readConcern: { level: 'snapshot' } },
    )
    const room = 'p:' + result.pid
    if (result.removed) io.in('u:' + result.removed).socketsLeave(room)
    for (const { room, event, payload } of result.events)
      io.to(room).emit(event, payload)
    if (result.deleted) io.in(room).socketsLeave(room)
    if (result.revision != null)
      res.set('X-Project-Version', String(result.revision))
    res
      .status(req.method === 'POST' ? 201 : 200)
      .json(result.data ?? { ok: true })
  }
}
