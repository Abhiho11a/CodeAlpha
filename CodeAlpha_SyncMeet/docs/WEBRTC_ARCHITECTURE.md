# Media design
Use a stable audio and video transceiver pair per connection, including receive-only users with empty senders. Order peers by socket ID to give one side exclusive offer ownership. Answerers bind tracks after applying the offer. Replace senders for device changes and presentation. Buffer candidates until remote SDP is installed. Rebuild on new socket identity.
```mermaid
sequenceDiagram
 participant A
 participant S as Signalling
 participant B
 A->>S: offer SDP
 S->>B: offer
 B->>S: answer SDP
 S->>A: answer
 A->>S: ICE candidates
 S->>B: candidates
 B->>S: ICE candidates
 S->>A: candidates
 A<<->>B: ICE connectivity checks then DTLS and SRTP
```

The browser requests each device independently only after lobby metadata loads. Device disable stops capture and replaces the sender with null. Remote track objects may remain live with frozen frames, so the roster conveys explicit device state. Connection labels come from RTCPeerConnection.connectionState. On failure the designated caller attempts one ICE restart. Rejoin for a new credential set or if recovery fails. Signalling uses an acknowledgement deadline of ten seconds.

Only one participant holds the display reservation. The server expires unconfirmed requests after 60 seconds. After confirmation the browser replaces video with a display track, including for new connections. Browser stop and explicit stop restore the prior live camera or null. A muted microphone stays muted. System audio is excluded. Camera capture can remain active locally during presentation.
