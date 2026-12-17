import { useEffect, useRef } from 'react'
export function Tile({ stream, local, name, state, presenting, hiddenVideo }) {
  const ref = useRef()
  useEffect(() => {
    ref.current.srcObject = stream || null
  }, [stream])
  return (
    <div className={presenting ? 'tile presenting' : 'tile'}>
      <video
        style={{ opacity: hiddenVideo ? 0 : 1 }}
        autoPlay
        playsInline
        muted={local}
        ref={ref}
      />
      <span>
        {name}
        {presenting ? ' · presenting' : ''} · {state}
      </span>
    </div>
  )
}
