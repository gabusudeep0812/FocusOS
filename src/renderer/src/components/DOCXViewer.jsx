function DOCXViewer({ html }) {
  if (!html) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 12, color: '#475569' }}>
        <span style={{ fontSize: 36 }}>📝</span>
        <p style={{ fontSize: 14, color: '#475569', margin: 0 }}>No content available.</p>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: '#0d1424' }}>
      {/* Toolbar */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 10, padding: '8px 16px',
        background: '#111827', borderBottom: '1px solid rgba(255,255,255,0.06)',
        flexShrink: 0,
      }}>
        <span style={{ fontSize: 14 }}>📝</span>
        <span style={{ color: '#64748b', fontSize: 12, fontWeight: '600' }}>Word Document</span>
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '32px 24px' }}>
        <div
          className="docx-content"
          dangerouslySetInnerHTML={{ __html: html }}
          style={{ maxWidth: '780px', margin: '0 auto' }}
        />
      </div>
    </div>
  )
}

export default DOCXViewer
