# Two-session demonstration

Run `npm run demo` after installation. Open http://127.0.0.1:4183 in Chrome and an incognito window. Use the generated SEED_PASSWORD in server/.env for both users. Keep secrets off screen during recording.

1. Sign in as mira@example.test in A and ava@example.test in B. Open Website launch in both windows. Mira owns this project, Leo manages it and Ava is a member.
2. Show the different controls. In A add a High priority card called Review launch video with tomorrow's due date, assign it to Ava and add the Launch label. Watch B update without refreshing. Open Notifications in B and mark the assignment read.
3. Open the new card in both windows. B posts a comment. A replies. Verify author names and edit indicators. B moves the card to In Progress using the handle, then Done using the Column dropdown. A checks Analytics and Activity.
4. Refresh both sessions to show persistence. In A create a separate project. B cannot open its URL. Generate a Member invitation for ava@example.test. Open the private link in B and accept. The Members view in A should update.
5. In A assign a task to Ava. In B open it. Remove Ava from the new project in A. Confirm the project disappears in B, the old URL is denied and the task becomes unassigned in A.
6. For a conflict example, open a task edit form as Mira in two independent sessions. Save a different priority in one. The second form becomes stale after synchronization. The simultaneous HTTP write test also verifies one 200 and one 409.

Use the new project for destructive demonstrations so the seeded projects remain available.
