import { z } from 'zod'
import { controller } from './controller.js'
import { Invite, Board, Column, Comment, Log, Notice } from './models.js'
import { found, id } from './validators.js'
import * as p from './projects.js'
import * as w from './work.js'
import { home, detail, tasks, page, summarize } from './reports.js'
export function routes(api, io) {
  const route = (method, path, service, mode) =>
    api[method](path, controller(io, service, mode))
  const get = (path, fn) => route('get', path, fn)
  const post = (path, fn, mode = 'write') => route('post', path, fn, mode)
  const patch = (path, fn, mode = 'manage') => route('patch', path, fn, mode)
  const del = (path, fn, mode = 'owner') => route('delete', path, fn, mode)
  const P = '/projects/:projectId',
    B = '/boards/:board',
    T = '/tasks/:task',
    C = '/columns/:column'
  get('/dashboard', home)
  get('/projects', async (c) => (await home(c)).projects)
  post('/projects', p.create)
  get(P, detail)
  patch(P, p.update, 'owner')
  del(P, p.destroy)
  get(P + '/dashboard', async (c) =>
    summarize(await tasks({ projectId: c.pid }), await p.members(c)),
  )
  get(P + '/activity', (c) =>
    page(
      Log.find({ projectId: c.pid }),
      c.query,
      c.query.pagination === 'true',
    ),
  )
  get(P + '/tasks', (c) => tasks({ projectId: c.pid }, c.query))
  get(P + '/members', p.members)
  post(P + '/invitations', p.invite, 'manage')
  get('/invitations/me', async (c) => {
    const f = { invitedEmail: c.user.email }
    await p.expire(f)
    return Invite.find(f).sort('-createdAt')
  })
  post('/invitations/:invitation/accept', p.accept, 'accept')
  post('/invitations/:invitation/revoke', p.revoke, 'manage')
  patch(P + '/members/:userId', p.change, 'owner')
  del(P + '/members/:userId', p.remove, 'write')
  get(P + '/boards', (c) => Board.find({ projectId: c.pid }))
  post(P + '/boards', p.newBoard, 'manage')
  get(B, async (c) => ({
    ...c.board.toObject(),
    columns: await Column.find({ boardId: c.board.id }).sort('position'),
  }))
  patch(B, (c) => w.boardChange(c, 'rename'))
  post(B + '/columns', (c) => w.boardChange(c, 'create'), 'manage')
  patch(B + '/columns/reorder', (c) => w.boardChange(c, 'order'))
  patch(C, (c) => w.boardChange(c, 'edit'))
  del(C, (c) => w.boardChange(c, 'delete'), 'manage')
  post(B + '/tasks', w.createTask)
  get(B + '/tasks', (c) =>
    tasks({ projectId: c.pid, boardId: c.board.id }, c.query),
  )
  get('/tasks/me', async (c) => (await home(c)).tasks)
  get(T, (c) => c.task)
  patch(T, w.editTask)
  del(T, w.deleteTask)
  patch(T + '/move', w.move, 'write')
  get(T + '/comments', (c) =>
    Comment.find({ taskId: c.task.id, projectId: c.pid }).sort('createdAt'),
  )
  post(T + '/comments', (c) => w.discuss(c, 'created'))
  patch('/comments/:comment', (c) => w.discuss(c, 'updated'), 'write')
  del('/comments/:comment', (c) => w.discuss(c, 'deleted'), 'write')
  get('/notifications', async (c) => ({
    ...(await page(Notice.find({ recipientId: c.uid }), c.query, true)),
    unread: await Notice.countDocuments({ recipientId: c.uid, isRead: false }),
  }))
  patch(
    '/notifications/read-all',
    async (c) => {
      await Notice.updateMany({ recipientId: c.uid }, { isRead: true })
    },
    'write',
  )
  patch(
    '/notifications/:note/read',
    async (c) =>
      found(
        await Notice.findOneAndUpdate(
          { _id: id.parse(c.params.note), recipientId: c.uid },
          { isRead: z.boolean().parse(c.body.isRead ?? true) },
          { returnDocument: 'after' },
        ),
      ),
    'personal',
  )
}
