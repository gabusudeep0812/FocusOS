import { useEffect, useState } from 'react'
import Sidebar from '../components/Sidebar'
import Header from '../components/Header'
import FocusGuardianSetupModal from '../components/FocusGuardianSetupModal'
import FocusGuardianVerifyModal from '../components/FocusGuardianVerifyModal'

// Shared visual shell for both block lists: header + an "add" control + the
// list itself, all inside one bordered container (same look as before).
function BlockListShell({ title, icon, count, addControl, children }) {
  return (
    <div style={{
      background: '#111827',
      border: '1px solid rgba(255,255,255,0.07)',
      borderRadius: 16,
      overflow: 'hidden',
      maxWidth: 580,
      marginBottom: 24,
    }}>
      <div style={{
        padding: '16px 18px 12px',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
      }}>
        <h2 style={{ color: '#F8FAFC', margin: 0, fontSize: '14.5px', fontWeight: '700', letterSpacing: '-0.01em' }}>
          {icon} {title}
        </h2>
        <p style={{ color: '#475569', margin: '3px 0 0', fontSize: '12px' }}>
          {count} {count === 1 ? 'item' : 'items'}
        </p>
      </div>

      <div style={{ padding: '14px 18px 6px', display: 'flex', gap: 8 }}>
        {addControl}
      </div>

      <div style={{ padding: '8px 12px 14px', minHeight: 40 }}>
        {count === 0 ? (
          <div style={{ padding: '18px 8px', color: '#334155', fontSize: '12.5px', textAlign: 'center' }}>
            Nothing blocked yet
          </div>
        ) : children}
      </div>
    </div>
  )
}

