import { useRef, useEffect, useState } from 'react'
import { api, send } from '../../services/api'
import { Pen, Type, Eraser, Download } from 'lucide-react'
function render(canvas, objects) {
  const ctx = canvas.getContext('2d'),
    w = canvas.width,
    h = canvas.height
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, w, h)
  ctx.lineCap = ctx.lineJoin = 'round'
  for (const { points, color, width, type, text } of objects) {
    ctx.lineWidth = width
    ctx.strokeStyle = ctx.fillStyle = type === 'eraser' ? 'white' : color
    const [x, y] = points[0]
    if (type === 'text') {
      ctx.font = 22 + width + 'px sans-serif'
      ctx.fillText(text, x * w, y * h)
      continue
    }
    ctx.beginPath()
    ctx.moveTo(x * w, y * h)
    for (const [a, b] of points) ctx.lineTo(a * w, b * h)
    if (points.length === 1) ctx.lineTo(x * w + 0.1, y * h)
    ctx.stroke()
  }
}
export default function Board({ socket, path, host, error }) {
  const canvas = useRef(),
    draft = useRef(),
    state = useRef(),
    [tool, choose] = useState('pen'),
    [width, size] = useState(5),
    [color, tint] = useState('#6943da'),
    [rev, set] = useState(),
    [failed, setFailed] = useState(false)
  const paint = () => {
    if (canvas.current && state.current)
      render(canvas.current, state.current.objects.concat(draft.current || []))
  }
  useEffect(() => {
    if (!failed) paint()
  }, [failed])
  function apply(b) {
    if (state.current?.revision > b.revision) return
    if (b.epoch !== state.current?.epoch) draft.current = null
    setFailed(false)
    state.current = b
    set(b.revision)
    paint()
  }
  const sync = async () => {
    try {
      apply(await api(path + '/whiteboard'))
    } catch {
      setFailed(true)
    }
  }
  useEffect(() => {
    const accept = (op) => {
      const b = state.current
      if (!b || op.revision !== b.revision + 1) return sync()
      apply({
        revision: op.revision,
        epoch: op.epoch,
        objects: op.type === 'clear' ? [] : [...b.objects, op],
      })
    }
    const events = ['whiteboard:operation-accepted', 'whiteboard:cleared']
    events.forEach((k) => socket.on(k, accept))
    sync()
    return () => events.forEach((k) => socket.off(k, accept))
  }, [socket, path])
  const commit = (op) =>
    send(socket, 'whiteboard:operation', op).catch((e) => {
      error(e)
      sync()
    })
  const make = (type, points) => ({
    type,
    points,
    color,
    width,
    epoch: state.current.epoch,
    operationId: crypto.randomUUID(),
  })
  const point = (e) => {
    const r = canvas.current.getBoundingClientRect()
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height].map(
      (n) => Math.max(0, Math.min(1, n)),
    )
  }
  if (failed)
    return (
      <div role="alert">
        <p>Could not load the whiteboard.</p>
        <button onClick={sync}>Retry board</button>
      </div>
    )
  return (
    <div className="board">
      <div className="controls">
        {[Pen, Type, Eraser].map((Icon, i) => {
          const k = ['pen', 'text', 'eraser'][i]
          return (
            <button
              key={k}
              aria-label={k}
              aria-pressed={tool === k}
              className={tool === k ? '' : 'plain'}
              onClick={() => choose(k)}
            >
              <Icon />
            </button>
          )
        })}
        <input
          aria-label="Ink"
          type="color"
          value={color}
          onChange={(e) => tint(e.target.value)}
        />
        <input
          aria-label="Thickness"
          type="range"
          min="1"
          max="30"
          value={width}
          onChange={(e) => size(+e.target.value)}
        />
        {host && (
          <button
            disabled={rev === undefined}
            onClick={() =>
              confirm('Clear the board for everyone?') &&
              commit(make('clear', []))
            }
          >
            Clear
          </button>
        )}
        <button
          aria-label="Export PNG"
          onClick={() => {
            const a = document.createElement('a')
            a.download = 'board.png'
            a.href = canvas.current.toDataURL()
            a.click()
          }}
        >
          <Download />
        </button>
        Revision {rev ?? '…'}
      </div>
      <canvas
        ref={canvas}
        width={1400}
        height={800}
        onPointerDown={(e) => {
          if (!state.current || !e.isPrimary) return
          const op = make(tool, [point(e)])
          if (tool === 'text') {
            op.text = prompt('Write on board')?.trim()
            if (op.text) commit(op)
            return
          }
          canvas.current.setPointerCapture(e.pointerId)
          draft.current = op
          paint()
        }}
        onPointerMove={(e) => {
          const op = draft.current
          if (!op || !e.isPrimary) return
          op.points.push(point(e))
          paint()
          if (op.points.length === 200) {
            commit(op)
            draft.current = make(op.type, [point(e)])
          }
        }}
        onPointerUp={(e) => {
          if (draft.current && e.isPrimary) {
            commit(draft.current)
            draft.current = null
          }
        }}
        onPointerCancel={() => {
          draft.current = null
          paint()
        }}
      />
    </div>
  )
}
