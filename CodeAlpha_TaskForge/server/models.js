import mongoose from 'mongoose'
mongoose.set('transactionAsyncLocalStorage', true)
const id = String
function model(name, fields, ...indices) {
  const schema = new mongoose.Schema(
    {
      _id: {
        type: String,
        default: () => new mongoose.Types.ObjectId().toString(),
      },
      ...fields,
    },
    { timestamps: true, versionKey: false },
  )
  for (const [keys, options] of indices) schema.index(keys, options)
  return mongoose.model(name, schema)
}
const unique = { unique: true }
export const User = model(
  'User',
  {
    name: String,
    email: String,
    avatar: String,
    accountStatus: { type: String, select: false },
    passwordHash: { type: String, select: false },
  },
  [{ email: 1 }, unique],
)
export const Session = model('Session', { userId: id, expiresAt: Date }, [
  { expiresAt: 1 },
  { expireAfterSeconds: 0 },
])
export const Project = model('Project', {
  name: String,
  description: String,
  status: String,
  startDate: String,
  dueDate: String,
  ownerId: id,
  version: { type: Number, default: 0 },
})
export const Member = model(
  'ProjectMembership',
  {
    projectId: id,
    userId: id,
    role: String,
    joinedAt: { type: Date, default: Date.now },
  },
  [{ projectId: 1, userId: 1 }, unique],
  [{ userId: 1 }],
)
export const Invite = model(
  'Invitation',
  {
    projectId: id,
    invitedEmail: String,
    invitedBy: id,
    role: String,
    tokenHash: { type: String, select: false },
    status: String,
    expiresAt: Date,
    acceptedAt: Date,
  },
  [
    { projectId: 1, invitedEmail: 1 },
    { unique: true, partialFilterExpression: { status: 'Pending' } },
  ],
  [{ invitedEmail: 1 }],
)
export const Board = model(
  'Board',
  { projectId: id, name: String, version: { type: Number, default: 0 } },
  [{ projectId: 1 }],
)
export const Column = model(
  'Column',
  {
    projectId: id,
    boardId: id,
    name: String,
    semanticStatus: String,
    position: Number,
  },
  [{ boardId: 1, position: 1 }],
)
export const Task = model(
  'Task',
  {
    projectId: id,
    boardId: id,
    columnId: id,
    title: String,
    description: String,
    createdBy: id,
    assigneeId: id,
    priority: String,
    dueDate: String,
    labels: [String],
    position: Number,
    version: { type: Number, default: 0 },
    archivedAt: Date,
  },
  [{ boardId: 1, columnId: 1, position: 1 }],
  [{ projectId: 1, priority: 1, dueDate: 1 }],
  [{ assigneeId: 1 }],
)
export const Comment = model(
  'Comment',
  { projectId: id, taskId: id, authorId: id, author: String, content: String },
  [{ taskId: 1, createdAt: 1 }],
)
export const Notice = model(
  'Notification',
  {
    recipientId: id,
    actorId: id,
    projectId: id,
    type: String,
    entityId: id,
    message: String,
    isRead: { type: Boolean, default: false },
  },
  [{ recipientId: 1, isRead: 1, createdAt: -1 }],
)
export const Log = model(
  'ActivityLog',
  {
    projectId: id,
    actorId: id,
    actor: String,
    action: String,
    entityType: String,
    entityId: id,
    metadata: Object,
  },
  [{ projectId: 1, createdAt: -1 }],
)
