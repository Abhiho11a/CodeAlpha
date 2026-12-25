import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import {
  User,
  Member,
  Project,
  Column,
  Task,
  Comment,
  Notice,
  Log,
} from './models.js'
import { addBoard } from './projects.js'
import { password } from './validators.js'
const plans = [
  [
    'Website launch',
    'Publish the redesigned marketing site.',
    [
      'Audit broken links',
      'Map navigation hierarchy',
      'Draft pricing copy',
      'Build homepage wireframes',
      'Test mobile typography',
      'Review brand photography',
      'Implement signup form',
      'Write page metadata',
      'Measure page speed',
      'Verify keyboard navigation',
      'Approve final copy',
      'Publish release notes',
    ],
  ],
  [
    'Mobile beta',
    'Prepare the first private test cohort.',
    [
      'Recruit pilot users',
      'Plan onboarding screens',
      'Prototype offline mode',
      'Review notification settings',
      'Add account recovery',
      'Test Android layouts',
      'Refine empty states',
      'Collect crash reports',
      'Prioritize feedback',
      'Update privacy copy',
      'Record demo walkthrough',
      'Send beta survey',
    ],
  ],
  [
    'Community summit',
    'Coordinate speakers, sponsors and volunteers.',
    [
      'Reserve venue',
      'Collect speaker bios',
      'Plan accessibility support',
      'Review catering options',
      'Open registrations',
      'Design signage',
      'Prepare sponsor brief',
      'Print attendee badges',
      'Confirm livestream setup',
      'Schedule volunteers',
      'Run sound check',
      'Publish session recordings',
    ],
  ],
]
const date = (n) =>
  new Date(Date.now() + n * 86400000).toISOString().slice(0, 10)
export async function seed(secret) {
  const passwordHash = await bcrypt.hash(password.parse(secret), 12)
  await mongoose.connection.transaction(async () => {
    const users = []
    for (const name of [
      'Mira Shah',
      'Leo Brooks',
      'Ava Chen',
      'Sam Ellis',
      'Nora Park',
      'Ishaan Rao',
    ]) {
      const email = name.split(' ')[0].toLowerCase() + '@example.test'
      users.push(await User.create({ name, email, passwordHash }))
    }
    for (const [i, [name, description, titles]] of plans.entries()) {
      const owner = users[i],
        ownerId = owner.id
      const p = await Project.create({
        name,
        description,
        ownerId,
        status: 'Active',
        startDate: date(-10),
        dueDate: date(24),
      })
      const projectId = p.id
      const log = (action, entity, metadata = {}) =>
        Log.create({
          projectId,
          actorId: ownerId,
          actor: owner.name,
          action,
          entityType: entity.constructor.modelName,
          entityId: entity.id,
          metadata,
        })
      await log('project:created', p)
      for (const [j, user] of users.entries()) {
        const role = j === i ? 'Owner' : j === i + 1 ? 'Manager' : 'Member'
        const m = await Member.create({ projectId, userId: user.id, role })
        await log('member:updated', m, { role })
      }
      const board = await addBoard(projectId, 'Delivery')
      const extra = await addBoard(projectId, 'Follow-up')
      for (const [j, title] of titles.entries()) {
        const boardId = j < 10 ? board.id : extra.id
        const col = await Column.findOne({ boardId, position: j % 4 })
        const assigneeId = users[j % 6].id
        const t = await Task.create({
          projectId,
          boardId,
          columnId: col.id,
          title,
          description:
            'Coordinate with the team to ' +
            title.toLowerCase() +
            '. Share the outcome in this thread.',
          createdBy: ownerId,
          assigneeId,
          priority: ['High', 'Medium', 'Urgent', 'Low', 'Medium'][j % 5],
          labels: [['Design', 'Planning', 'Delivery'][j % 3]],
          dueDate: date(j - 3),
          position: await Task.countDocuments({ columnId: col.id }),
        })
        await log('task:created', t, { title, assigneeId })
        await Notice.create({
          projectId,
          entityId: t.id,
          type: 'assignment',
          actorId: ownerId,
          recipientId: assigneeId,
          message: 'Assigned to you Â· ' + title,
        })
        const row = await Comment.create({
          taskId: t.id,
          projectId,
          authorId: ownerId,
          author: owner.name,
          content: 'Can we review â€œ' + title + 'â€ at the next team check-in?',
        })
        await log('comment:created', row, { taskId: t.id })
      }
    }
  })
}
