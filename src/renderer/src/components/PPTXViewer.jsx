import { useState, useRef, useEffect, useCallback } from 'react'

const EMU_PER_PT = 12700 // 914400 / 72

// ── Fill → CSS ────────────────────────────────────────────────────────────────

function fillToStyle(fill) {
  if (!fill) return {}
  if (fill.type === 'solid') return { background: fill.color }
  if (fill.type === 'gradient') {
    const stops = fill.stops.map((s) => `${s.color} ${(s.pos * 100).toFixed(1)}%`).join(', ')
    return { background: `linear-gradient(${fill.angle}deg, ${stops})` }
  }
  if (fill.type === 'image') return { backgroundImage: `url(${fill.data})`, backgroundSize: 'cover', backgroundPosition: 'center' }
  return {}
}

// ── Run renderer ─────────────────────────────────────────────────────────────

function Run({ run, scale }) {
  const fsPx = run.fontSize
    ? Math.max(7, run.fontSize * EMU_PER_PT * scale)
    : Math.max(7, 12 * EMU_PER_PT * scale)

  const ff = run.fontFace && !run.fontFace.startsWith('+') && run.fontFace !== 'Calibri'
    ? `"${run.fontFace}", sans-serif`
    : 'inherit'

  return (
    <span style={{
      fontSize: fsPx,
      fontWeight: run.bold ? '700' : '400',
      fontStyle: run.italic ? 'italic' : 'normal',
      textDecoration: run.underline ? 'underline' : 'none',
      color: run.color || 'inherit',
      fontFamily: ff,
      whiteSpace: 'pre-wrap',
    }}>
      {run.text}
    </span>
  )
}

// ── Paragraph renderer ────────────────────────────────────────────────────────

function Para({ para, scale }) {
  if (para.lineBreak) return <div style={{ height: Math.max(4, 12 * EMU_PER_PT * scale) }} />
  if (!para.runs.length) return <div style={{ height: Math.max(4, 12 * EMU_PER_PT * scale) }} />

  const sizes = para.runs.map((r) => r.fontSize).filter(Boolean)
  const maxSz = sizes.length ? Math.max(...sizes) : 12
  const lineH = Math.max(8, maxSz * EMU_PER_PT * scale * 1.25)

  return (
    <div style={{ textAlign: para.align || 'left', minHeight: lineH, lineHeight: 1.25 }}>
      {para.runs.map((r, i) => <Run key={i} run={r} scale={scale} />)}
    </div>
  )
}

// ── Table renderer ────────────────────────────────────────────────────────────

