import { send } from '../../services/api'
export class Mesh {
  constructor(socket, config, tracks, update, error) {
    Object.assign(this, { socket, config, tracks, update, error })
    this.peers = new Map()
    this.listeners = ['offer', 'answer', 'ice-candidate'].map((kind) => {
      const name = 'webrtc:' + kind
      const receive = ({ from, value }) => this.receive(from, kind, value)
      socket.on(name, receive)
      return () => socket.off(name, receive)
    })
  }
  sync(people) {
    const ids = people.map((p) => p.sid).filter((id) => id !== this.socket.id)
    for (const [id, p] of this.peers)
      if (!ids.includes(id)) {
        this.close(p)
        this.peers.delete(id)
      }
    for (const id of ids) if (!this.peers.has(id)) this.create(id)
  }
  create(id) {
    const pc = new RTCPeerConnection(this.config)
    const p = {
      id,
      pc,
      stream: new MediaStream(),
      pending: [],
      chain: Promise.resolve(),
      caller: this.socket.id < id,
    }
    this.peers.set(id, p)
    const render = () => {
      if (this.peers.get(id) === p)
        this.update(id, { state: pc.connectionState, stream: p.stream })
    }
    pc.ontrack = ({ track }) => {
      p.stream.addTrack(track)
      render()
    }
    pc.onicecandidate = (e) => {
      if (e.candidate)
        this.signal(p, 'ice-candidate', e.candidate.toJSON()).catch(this.error)
    }
    pc.onconnectionstatechange = () => {
      render()
      if (pc.connectionState === 'failed') {
        this.error(Error('Connection failed. Check TURN or rejoin.'))
        if (p.caller && !p.retried) {
          p.retried = true
          pc.restartIce()
        }
      }
    }
    pc.onicecandidateerror = (e) => {
      if (e.url?.startsWith('turn'))
        this.error(Error('TURN unreachable. Check your network.'))
    }
    if (p.caller) {
      pc.onnegotiationneeded = () =>
        this.queue(p, async () => {
          await pc.setLocalDescription(await pc.createOffer())
          await this.signal(p, 'offer', pc.localDescription)
        })
      for (const kind of ['audio', 'video'])
        pc.addTransceiver(this.tracks[kind] || kind, { direction: 'sendrecv' })
    }
    render()
  }
  signal(p, kind, value) {
    return send(this.socket, 'webrtc:' + kind, { to: p.id, value })
  }
  queue(p, fn) {
    p.chain = p.chain
      .then(() => {
        if (this.peers.get(p.id) === p) return fn()
      })
      .catch(this.error)
  }
  receive(id, kind, value) {
    const p = this.peers.get(id)
    if (!p) return
    const { pc } = p
    this.queue(p, async () => {
      if (kind === 'ice-candidate') {
        const ice = new RTCIceCandidate(value)
        if (pc.remoteDescription) await pc.addIceCandidate(ice)
        else p.pending.push(ice)
        return
      }
      if ((kind === 'offer') === p.caller) return
      await pc.setRemoteDescription(new RTCSessionDescription(value))
      for (const ice of p.pending.splice(0)) await pc.addIceCandidate(ice)
      if (kind === 'offer') {
        for (const t of pc.getTransceivers()) {
          t.direction = 'sendrecv'
          await t.sender.replaceTrack(
            this.tracks[t.receiver.track.kind] || null,
          )
        }
        await pc.setLocalDescription(await pc.createAnswer())
        await this.signal(p, 'answer', pc.localDescription)
      }
    })
  }
  async replace(kind, track) {
    this.tracks[kind] = track
    await Promise.all(
      [...this.peers.values()].map(({ pc }) =>
        pc
          .getTransceivers()
          .find((t) => t.receiver.track.kind === kind)
          ?.sender.replaceTrack(track),
      ),
    )
  }
  close({ pc }) {
    pc.onconnectionstatechange =
      pc.onnegotiationneeded =
      pc.onicecandidate =
      pc.ontrack =
      pc.onicecandidateerror =
        null
    pc.close()
  }
  destroy() {
    this.listeners.forEach((f) => f())
    this.peers.forEach((p) => this.close(p))
    this.peers.clear()
  }
}
