import { useEffect, useState } from 'react'
import Sidebar from '../components/Sidebar'
import Header from '../components/Header'
import FocusGuardianSetupModal from '../components/FocusGuardianSetupModal'

const SETTINGS = [
  {
    section: 'AI Configuration',
    items: [
      { label: 'AI Model',              value: 'Gemini Flash (Latest)', icon: '🧠', color: '#22C55E'  },
      { label: 'Auto-analyze on open',  value: 'Enabled',               icon: '⚡', color: '#22C55E'  },
      { label: 'Language',              value: 'English',               icon: '🌐', color: '#94A3B8'  },
    ],
  },
  {
    section: 'Appearance',
    items: [
      { label: 'Theme',     value: 'Dark (Default)', icon: '🌙', color: '#7C3AED'  },
      { label: 'Font Size', value: '15px',           icon: '📝', color: '#94A3B8'  },
    ],
  },
  {
    section: 'Study Timer',
    items: [
      { label: 'Focus Duration', value: '25 minutes', icon: '⏱', color: '#3B82F6'  },
      { label: 'Short Break',    value: '5 minutes',  icon: '☕', color: '#22C55E'  },
      { label: 'Long Break',     value: '15 minutes', icon: '🛋', color: '#7C3AED'  },
    ],
  },
]

function SettingsPage() {
  const [pinConfigured, setPinConfigured] = useState(false)
  const [showPinModal, setShowPinModal] = useState(false)

  useEffect(() => {
    window.api.hasFocusGuardianPin().then(setPinConfigured)
  }, [])

  return (
    <div style={{ display: 'flex', height: '100vh', background: '#0B1220', overflow: 'hidden' }}>
      <Sidebar />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <Header title="Settings" subtitle="Configure your FocusOS workspace" />
        <div style={{ flex: 1, overflowY: 'auto', padding: '28px 32px' }}>
          <h1 style={{ color: '#F8FAFC', fontSize: '24px', fontWeight: '800', margin: '0 0 24px', letterSpacing: '-0.02em' }}>Settings</h1>

          <div style={{ marginBottom: 20, maxWidth: 580 }}>
            <p style={{ color: '#334155', fontSize: '10.5px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 8px' }}>Focus Guardian</p>
            <div style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 14, overflow: 'hidden' }}>
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '13px 18px',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ fontSize: '16px' }}>🛡️</span>
                  <span style={{ color: '#e2e8f0', fontSize: '13.5px' }}>App Lock PIN</span>
                </div>
                {pinConfigured ? (
                  <span style={{ color: '#22C55E', fontSize: '13px', fontWeight: '500' }}>Enabled</span>
                ) : (
                  <button
                    onClick={() => setShowPinModal(true)}
                    style={{
                      background: '#3B82F6', border: 'none', borderRadius: 8,
                      padding: '6px 14px', color: '#F8FAFC', fontSize: '12.5px', fontWeight: '600',
                      cursor: 'pointer',
                    }}
                  >
                    Set Up PIN
                  </button>
                )}
              </div>
            </div>
          </div>

          {SETTINGS.map((group) => (
            <div key={group.section} style={{ marginBottom: 20, maxWidth: 580 }}>
              <p style={{ color: '#334155', fontSize: '10.5px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 8px' }}>{group.section}</p>
              <div style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 14, overflow: 'hidden' }}>
                {group.items.map((item, i) => (
                  <div key={i} style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '13px 18px',
                    borderBottom: i < group.items.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none',
                    transition: 'background 0.12s',
                  }}
                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span style={{ fontSize: '16px' }}>{item.icon}</span>
                      <span style={{ color: '#e2e8f0', fontSize: '13.5px' }}>{item.label}</span>
                    </div>
                    <span style={{ color: item.color, fontSize: '13px', fontWeight: '500' }}>{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}

          <p style={{ color: '#1e293b', fontSize: '11.5px', marginTop: 32, letterSpacing: '-0.005em' }}>
            FocusOS Pro v1.0 · Built with Gemini AI · Electron + React
          </p>
        </div>
      </div>

      <FocusGuardianSetupModal
        open={showPinModal}
        onClose={() => setShowPinModal(false)}
        onSaved={() => setPinConfigured(true)}
      />
    </div>
  )
}

export default SettingsPage
