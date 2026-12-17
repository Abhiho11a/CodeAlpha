import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  Video,
  AudioLines,
  MessagesSquare,
  MousePointer2,
  ScreenShare,
  PenLine,
  FolderLock,
  ShieldCheck,
} from 'lucide-react'
import { useSession } from '../context/Session'
export default function Landing() {
  const { user } = useSession()
  return (
    <div className="landing">
      <section className="hero">
        <div className="copy">
          <div className="eyebrow">
            <i /> VIDEO MEETINGS FOR SMALL TEAMS
          </div>
          <h1>
            Meet. Connect.
            <br />
            <em>Collaborate.</em>
          </h1>
          <p>
            Bring up to four people together for a video call. Share your
            screen, sketch ideas and exchange files in one private room.
          </p>
          <div className="actions">
            <Link className="btn" to={user ? '/create' : '/register'}>
              <Video /> New meeting
            </Link>
            <Link className="btn plain" to="/join">
              Join meeting <ArrowUpRight />
            </Link>
          </div>
        </div>
        <div className="art" aria-hidden="true">
          <div className="orbit" />
          <div className="orbit second" />
          <div className="glass back" />
          <div className="glass middle" />
          <div className="glass front">
            <Video fill="white" strokeWidth={1} />
          </div>
          <b className="floating wave">
            <AudioLines />
          </b>
          <b className="floating bubble">
            <MessagesSquare />
          </b>
          <MousePointer2 className="pointer" fill="#89f5d2" />
        </div>
      </section>
      <section className="features">
        {[ScreenShare, PenLine, FolderLock].map((Icon, i) => (
          <div key={i}>
            <Icon />
            <h2>
              {['Screen sharing', 'Shared whiteboard', 'Private files'][i]}
            </h2>
            <p>
              {
                [
                  'Present a tab, window or your entire screen.',
                  'Draw and write together in real time.',
                  'Share encrypted files with people in the room.',
                ][i]
              }
            </p>
          </div>
        ))}
      </section>
      <footer>
        <ShieldCheck /> Encrypted media with WebRTC
      </footer>
    </div>
  )
}
