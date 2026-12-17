# Project permissions

Every authenticated account may create a project. Roles below apply only inside one project. Nonmembers receive no project reads or writes. They can view invitations addressed to their account and accept with a valid secret.

| Operation | Owner | Manager | Member |
|---|---|---|---|
| Read boards, cards, team, reports, history | Yes | Yes | Yes |
| Edit project or archive | Yes | No | No |
| Permanently delete project | Yes | No | No |
| Invite | Manager or Member | Member | No |
| Revoke pending invitation | Any | Own | No |
| Change roles | Nonowners | No | No |
| Remove teammates | Nonowners | No | No |
| Leave | No | Yes | Yes |
| Create or rename board | Yes | Yes | No |
| Add, edit, reorder or delete empty columns | Yes | Yes | No |
| Create task | Any active assignee | Any active assignee | Unassigned or self |
| Change title, description, labels, assignee, deadline or priority | Yes | Yes | No |
| Move or reorder | Any card | Any card | Assigned to self |
| Delete task | Yes | No | No |
| Read and add comments | Yes | Yes | Yes |
| Edit or delete comment | Own | Own | Own |
| Notification reads and changes | Own | Own | Own |

The sole owner cannot resign, demote themselves or transfer ownership. Archiving preserves ownership. Invitation and assignment targets are checked in the transaction. Role inputs name the requested grant. The authenticated actor's authority comes from stored membership.
