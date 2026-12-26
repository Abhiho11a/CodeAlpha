import { Project, Session, Invite } from './models.js'
export const site = 'TaskForge'
export const sections = {
  projects: 'name status ownerId dueDate updatedAt',
  tasks: 'title projectId priority assigneeId dueDate updatedAt',
  projectmemberships: 'projectId userId role joinedAt',
  invitations: 'projectId role status expiresAt',
  activitylogs: 'createdAt actor action projectId entityType entityId',
}
export async function disconnect(id, io) {
  await Session.deleteMany({ userId: id })
  io?.in('u:' + id).disconnectSockets(true)
}
export async function change(section, id, action, io) {
  if (section === 'invitations' && action === 'Revoke') {
    return (
      await Invite.updateOne(
        { _id: id, status: 'Pending' },
        { $set: { status: 'Revoked' } },
      )
    ).matchedCount
  }
  if (
    section !== 'projects' ||
    !['Active', 'On Hold', 'Archived'].includes(action)
  )
    return false
  const project = await Project.findOneAndUpdate(
    { _id: id, status: { $ne: action } },
    { $set: { status: action }, $inc: { version: 1 } },
    { returnDocument: 'after' },
  )
  if (project)
    io.to('p:' + id).emit('project:updated', {
      projectId: id,
      version: project.version,
    })
  return !!project
}
