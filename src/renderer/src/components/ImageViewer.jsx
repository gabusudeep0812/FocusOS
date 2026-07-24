import { useState, useEffect, useRef } from 'react'

const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp' }

function ToolBtn({ onClick, disabled, children, title, active }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      style={{
        height: 30, padding: '0 12px',
        border: active ? '1px solid rgba(59,130,246,0.4)' : '1px solid rgba(255,255,255,0.07)',
        borderRadius: 7,
        background: active ? 'rgba(59,130,246,0.12)' : disabled ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.04)',
        color: disabled ? '#334155' : active ? '#93c5fd' : '#94A3B8',
        cursor: disabled ? 'not-allowed' : 'pointer',
        fontSize: 13, fontWeight: active ? '700' : '500',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        transition: 'all 0.12s', flexShrink: 0,
      }}
      onMouseEnter={e => { if (!disabled && !active) e.currentTarget.style.background = 'rgba(255,255,255,0.07)' }}
      onMouseLeave={e => { if (!disabled && !active) e.currentTarget.style.background = 'rgba(255,255,255,0.04)' }}
    >
      {children}
    </button>
  )
}

function ImageViewer({ file }) {
  const [imgSrc, setImgSrc]   = useState(null)
  const [error, setError]     = useState(null)
  const [zoom, setZoom]       = useState(80)
  const blobRef = useRef(null)

  useEffect(() => {
    if (!file) return
    setImgSrc(null); setError(null)
    window.api.readFileBuffer(file).then((buffer) => {
      const ext = file.split('.').pop().toLowerCase()
      const mimeType = MIME[ext] || 'image/jpeg'
      const blob = new Blob([buffer], { type: mimeType })
      const url = URL.createObjectURL(blob)
      if (blobRef.current) URL.revokeObjectURL(blobRef.current)
      blobRef.current = url
      setImgSrc(url)
    }).catch((err) => { console.error('ImageViewer error:', err); setError('Failed to load image.') })
    return () => { if (blobRef.current) URL.revokeObjectURL(blobRef.current) }
  }, [file])

  if (!file) return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 12 }}>
      <span style={{ fontSize: 40 }}>🖼️</span>
      <p style={{ color: '#475569', fontSize: 14, margin: 0 }}>No image selected.</p>
    </div>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: '#0B1220' }}>
      {/* Toolbar */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px',
        background: '#111827', borderBottom: '1px solid rgba(255,255,255,0.06)', flexShrink: 0,
      }}>
        <span style={{ fontSize: 14 }}>🖼️</span>
        <span style={{ color: '#64748b', fontSize: 12, fontWeight: '600', marginRight: 4 }}>Image Viewer</span>
        <div style={{ width: 1, height: 18, background: 'rgba(255,255,255,0.07)' }} />
        <ToolBtn disabled={zoom <= 10} onClick={() => setZoom(z => Math.max(10, z - 15))} title="Zoom out">−</ToolBtn>
        <span style={{ color: '#64748b', fontSize: 12, minWidth: 38, textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>{zoom}%</span>
        <ToolBtn disabled={zoom >= 300} onClick={() => setZoom(z => Math.min(300, z + 15))} title="Zoom in">+</ToolBtn>
        <div style={{ width: 1, height: 18, background: 'rgba(255,255,255,0.07)' }} />
        <ToolBtn onClick={() => setZoom(80)} title="Fit to window" active={zoom === 80}>Fit</ToolBtn>
        <ToolBtn onClick={() => setZoom(100)} title="100%" active={zoom === 100}>100%</ToolBtn>
      </div>

      {/* Image area */}
      <div style={{ flex: 1, overflow: 'auto', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', padding: '28px 24px', background: '#0d1424' }}>
        {error && <div style={{ color: '#f87171', fontSize: 14 }}>{error}</div>}
        {!error && !imgSrc && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, color: '#475569' }}>
            <div style={{ width: 32, height: 32, border: '2.5px solid rgba(255,255,255,0.06)', borderTop: '2.5px solid #3B82F6', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
            <p style={{ fontSize: 13, margin: 0 }}>Loading image…</p>
          </div>
        )}
        {imgSrc && (
          <img
            src={imgSrc}
            alt="Study material"
            style={{
              width: `${zoom}%`, maxWidth: 'none', height: 'auto',
              borderRadius: '12px',
              boxShadow: '0 16px 48px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.06)',
            }}
          />
        )}
      </div>
    </div>
  )
}

export default ImageViewer
