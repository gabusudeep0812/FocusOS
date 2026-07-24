import { useState, useEffect, useRef } from 'react'

const MODES = [
  { label: 'Focus',       duration: 25 * 60, color: '#3B82F6', shadow: 'rgba(59,130,246,0.35)' },
  { label: 'Short Break', duration:  5 * 60, color: '#22C55E', shadow: 'rgba(34,197,94,0.35)'  },
  { label: 'Long Break',  duration: 15 * 60, color: '#7C3AED', shadow: 'rgba(124,58,237,0.35)' },
]

function fmt(s) {
  return `${Math.floor(s / 60).toString().padStart(2,'0')}:${(s % 60).toString().padStart(2,'0')}`
}

function FocusModeCard({ compact }) {
  const [modeIndex, setModeIndex] = useState(0)
  const [timeLeft, setTimeLeft]   = useState(MODES[0].duration)
  const [running, setRunning]     = useState(false)
  const intervalRef = useRef(null)

  const mode     = MODES[modeIndex]
  const progress = ((mode.duration - timeLeft) / mode.duration) * 100
  const radius   = compact ? 18 : 52
  const circ     = 2 * Math.PI * radius
  const offset   = circ - (progress / 100) * circ

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => {
        setTimeLeft(t => {
          if (t <= 1) { clearInterval(intervalRef.current); setRunning(false); return 0 }
          return t - 1
        })
      }, 1000)
    } else { clearInterval(intervalRef.current) }
    return () => clearInterval(intervalRef.current)
  }, [running])

  const switchMode = (i) => { setRunning(false); setModeIndex(i); setTimeLeft(MODES[i].duration) }
  const reset      = () => { setRunning(false); setTimeLeft(mode.duration) }

  // ── Compact ──────────────────────────────────────────────────────────────────
  if (compact) {
    const sz = 42, cx = sz / 2
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ position: 'relative', width: sz, height: sz, flexShrink: 0 }}>
          <svg width={sz} height={sz} style={{ transform: 'rotate(-90deg)' }}>
            <circle cx={cx} cy={cx} r={radius} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth={3.5} />
            <circle cx={cx} cy={cx} r={radius} fill="none" stroke={mode.color} strokeWidth={3.5}
              strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
              style={{ transition: 'stroke-dashoffset 0.5s ease', filter: `drop-shadow(0 0 4px ${mode.color})` }}
            />
          </svg>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '9px', fontWeight: '700', color: '#F8FAFC', fontVariantNumeric: 'tabular-nums' }}>
            {fmt(timeLeft)}
          </div>
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ color: '#64748b', fontSize: '10px', marginBottom: 4 }}>{mode.label}</div>
          <div style={{ display: 'flex', gap: 5 }}>
            <button
              onClick={() => setRunning(r => !r)}
              style={{ padding: '4px 10px', border: 'none', borderRadius: 6, cursor: 'pointer', background: running ? '#dc2626' : mode.color, color: 'white', fontSize: '11px', fontWeight: '600', transition: 'all 0.12s' }}
            >{running ? '⏸' : '▶'}</button>
            <button
              onClick={reset}
              style={{ padding: '4px 8px', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 6, background: 'transparent', color: '#475569', cursor: 'pointer', fontSize: '11px', transition: 'all 0.12s' }}
            >↺</button>
          </div>
        </div>
      </div>
    )
  }

  // ── Full ─────────────────────────────────────────────────────────────────────
  const sz = 124, cx = sz / 2
  return (
    <div style={{
      background: '#111827',
      border: '1px solid rgba(255,255,255,0.07)',
      borderRadius: 16,
      padding: '22px 20px',
      color: 'white',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      gap: 18, minWidth: 240,
      boxShadow: '0 4px 24px rgba(0,0,0,0.25)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ fontSize: 15 }}>⏱</span>
        <h2 style={{ margin: 0, fontSize: '15px', fontWeight: '700', color: '#F8FAFC', letterSpacing: '-0.01em' }}>Focus Timer</h2>
      </div>

      {/* Mode tabs */}
      <div style={{ display: 'flex', gap: 3, background: 'rgba(0,0,0,0.3)', borderRadius: 9, padding: 3 }}>
        {MODES.map((m, i) => (
          <button key={m.label} onClick={() => switchMode(i)} style={{
            padding: '5px 11px', border: 'none', borderRadius: 6, cursor: 'pointer',
            fontSize: '11px', fontWeight: '600', transition: 'all 0.15s',
            background: modeIndex === i ? m.color : 'transparent',
            color: modeIndex === i ? 'white' : '#475569',
            boxShadow: modeIndex === i ? `0 2px 8px ${m.shadow}` : 'none',
          }}>{m.label}</button>
        ))}
      </div>

      {/* SVG ring */}
      <div style={{ position: 'relative', width: sz, height: sz }}>
        <svg width={sz} height={sz} style={{ transform: 'rotate(-90deg)' }}>
          <circle cx={cx} cy={cx} r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={7} />
          <circle cx={cx} cy={cx} r={radius} fill="none" stroke={mode.color} strokeWidth={7}
            strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 0.5s ease', filter: `drop-shadow(0 0 8px ${mode.color})` }}
          />
        </svg>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '27px', fontWeight: '700', fontVariantNumeric: 'tabular-nums', color: '#F8FAFC' }}>
          {fmt(timeLeft)}
        </div>
      </div>

      {/* Controls */}
      <div style={{ display: 'flex', gap: 10 }}>
        <button
          onClick={() => setRunning(r => !r)}
          style={{
            padding: '10px 26px', border: 'none', borderRadius: 10, cursor: 'pointer',
            background: running ? '#dc2626' : mode.color, color: 'white',
            fontWeight: '700', fontSize: '14px', transition: 'all 0.15s',
            boxShadow: `0 4px 14px ${running ? 'rgba(220,38,38,0.35)' : mode.shadow}`,
          }}
        >{running ? '⏸ Pause' : timeLeft === mode.duration ? '▶ Start' : '▶ Resume'}</button>
        <button
          onClick={reset}
          style={{ padding: '10px 13px', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 10, background: 'transparent', color: '#475569', cursor: 'pointer', fontSize: '16px', transition: 'all 0.12s' }}
          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; e.currentTarget.style.color = '#94A3B8' }}
          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#475569' }}
        >↺</button>
      </div>
    </div>
  )
}

export default FocusModeCard
