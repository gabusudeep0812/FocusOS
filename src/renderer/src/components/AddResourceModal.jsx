const TYPES = [
  { type: 'pdf',         icon: '📄', label: 'PDF Document',    desc: 'Upload lecture notes, papers, textbooks',      color: '#fca5a5' },
  { type: 'pptx',        icon: '📊', label: 'PowerPoint',       desc: 'View slides directly inside FocusOS',          color: '#fdba74' },
  { type: 'docx',        icon: '📝', label: 'Word Document',    desc: 'Read DOCX files with full formatting',         color: '#93c5fd' },
  { type: 'image',       icon: '🖼️', label: 'Image',            desc: 'Diagrams, charts, screenshots, notes',         color: '#c4b5fd' },
  { type: 'folder',      icon: '📁', label: 'Study Folder',     desc: 'Auto-scan all study files in a folder',        color: '#fde047' },
  { type: 'application', icon: '🚀', label: 'Application',      desc: 'Launch an external app from Focus Mode',       color: '#86efac' },
]

function AddResourceModal({ open, onClose, onPick }) {
  if (!open) return null
  const pick = (type) => { onPick(type); onClose() }

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0,
        background: 'rgba(0,0,0,0.7)',
        backdropFilter: 'blur(6px)',
        display: 'flex', justifyContent: 'center', alignItems: 'center',
        zIndex: 2000,
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          width: 440,
          background: '#111827',
          borderRadius: 18,
          border: '1px solid rgba(255,255,255,0.09)',
          boxShadow: '0 32px 80px rgba(0,0,0,0.7)',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div style={{
          padding: '18px 20px 14px',
          borderBottom: '1px solid rgba(255,255,255,0.07)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div>
            <h2 style={{ color: '#F8FAFC', margin: 0, fontSize: '16px', fontWeight: '700', letterSpacing: '-0.01em' }}>Add Resource</h2>
            <p style={{ color: '#475569', margin: '3px 0 0', fontSize: '12px' }}>Choose the type of file to add to your workspace</p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: 9, width: 30, height: 30, cursor: 'pointer', color: '#64748b',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15,
              transition: 'all 0.12s',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.09)'; e.currentTarget.style.color = '#94A3B8' }}
            onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; e.currentTarget.style.color = '#64748b' }}
          >✕</button>
        </div>

        {/* Types */}
        <div style={{ padding: '10px' }}>
          {TYPES.map(({ type, icon, label, desc, color }) => (
            <button
              key={type}
              onClick={() => pick(type)}
              style={{
                width: '100%', display: 'flex', alignItems: 'center', gap: 14,
                padding: '11px 14px', borderRadius: 11, marginBottom: 3,
                background: 'transparent', border: '1px solid transparent',
                cursor: 'pointer', textAlign: 'left', transition: 'all 0.12s',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = '#1A2332'
                e.currentTarget.style.borderColor = 'rgba(59,130,246,0.2)'
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = 'transparent'
                e.currentTarget.style.borderColor = 'transparent'
              }}
            >
              <div style={{
                width: 38, height: 38, borderRadius: 10,
                background: `${color}15`, border: `1px solid ${color}25`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 19, flexShrink: 0,
              }}>{icon}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ color: '#e2e8f0', fontSize: '13.5px', fontWeight: '600' }}>{label}</div>
                <div style={{ color: '#475569', fontSize: '12px', marginTop: 1 }}>{desc}</div>
              </div>
              <div style={{ color: '#334155', fontSize: 14, flexShrink: 0 }}>›</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

export default AddResourceModal
