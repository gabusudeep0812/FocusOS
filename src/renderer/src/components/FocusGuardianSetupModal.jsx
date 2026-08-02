import { useState } from 'react'

function FocusGuardianSetupModal({ open, onClose, onSaved }) {
  const [step, setStep] = useState('create') // 'create' | 'confirm'
  const [pin, setPin] = useState('')
  const [confirmPin, setConfirmPin] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  if (!open) return null

  const reset = () => {
    setStep('create')
    setPin('')
    setConfirmPin('')
    setError('')
    setSaving(false)
  }

  const close = () => {
    reset()
    onClose()
  }

  const handleDigits = (setter) => (e) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 6)
    setter(digits)
    setError('')
  }

  const handleContinue = () => {
    if (pin.length !== 6) {
      setError('PIN must be exactly 6 digits')
      return
    }
    setStep('confirm')
  }

  const handleSave = async () => {
    if (confirmPin.length !== 6) {
      setError('PIN must be exactly 6 digits')
      return
    }
    if (confirmPin !== pin) {
      setError('PINs do not match. Try again.')
      setConfirmPin('')
      return
    }

    setSaving(true)
    const result = await window.api.setFocusGuardianPin(pin)
    setSaving(false)

    if (!result?.success) {
      setError(result?.error || 'Failed to save PIN')
      return
    }

    onSaved?.()
    close()
  }

  const inputStyle = {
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
  }

  const primaryButtonStyle = {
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
    opacity: saving ? 0.7 : 1,
  }

  return (
    <div
      onClick={close}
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
              {step === 'create' ? 'Set Up Focus Guardian PIN' : 'Confirm Your PIN'}
            </h2>
            <p style={{ color: '#475569', margin: '3px 0 0', fontSize: '12px' }}>
              {step === 'create' ? 'Choose a 6-digit PIN to protect Focus Mode' : 'Re-enter your PIN to confirm'}
            </p>
          </div>
          <button
            onClick={close}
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
          {step === 'create' ? (
            <input
              type="password"
              inputMode="numeric"
              autoFocus
              value={pin}
              onChange={handleDigits(setPin)}
              placeholder="••••••"
              style={inputStyle}
            />
          ) : (
            <input
              type="password"
              inputMode="numeric"
              autoFocus
              value={confirmPin}
              onChange={handleDigits(setConfirmPin)}
              placeholder="••••••"
              style={inputStyle}
            />
          )}

          {error && (
            <p style={{ color: '#f87171', fontSize: '12px', marginTop: 10, marginBottom: 0 }}>{error}</p>
          )}

          <button
            onClick={step === 'create' ? handleContinue : handleSave}
            disabled={saving}
            style={primaryButtonStyle}
          >
            {step === 'create' ? 'Continue' : saving ? 'Saving…' : 'Save PIN'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default FocusGuardianSetupModal
