import { useEffect, useState } from 'react'

function FocusGuardianVerifyModal({ open, onClose, onVerified }) {
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(false)

  useEffect(() => {
    if (open) {
      setPin('')
      setError('')
      setChecking(false)
    }
  }, [open])

  if (!open) return null

  const handleDigits = (e) => {
    setPin(e.target.value.replace(/\D/g, '').slice(0, 6))
    setError('')
  }

  const submit = async () => {
    if (pin.length !== 6) {
      setError('Enter your 6-digit PIN')
      return
    }
    setChecking(true)
    const result = await window.api.verifyFocusGuardianPin(pin)
    setChecking(false)

    if (result?.success) {
      onVerified()
    } else {
      setError('Incorrect PIN.')
      setPin('')
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') submit()
  }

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
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 380,
          background: '#111827',
          borderRadius: 18,
          border: '1px solid rgba(255,255,255,0.09)',
          boxShadow: '0 32px 80px rgba(0,0,0,0.7)',
          overflow: 'hidden',
        }}
      >
        <div style={{
          padding: '18px 20px 14px',
          borderBottom: '1px solid rgba(255,255,255,0.07)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div>
            <h2 style={{ color: '#F8FAFC', margin: 0, fontSize: '16px', fontWeight: '700', letterSpacing: '-0.01em' }}>
              🛡️ Focus Guardian PIN
            </h2>
            <p style={{ color: '#475569', margin: '3px 0 0', fontSize: '12px' }}>
              Enter your PIN to confirm this change
            </p>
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

        <div style={{ padding: '20px' }}>
          <input
            type="password"
            inputMode="numeric"
            autoFocus
            value={pin}
            onChange={handleDigits}
            onKeyDown={handleKeyDown}
            placeholder="••••••"
            style={{
              width: '100%',
              padding: '12px 14px',
              borderRadius: 10,
              background: '#0B1220',
              border: '1px solid rgba(255,255,255,0.09)',
              color: '#F8FAFC',
              fontSize: '20px',
              letterSpacing: '0.5em',
              textAlign: 'center',
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />

          {error && (
            <p style={{ color: '#f87171', fontSize: '12px', marginTop: 10, marginBottom: 0 }}>{error}</p>
          )}

          <button
            onClick={submit}
            disabled={checking}
            style={{
              width: '100%',
              padding: '11px 14px',
              borderRadius: 10,
              background: '#3B82F6',
              border: 'none',
              color: '#F8FAFC',
              fontSize: '13.5px',
              fontWeight: '600',
              cursor: 'pointer',
              marginTop: 16,
              opacity: checking ? 0.7 : 1,
            }}
          >
            {checking ? 'Checking…' : 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default FocusGuardianVerifyModal
