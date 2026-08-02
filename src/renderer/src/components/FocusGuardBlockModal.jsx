function FocusGuardBlockModal({ appName, onReturnToStudy, onEndSession }) {
  return (
    <div style={{
      position: 'fixed', inset: 0,
      background: 'rgba(5,8,15,0.97)',
      backdropFilter: 'blur(10px)',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      zIndex: 1500,
      textAlign: 'center',
      padding: 24,
    }}>
      <div style={{
        width: 84, height: 84, borderRadius: 22, marginBottom: 22,
        background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40,
      }}>🛡️</div>

      <h1 style={{ color: '#F8FAFC', fontSize: '30px', fontWeight: '800', margin: '0 0 16px', letterSpacing: '-0.02em' }}>
        Focus Guard Active
      </h1>

      <p style={{ color: '#94A3B8', fontSize: '16px', margin: '0 0 36px', maxWidth: 460, lineHeight: 1.5 }}>
        "{appName} is restricted during your study session."
      </p>

      <div style={{ display: 'flex', gap: 14 }}>
        <button
          onClick={onReturnToStudy}
          style={{
            padding: '12px 26px', borderRadius: 11, border: 'none',
            background: '#3B82F6', color: 'white', fontSize: '14px', fontWeight: '700', cursor: 'pointer',
            boxShadow: '0 4px 16px rgba(59,130,246,0.35)', transition: 'all 0.12s',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = '#2563eb')}
          onMouseLeave={(e) => (e.currentTarget.style.background = '#3B82F6')}
        >
          Return to Study
        </button>
        <button
          onClick={onEndSession}
          style={{
            padding: '12px 26px', borderRadius: 11, border: '1px solid rgba(255,255,255,0.15)',
            background: 'transparent', color: '#94A3B8', fontSize: '14px', fontWeight: '700', cursor: 'pointer',
            transition: 'all 0.12s',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; e.currentTarget.style.color = '#e2e8f0' }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#94A3B8' }}
        >
          End Focus Session
        </button>
      </div>
    </div>
  )
}

export default FocusGuardBlockModal
