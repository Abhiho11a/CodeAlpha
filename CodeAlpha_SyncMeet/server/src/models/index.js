import mongoose from 'mongoose'
export const id = mongoose.Schema.Types.ObjectId
export function model(name, fields, unique, indexOptions = {}) {
  const schema = new mongoose.Schema(fields, { timestamps: true })
  if (unique) schema.index(unique, { unique: true, ...indexOptions })
  return mongoose.model(name, schema)
}
export const User = model('User', {
  name: String,
  email: { type: String, unique: true },
  avatar: String,
  accountStatus: { type: String, select: false },
  passwordHash: String,
  version: { type: Number, default: 0 },
})
export const Meeting = model(
  'Meeting',
  {
    clientRequestId: { type: String, select: false },
    meetingCode: { type: String, unique: true },
    title: String,
    hostId: { type: id, index: true },
    capacity: { type: Number, default: 4 },
    status: { type: String, default: 'created' },
    isLocked: { type: Boolean, default: false },
    startedAt: Date,
    endedAt: Date,
  },
  { hostId: 1, clientRequestId: 1 },
  { partialFilterExpression: { clientRequestId: { $type: 'string' } } },
)
export const Participant = model(
  'Participant',
  {
    meetingId: id,
    userId: { type: id, index: true },
    role: String,
    participantStatus: String,
    firstJoinedAt: Date,
    lastJoinedAt: Date,
    leftAt: Date,
    removedAt: Date,
  },
  { meetingId: 1, userId: 1 },
)