function TableShape({ shape, scale }) {
  const { rows, firstRowBold, cx, cy } = shape
  if (!rows || !rows.length) return null

  const totalW = cx * scale
  const totalH = cy * scale
  const rowH = totalH / rows.length

  const colCount = Math.max(...rows.map((r) => r.reduce((a, c) => a + (c.hMerge ? 0 : c.gridSpan || 1), 0)))
  const colW = totalW / Math.max(colCount, 1)

  return (
    <table style={{ width: totalW, borderCollapse: 'collapse', tableLayout: 'fixed', fontSize: Math.max(7, 9 * EMU_PER_PT * scale) }}>
      <tbody>
        {rows.map((row, ri) => (
          <tr key={ri} style={{ height: rowH }}>
            {row.filter((c) => !c.hMerge && !c.vMerge).map((cell, ci) => {
              const bgStyle = cell.fill ? fillToStyle(cell.fill) : {}
              const isHeader = firstRowBold && ri === 0
              const text = cell.paragraphs?.flatMap((p) => p.runs.map((r) => r.text)).join(' ') || ''
              const textColor = cell.paragraphs?.[0]?.runs?.[0]?.color || '#000000'
              return (
                <td
                  key={ci}
                  colSpan={cell.gridSpan || 1}
                  style={{
                    ...bgStyle,
                    border: '1px solid rgba(0,0,0,0.18)',
                    padding: `${Math.max(2, scale * 45720)}px ${Math.max(3, scale * 91440)}px`,
                    color: textColor,
                    fontWeight: isHeader ? '700' : '400',
                    verticalAlign: 'middle',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    maxWidth: colW * (cell.gridSpan || 1),
                  }}
                >
                  {text}
                </td>
              )
            })}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

// ── Shape renderer ────────────────────────────────────────────────────────────

function Shape({ shape, scale }) {
  const { x, y, cx, cy, rot } = shape

  const pos = {
    position: 'absolute',
    left: x * scale,
    top: y * scale,
    width: cx * scale,
    height: cy * scale,
    overflow: 'hidden',
    transform: rot ? `rotate(${rot}deg)` : undefined,
    transformOrigin: '50% 50%',
    boxSizing: 'border-box',
  }

  if (shape.type === 'image') {
    return (
      <div style={pos}>
        <img
          src={shape.src}
          draggable={false}
          style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
          alt=""
        />
      </div>
    )
  }

  if (shape.type === 'rect') {
    return <div style={{ ...pos, ...fillToStyle(shape.fill) }} />
  }

  if (shape.type === 'placeholder') {
    return (
      <div style={{
        ...pos,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'rgba(0,0,0,0.04)', border: '1px dashed rgba(0,0,0,0.25)',
        color: '#666', textAlign: 'center', padding: 8, boxSizing: 'border-box',
        fontSize: Math.max(9, 14 * EMU_PER_PT * scale),
      }}>
        {shape.label}
      </div>
    )
  }

  if (shape.type === 'table') {
    return (
      <div style={{ ...pos, overflow: 'visible' }}>
        <TableShape shape={shape} scale={scale} />
      </div>
    )
  }

  if (shape.type === 'text') {
    const fillStyle = shape.fill ? fillToStyle(shape.fill) : {}
    const anchor = shape.anchor || 'ctr'
    const justify = anchor === 'b' ? 'flex-end' : anchor === 't' ? 'flex-start' : 'center'
    const padPx = Math.max(3, cx * scale * 0.025)

    return (
      <div style={{
        ...pos,
        ...fillStyle,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: justify,
        padding: `${padPx}px`,
        wordBreak: shape.wrap ? 'break-word' : 'nowrap',
      }}>
        {shape.paragraphs.map((p, pi) => <Para key={pi} para={p} scale={scale} />)}
      </div>
    )
  }

  return null
}

// ── Slide canvas ──────────────────────────────────────────────────────────────

function SlideCanvas({ slide, viewerWidth }) {
  if (!slide) return null
  const { widthEMU = 9144000, heightEMU = 6858000, background, shapes } = slide
  const scale = viewerWidth / widthEMU
  const viewerH = Math.round(heightEMU * scale)
  const bgStyle = background ? fillToStyle(background) : { background: '#ffffff' }

  return (
    <div style={{
      position: 'relative',
      width: viewerWidth,
      height: viewerH,
      overflow: 'hidden',
      flexShrink: 0,
      boxShadow: '0 8px 40px rgba(0,0,0,0.6)',
      ...bgStyle,
    }}>
      {shapes.map((s, i) => <Shape key={i} shape={s} scale={scale} />)}
      {slide.parseError && (
        <div style={{ position: 'absolute', bottom: 8, left: 8, fontSize: 9, color: 'rgba(255,100,100,0.6)', background: 'rgba(0,0,0,0.4)', padding: '2px 6px', borderRadius: 4 }}>
          ⚠ Partial render
        </div>
      )}
    </div>
  )
}

// ── Mini thumbnail ────────────────────────────────────────────────────────────

function Thumbnail({ slide, index, isActive, onClick }) {
  const W = 80
  const { widthEMU = 9144000, heightEMU = 6858000, background } = slide
  const H = Math.round(heightEMU / widthEMU * W)
  const bgStyle = background ? fillToStyle(background) : { background: '#ffffff' }

  return (
    <button
      onClick={onClick}
      title={slide.title}
      style={{
        flexShrink: 0,
        width: W,
        height: H,
        border: isActive ? '2px solid #3B82F6' : '2px solid rgba(255,255,255,0.08)',
        borderRadius: 5,
        padding: 0,
        cursor: 'pointer',
        overflow: 'hidden',
        position: 'relative',
        boxShadow: isActive ? '0 0 0 2px rgba(59,130,246,0.3)' : 'none',
        transition: 'border-color 0.12s, box-shadow 0.12s',
        ...bgStyle,
      }}
    >
      {/* Mini text placeholder */}
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', padding: 4, gap: 2, overflow: 'hidden' }}>
        {slide.title && (
          <div style={{ fontSize: 5, fontWeight: '700', color: background?.color === '#ffffff' || !background ? '#111' : '#fff', lineHeight: 1.2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {slide.title}
          </div>
        )}
      </div>
      {/* Slide number badge */}
      <div style={{ position: 'absolute', bottom: 2, right: 3, fontSize: 8, color: isActive ? '#60a5fa' : 'rgba(255,255,255,0.5)', fontWeight: '700', background: 'rgba(0,0,0,0.4)', padding: '1px 3px', borderRadius: 3 }}>
        {index + 1}
      </div>
    </button>
  )
}

// ── Toolbar button ────────────────────────────────────────────────────────────

function TBtn({ onClick, disabled, title, children, active }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      style={{
        height: 30, minWidth: 30, padding: '0 8px',
        border: 'none', borderRadius: 7,
        background: active
          ? 'rgba(59,130,246,0.25)'
          : disabled ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.06)',
        color: disabled ? '#2d3748' : active ? '#93c5fd' : '#94A3B8',
        cursor: disabled ? 'not-allowed' : 'pointer',
        fontSize: 13, fontWeight: 600,
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
        transition: 'all 0.12s', flexShrink: 0,
      }}
      onMouseEnter={e => { if (!disabled) e.currentTarget.style.background = 'rgba(59,130,246,0.18)' }}
      onMouseLeave={e => { if (!disabled) e.currentTarget.style.background = active ? 'rgba(59,130,246,0.25)' : disabled ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.06)' }}
    >
      {children}
    </button>
  )
}

// ── Main viewer ───────────────────────────────────────────────────────────────

function PPTXViewer({ slides, onSlideChange }) {
  const [current, setCurrent] = useState(0)
  const [zoom, setZoom]       = useState(100)
  const [showNotes, setShowNotes] = useState(false)
  const [showThumbs, setShowThumbs] = useState(true)
  const canvasRef = useRef(null)
  const thumbRef  = useRef(null)

  const total = slides?.length || 0

  const goTo = useCallback((n) => {
    const next = Math.max(0, Math.min(total - 1, n))
    setCurrent(next)
    if (onSlideChange) onSlideChange(next + 1)
    // scroll thumbnail into view
    if (thumbRef.current) {
      const btn = thumbRef.current.children[next]
      if (btn) btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
    }
  }, [total, onSlideChange])

  // Keyboard navigation
  useEffect(() => {
    const handler = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); goTo(current + 1) }
      if (e.key === 'ArrowLeft'  || e.key === 'ArrowUp')   { e.preventDefault(); goTo(current - 1) }
      if (e.key === 'Home') goTo(0)
      if (e.key === 'End')  goTo(total - 1)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [current, goTo, total])

  // Mouse wheel zoom on canvas
  useEffect(() => {
    const el = canvasRef.current
    if (!el) return
    const handler = (e) => {
      if (e.ctrlKey) {
        e.preventDefault()
        setZoom((z) => Math.max(30, Math.min(250, z + (e.deltaY < 0 ? 10 : -10))))
      }
    }
    el.addEventListener('wheel', handler, { passive: false })
    return () => el.removeEventListener('wheel', handler)
  }, [])

  if (!slides || slides.length === 0) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', flexDirection: 'column', gap: 12 }}>
        <span style={{ fontSize: 38, opacity: 0.3 }}>📊</span>
        <p style={{ color: '#475569', fontSize: 13, margin: 0 }}>No slides found in this presentation.</p>
      </div>
    )
  }

  const slide = slides[current]

  // Compute display width from zoom
  const baseWidth = 860
  const displayWidth = Math.round(baseWidth * zoom / 100)

  // Aspect ratio
  const { widthEMU = 9144000, heightEMU = 6858000 } = slide
  const displayHeight = Math.round(heightEMU / widthEMU * displayWidth)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: '#0B1220', userSelect: 'none' }}>

      {/* ── Toolbar ── */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px',
        background: '#111827', borderBottom: '1px solid rgba(255,255,255,0.06)',
        flexShrink: 0, flexWrap: 'wrap',
      }}>
        {/* Navigation */}
        <TBtn disabled={current === 0} onClick={() => goTo(0)} title="First slide">⏮</TBtn>
        <TBtn disabled={current === 0} onClick={() => goTo(current - 1)} title="Previous (←)">‹</TBtn>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span style={{ color: '#F8FAFC', fontWeight: '700', fontSize: 13, fontVariantNumeric: 'tabular-nums' }}>{current + 1}</span>
          <span style={{ color: '#334155', fontSize: 12 }}>/</span>
          <span style={{ color: '#64748b', fontSize: 13 }}>{total}</span>
        </div>

        <TBtn disabled={current === total - 1} onClick={() => goTo(current + 1)} title="Next (→)">›</TBtn>
        <TBtn disabled={current === total - 1} onClick={() => goTo(total - 1)} title="Last slide">⏭</TBtn>

        <div style={{ width: 1, height: 18, background: 'rgba(255,255,255,0.08)', margin: '0 2px' }} />

        {/* Zoom */}
        <TBtn disabled={zoom <= 30} onClick={() => setZoom((z) => Math.max(30, z - 15))} title="Zoom out (Ctrl+Scroll)">−</TBtn>
        <span style={{ color: '#64748b', fontSize: 11, minWidth: 40, textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>{zoom}%</span>
        <TBtn disabled={zoom >= 250} onClick={() => setZoom((z) => Math.min(250, z + 15))} title="Zoom in (Ctrl+Scroll)">+</TBtn>
        <TBtn onClick={() => setZoom(100)} title="Reset zoom">Fit</TBtn>

        <div style={{ width: 1, height: 18, background: 'rgba(255,255,255,0.08)', margin: '0 2px' }} />

        {/* View toggles */}
        <TBtn active={showThumbs} onClick={() => setShowThumbs((v) => !v)} title="Toggle thumbnails">⊞ Slides</TBtn>
        {slide?.notes && <TBtn active={showNotes} onClick={() => setShowNotes((v) => !v)} title="Toggle speaker notes">🗒 Notes</TBtn>}

        {/* Slide title */}
        <div style={{ flex: 1, overflow: 'hidden', marginLeft: 8 }}>
          {slide.title && (
            <span style={{ color: '#475569', fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }}>
              {slide.title}
            </span>
          )}
        </div>

        {/* Keyboard hint */}
        <span style={{ color: '#1e293b', fontSize: 10, flexShrink: 0 }}>← → to navigate</span>
      </div>

      {/* ── Content area ── */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>

        {/* Thumbnail strip */}
        {showThumbs && (
          <div style={{
            width: 100, background: '#0a0f1a', borderRight: '1px solid rgba(255,255,255,0.06)',
            overflowY: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center',
            gap: 8, padding: '10px 6px', flexShrink: 0,
          }}
            ref={thumbRef}
          >
            {slides.map((s, i) => (
              <Thumbnail key={i} slide={s} index={i} isActive={i === current} onClick={() => goTo(i)} />
            ))}
          </div>
        )}

        {/* Slide canvas + notes */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {/* Canvas scroll area */}
          <div
            ref={canvasRef}
            style={{ flex: 1, overflowY: 'auto', overflowX: 'auto', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', padding: 32, background: '#0d1424' }}
            tabIndex={0}
          >
            <SlideCanvas slide={slide} viewerWidth={displayWidth} />
          </div>

          {/* Speaker notes */}
          {showNotes && slide.notes && (
            <div style={{
              height: 100, overflowY: 'auto', flexShrink: 0,
              background: '#111827', borderTop: '1px solid rgba(255,255,255,0.06)',
              padding: '10px 16px',
            }}>
              <p style={{ color: '#64748b', fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 6px' }}>Speaker Notes</p>
              <p style={{ color: '#94A3B8', fontSize: 12, margin: 0, lineHeight: 1.6 }}>{slide.notes}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default PPTXViewer