function ListRow({ label, sublabel, icon, onRemove }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      gap: 12, padding: '9px 12px', borderRadius: 9, marginBottom: 4,
      background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
        {icon && <span style={{ fontSize: 15, flexShrink: 0 }}>{icon}</span>}
        <div style={{ minWidth: 0 }}>
          <div style={{ color: '#e2e8f0', fontSize: '13px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {label}
          </div>
          {sublabel && (
            <div style={{ color: '#334155', fontSize: '11px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {sublabel}
            </div>
          )}
        </div>
      </div>
      <button
        onClick={onRemove}
        style={{
          padding: '4px 10px', borderRadius: 7, flexShrink: 0,
          background: 'rgba(239,68,68,0.1)', color: '#ef4444',
          border: '1px solid rgba(239,68,68,0.2)', cursor: 'pointer',
          fontSize: '12px', fontWeight: '600',
        }}
      >
        ✕
      </button>
    </div>
  )
}

const addButtonStyle = {
  padding: '9px 16px', borderRadius: 9, border: 'none',
  background: '#3B82F6', color: 'white', cursor: 'pointer',
  fontSize: '13px', fontWeight: '600', flexShrink: 0,
}

const inputStyle = {
  flex: 1, padding: '9px 12px',
  background: '#1A2332', border: '1px solid rgba(255,255,255,0.07)',
  borderRadius: 9, color: '#e2e8f0', fontSize: '13px', outline: 'none',
  boxSizing: 'border-box',
}

function FocusGuardPage() {
  const [blockedApps, setBlockedApps] = useState([])
  const [blockedWebsites, setBlockedWebsites] = useState([])
  const [websiteValue, setWebsiteValue] = useState('')
  const [pinConfigured, setPinConfigured] = useState(false)
  const [setupOpen, setSetupOpen] = useState(false)
  const [verifyOpen, setVerifyOpen] = useState(false)
  const [pendingAction, setPendingAction] = useState(null)

  useEffect(() => {
    window.api.getFocusGuardLists().then((lists) => {
      setBlockedApps(lists.blockedApps)
      setBlockedWebsites(lists.blockedWebsites)
    })
    window.api.hasFocusGuardianPin().then(setPinConfigured)
  }, [])

  const requestGuardedAction = (action) => {
    setPendingAction(() => action)
    if (pinConfigured) {
      setVerifyOpen(true)
    } else {
      setSetupOpen(true)
    }
  }

  const runPendingAction = () => {
    pendingAction?.()
    setPendingAction(null)
  }

  const addApp = async (entry) => {
    const store = await window.api.addBlockedApp(entry)
    setBlockedApps(store.blockedApps)
  }

  const removeApp = async (entryPath) => {
    const store = await window.api.removeBlockedApp(entryPath)
    setBlockedApps(store.blockedApps)
  }

  const addWebsite = async (url) => {
    const store = await window.api.addBlockedWebsite(url)
    setBlockedWebsites(store.blockedWebsites)
  }

  const removeWebsite = async (url) => {
    const store = await window.api.removeBlockedWebsite(url)
    setBlockedWebsites(store.blockedWebsites)
  }

  // Blocked Applications now use the same native Windows file picker as
  // "Add Resource" (window.api.pickResource('application')) instead of a
  // manual text input, and store { name, path, icon } per entry.
  const pickApplication = async () => {
    try {
      const selected = await window.api.pickResource('application')
      if (!selected) return
      const name = selected.split(/[/\\]/).pop()
      requestGuardedAction(() => addApp({ name, path: selected, icon: '🚀' }))
    } catch (err) {
      console.error(err)
    }
  }

  const submitWebsite = () => {
    const trimmed = websiteValue.trim()
    if (!trimmed) return
    requestGuardedAction(() => addWebsite(trimmed))
    setWebsiteValue('')
  }

  return (
    <div style={{ display: 'flex', height: '100vh', background: '#0B1220', overflow: 'hidden' }}>
      <Sidebar />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <Header title="Focus Guard" subtitle="Manage blocked applications and websites" />
        <div style={{ flex: 1, overflowY: 'auto', padding: '28px 32px' }}>
          <h1 style={{ color: '#F8FAFC', fontSize: '24px', fontWeight: '800', margin: '0 0 24px', letterSpacing: '-0.02em' }}>
            Focus Guard
          </h1>

          <BlockListShell
            title="Blocked Applications"
            icon="🚫"
            count={blockedApps.length}
            addControl={
              <button onClick={pickApplication} style={addButtonStyle}>
                + Add Application
              </button>
            }
          >
            {blockedApps.map((entry, i) => {
              const isLegacy = typeof entry === 'string'
              const entryPath = isLegacy ? entry : entry.path
              return (
                <ListRow
                  key={entryPath + i}
                  label={isLegacy ? entry : entry.name}
                  sublabel={isLegacy ? null : entry.path}
                  icon={isLegacy ? '🚫' : entry.icon}
                  onRemove={() => requestGuardedAction(() => removeApp(entryPath))}
                />
              )
            })}
          </BlockListShell>

          <BlockListShell
            title="Blocked Websites"
            icon="🌐"
            count={blockedWebsites.length}
            addControl={
              <>
                <input
                  value={websiteValue}
                  onChange={(e) => setWebsiteValue(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') submitWebsite() }}
                  placeholder="e.g. youtube.com"
                  style={inputStyle}
                  onFocus={(e) => (e.currentTarget.style.borderColor = 'rgba(59,130,246,0.35)')}
                  onBlur={(e) => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)')}
                />
                <button onClick={submitWebsite} style={addButtonStyle}>
                  + Add
                </button>
              </>
            }
          >
            {blockedWebsites.map((url) => (
              <ListRow key={url} label={url} onRemove={() => requestGuardedAction(() => removeWebsite(url))} />
            ))}
          </BlockListShell>
        </div>
      </div>

      <FocusGuardianSetupModal
        open={setupOpen}
        onClose={() => { setSetupOpen(false); setPendingAction(null) }}
        onSaved={() => {
          setPinConfigured(true)
          setSetupOpen(false)
          runPendingAction()
        }}
      />

      <FocusGuardianVerifyModal
        open={verifyOpen}
        onClose={() => { setVerifyOpen(false); setPendingAction(null) }}
        onVerified={() => {
          setVerifyOpen(false)
          runPendingAction()
        }}
      />
    </div>
  )
}

export default FocusGuardPage
