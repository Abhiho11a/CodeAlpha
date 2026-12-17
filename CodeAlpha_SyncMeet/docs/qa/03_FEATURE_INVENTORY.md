# Functional inventory
Each row maps to execution evidence in 04 and 07. A host also has participant capabilities. Paths under meetings use the /api/v1 prefix.

|ID, priority and module|User and page|Interface and collection|Required behavior and test|
|---|---|---|---|
|FR-001 P0 accounts|Visitor and member, register/login/profile|auth/register, login, me, logout → users|Unique account, hash, login, edit, refresh, sign out all tabs|
|FR-002 P0 rooms|Host, dashboard/create|POST meetings → meetings|Single creation per intent and invitation|
|FR-003 P0 admission|Member, join and meet/:code|code lookup, join preflight, room:join → participants|Validate invitation and capacity, lock and removal, live count|
|FR-004 P0 calls|All seats, meeting|ice-config and webrtc events, no media storage|Exchange SDP, ICE, receive live tracks and bytes across four accounts|
|FR-005 P1 devices|All seats, lobby and room|media state, browser APIs|Mute, camera off, devices, denial, cleanup|
|FR-006 P0 display|All seats, room|screen-share events, video sender|Single active display, late viewer, stop, restore|
|FR-007 P2 chat|All seats, Chat|messages and chat events → messages|Deduplication, delivery, history, unread|
|FR-008 P0 files|Live seat, Files|files, download, delete → sharedfiles and private disk|Share, verify bytes and encryption, reject invalid input and unauthorized access|
|FR-009 P0 board|Live seat, Board|whiteboard and events → boards|Draw, type, erase, sync, revision order, host clear, export|
|FR-010 P1 moderation|Host, People and room|participants/remove, settings, end → meetings and participants|Server roles, lock, removal, denial and termination|
|FR-011 P2 history|Member, dashboard/history|meetings/me → meetings, users, participants|Owner and guest visibility, count, dates, status|
|ENC P0 encryption|All seats|WebRTC, files, transport|DTLS, SRTP, GCM, production TLS verification|
|UI P3 navigation|All pages|Router and static assets|Keyboard, direct links, fallback and responsive layout|
