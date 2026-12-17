import { Camera, CameraOff, Mic, MicOff, Settings } from 'lucide-react'
import { useState } from 'react'
export default function Controls({ device, sharing }) {
  const [open, set] = useState(false)
  const { busy, stream, change, selected, devices } = device
  return (
    <>
      {['audio', 'video'].map((k, i) => {
        const enabled = !!stream?.getTracks().some((t) => t.kind === k)
        const Icon = i ? (enabled ? Camera : CameraOff) : enabled ? Mic : MicOff
        const label =
          (enabled ? 'Disable ' : 'Enable ') + (i ? 'camera' : 'microphone')
        return (
          <button
            disabled={busy || (sharing && i === 1)}
            key={k}
            title={label}
            aria-label={label}
            className={enabled ? 'plain' : 'off'}
            onClick={() => change(k, selected[k], enabled)}
          >
            <Icon />
          </button>
        )
      })}
      <button
        title="Devices"
        aria-label="Devices"
        className="plain"
        onClick={() => set(!open)}
      >
        <Settings />
      </button>
      {open && (
        <div className="device card">
          {['audio', 'video'].map((k) => (
            <label key={k}>
              {k === 'audio' ? 'Microphone' : 'Camera'}
              <select
                disabled={
                  (sharing && k === 'video') ||
                  !stream?.getTracks().some((t) => t.kind === k)
                }
                value={selected[k] || ''}
                onChange={(e) => change(k, e.target.value)}
              >
                {devices
                  .filter((d) => d.kind === k + 'input')
                  .map((d) => (
                    <option key={d.deviceId} value={d.deviceId}>
                      {d.label || k}
                    </option>
                  ))}
              </select>
            </label>
          ))}
          <button onClick={() => set(false)}>Done</button>
        </div>
      )}
    </>
  )
}
