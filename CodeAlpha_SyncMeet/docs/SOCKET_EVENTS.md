# Socket.IO events
Connect at /socket.io with credentials and a matching browser Origin using WebSocket. Socket authentication failure emits connect_error. Every request takes one object and an acknowledgement callback. Success is {ok:true,result?}, failure is {status,error} using HTTP-style codes. Without a callback failures emit room:error. A client timeout after ten seconds indicates uncertain completion. Retry chat using the same clientMessageId and refresh the board before resubmission. Send {} for empty requests. Only join may be sent outside a room. All requests use authenticated identity. See API_REFERENCE.md for named data shapes.

| Incoming request | Payload | Ack result and broadcasts |
|---|---|---|
| room:join | {meetingCode} | Meeting, private room:joined Meeting, room:participant-joined Person and room:participants [Person] |
| room:leave | {} | room:participant-left Person and room:participants [Person] to remaining seats |
| webrtc:offer, webrtc:answer | {to:sid,value:{type,sdp}} | same event with {from:sid,value} to other live target only |
| webrtc:ice-candidate | {to:sid,value:{candidate,sdpMid,sdpMLineIndex,usernameFragment?}} | same unicast format |
| media:microphone-state, media:camera-state | {enabled:boolean} | same event with Person and new roster |
| media:screen-share-request | {} | reserves one presenter for 60 seconds or 409 |
| media:screen-share-started, media:screen-share-stopped | {} | same event with Person and new roster, start requires reservation |
| chat:send | {clientMessageId,content} | Message, chat:message on first insert |
| whiteboard:operation | {operationId,type,epoch,points?,color?,width?,text?} | {revision}, whiteboard:operation-accepted or whiteboard:cleared with committed operation |
| whiteboard:snapshot | {} | Board, also private whiteboard:snapshot |

HTTP actions publish room:locked true, room:unlocked false, room:removed to the target or room:ended to each seat without payload, file:shared File and file:deleted {_id}. Clients close on removal or end. Membership ends before any further signalling. Only hosts can clear or moderate. Whiteboard type is pen, eraser, text or clear. Ink is #RRGGBB and thickness is 1–30. Text length is 1–160. SDP length is capped at 60000 and candidate at 4096. Socket packets are limited to 64 KiB, 100 application requests per second per connection and 12 chat sends per ten seconds. Heartbeat timeout is 12 seconds after a missed ping. Rejoin after disconnect with a new ID. Fetch fresh history and snapshots. See SIGNALLING_PROTOCOL.md.
