# MongoDB relationships

```mermaid
erDiagram
 USER ||--o{ SESSION : authenticates
 USER ||--o{ MEMBERSHIP : joins
 PROJECT ||--|{ MEMBERSHIP : includes
 PROJECT ||--o{ INVITATION : issues
 PROJECT ||--|{ BOARD : owns
 BOARD ||--|{ COLUMN : orders
 COLUMN ||--o{ TASK : contains
 USER o|--o{ TASK : assigned
 TASK ||--o{ COMMENT : contains
 USER ||--o{ NOTIFICATION : receives
 PROJECT ||--o{ ACTIVITY : records
```

All IDs are 24-character lowercase hexadecimal strings generated from ObjectIds. Models include createdAt and updatedAt. User email is unique. Sessions have a TTL index and explicit expiry checks. The sole owner appears in Project.ownerId and a membership. A unique projectId/userId pair prevents duplicate joins. A separate userId index serves personal listings.

Invitation has a unique partial index for pending projectId/invitedEmail pairs. Expired rows are marked on listing or reinvitation. Acceptance always checks the clock. Board and column references are validated through their project. Columns index boardId/position. Tasks index boardId/columnId/position, assigneeId and projectId/priority/dueDate. Comments index taskId/createdAt. Notifications index recipientId/isRead/createdAt. Activity logs index projectId/createdAt.

## Retention

Archived is a project lifecycle label. It preserves all records and collaboration rights. Owner deletion transactionally removes the project, members, invitations, boards, columns, tasks, comments, notifications and logs. Hard task deletion removes the discussion and compacts the column. Historical activity and inbox text persist until project deletion or relevant member cleanup. Empty columns may be removed while at least one remains. Removing a member clears assignments and their project notices, revokes their outstanding invitations and preserves authored content. A generic membership notice is created. There is no public history edit endpoint. No automatic retention limit applies to history or closed invitations.
