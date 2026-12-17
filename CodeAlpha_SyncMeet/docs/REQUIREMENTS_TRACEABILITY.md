# Verification matrix
Initial baseline for FR-001 through FR-011 was Not implemented. Final evidence follows.

## Final status
Verification refers to the specific local evidence described here. The remaining manual checks are separate rows.

| Requirement | Status | Evidence or boundary |
|---|---|---|
| FR-001 authentication | Implemented and verified | Account, session, logout, unauthorized socket and protected route tests |
| FR-001 profile editing | Implemented but requires manual verification | PATCH /auth/me and profile view |
| FR-002 meeting creation | Implemented and verified | Browser creation, admission by code and persisted host |
| FR-003 lobby and authorization | Implemented and verified | Camera preview, invitation flow, lock, removal and capacity tests |
| FR-003 device denial | Implemented but requires manual verification | Independent audio and video requests and receive-only transceivers |
| FR-004 multi-user video | Implemented and verified | Four Chrome sessions with live remote audio and video tracks |
| FR-004 physical devices and network recovery | Implemented but requires manual verification | ICE restart, new socket admission and device interoperability |
| FR-005 microphone and camera | Implemented and verified | Browser enable, disable, roster propagation and track shutdown |
| FR-005 physical input switching | Implemented but requires manual verification | Device selection and sender replacement |
| FR-006 screen sharing | Implemented and verified | Chrome test display track, remote frames with camera off and stop |
| FR-006 real desktop and browser stop | Implemented but requires manual verification | Window and tab selection and OS controls |
| FR-007 chat | Implemented and verified | Persistence, duplicate handling, unread count and delivery |
| FR-008 local file sharing | Implemented and verified | Multipart, validation, AES-GCM, protected download and deletion |
| FR-008 expiry and quotas | Implemented but requires manual verification | Cleanup timer, expiry filters and room limits |
| FR-009 collaborative board | Implemented and verified | Canvas revision update, reconnect snapshot, concurrent writes and host clear |
| FR-009 text, eraser and PNG export | Implemented but requires manual verification | Browser tools and manual checklist |
| FR-010 moderation | Implemented and verified | Lock, remove, permanent denial, end and browser cleanup |
| FR-011 history | Implemented and verified | Ended status and four distinct attendees via API |
| File encryption and authorization | Implemented and verified | Ciphertext round trip, tag tampering and membership tests |
| DTLS-SRTP media transport | Implemented but requires manual verification | Native WebRTC exercised, no packet-level capture |
| Production TLS, encrypted database, TURN and S3 | Blocked by external configuration | Requires host, certificates, relay, private credentials and storage |
| Optional shapes and undo | Not implemented | Pen, eraser, text and export shipped. Recording excluded by scope. |
