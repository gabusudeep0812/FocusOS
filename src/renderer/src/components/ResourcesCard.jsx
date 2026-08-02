import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppContext } from '../context/AppContext'
import AddResourceModal from './AddResourceModal'

const TYPE_LABELS = { pdf: 'PDF', pptx: 'PPT', docx: 'DOC', image: 'IMG', folder: 'DIR', application: 'APP' }
const TYPE_COLORS = {
  pdf:         { bg: 'rgba(239,68,68,0.1)',    color: '#fca5a5',  border: 'rgba(239,68,68,0.2)' },
  pptx:        { bg: 'rgba(249,115,22,0.1)',   color: '#fdba74',  border: 'rgba(249,115,22,0.2)' },
  docx:        { bg: 'rgba(59,130,246,0.1)',   color: '#93c5fd',  border: 'rgba(59,130,246,0.2)' },
  image:       { bg: 'rgba(168,85,247,0.1)',   color: '#c4b5fd',  border: 'rgba(168,85,247,0.2)' },
  folder:      { bg: 'rgba(234,179,8,0.1)',    color: '#fde047',  border: 'rgba(234,179,8,0.2)' },
  application: { bg: 'rgba(34,197,94,0.1)',    color: '#86efac',  border: 'rgba(34,197,94,0.2)' },
}

function TypeBadge({ type }) {
  const c = TYPE_COLORS[type] || TYPE_COLORS.pdf
  return (
    <span style={{
      fontSize: '10px', fontWeight: '700', letterSpacing: '0.04em',
      padding: '2px 7px', borderRadius: 4,
      background: c.bg, color: c.color, border: `1px solid ${c.border}`,
      flexShrink: 0,
    }}>
      {TYPE_LABELS[type] || 'FILE'}
    </span>
  )
}

function ActionBtn({ label, color, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: '5px 11px', borderRadius: 7,
        background: `${color}15`, color,
        cursor: 'pointer', fontSize: '12px', fontWeight: '600',
        border: `1px solid ${color}28`,
        transition: 'all 0.12s',
      }}
      onMouseEnter={e => e.currentTarget.style.background = `${color}28`}
      onMouseLeave={e => e.currentTarget.style.background = `${color}15`}
    >
      {label}
    </button>
  )
}

function ResourcesCard() {
  const { resources, setResources, setActiveDoc } = useAppContext()
  const [openModal, setOpenModal] = useState(false)
  const [search, setSearch]       = useState('')
  const navigate = useNavigate()

  const pickResource = async (type) => {
    try {
      const selected = await window.api.pickResource(type)
      if (!selected) return
      const name = selected.split(/[/\\]/).pop()
      const icons = { application: '🚀', pdf: '📄', docx: '📝', pptx: '📊', image: '🖼️', folder: '📁' }
      setResources(prev => [...prev, { type, icon: icons[type] || '📄', name, path: selected }])
    } catch (err) { console.error(err) }
  }

  const removeResource = (index) => setResources(prev => prev.filter((_, i) => i !== index))

  const VIEWABLE_TYPES = new Set(['pdf', 'pptx', 'docx', 'image'])

  const openResource = async (resource) => {
    // Anything FocusOS has its own viewer for must render inside the app —
    // never hand off to an OS default handler (e.g. Word, Photos, a PDF app).
    if (VIEWABLE_TYPES.has(resource.type)) {
      setActiveDoc(resource)
      navigate('/workspace')
      return
    }
    try { await window.api.openFile(resource.path) } catch (err) { console.error(err) }
  }
  const launchApp      = async (resource) => { try { await window.api.launchApp(resource.path) } catch (err) { console.error(err) } }

  const filtered = resources.filter(r => r.name.toLowerCase().includes(search.toLowerCase()))

  return (
    <>
      <div style={{
        background: '#111827',
        border: '1px solid rgba(255,255,255,0.07)',
        borderRadius: 16,
        overflow: 'hidden',
        maxWidth: 820,
        boxShadow: '0 4px 24px rgba(0,0,0,0.25)',
      }}>
        {/* Header */}
        <div style={{
          padding: '18px 20px 14px',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16,
        }}>
          <div>
            <h2 style={{ color: '#F8FAFC', margin: 0, fontSize: '15px', fontWeight: '700', letterSpacing: '-0.01em' }}>📚 Study Resources</h2>
            <p style={{ color: '#475569', margin: '3px 0 0', fontSize: '12px' }}>
              {resources.length} {resources.length === 1 ? 'resource' : 'resources'} · PDF, PPTX, DOCX, images &amp; folders
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
            <button
              onClick={() => setOpenModal(true)}
              style={{
                padding: '8px 16px', borderRadius: 9, border: 'none',
                background: '#3B82F6', color: 'white', cursor: 'pointer',
                fontSize: '13px', fontWeight: '600',
                boxShadow: '0 2px 10px rgba(59,130,246,0.3)',
                transition: 'all 0.12s',
              }}
              onMouseEnter={e => e.currentTarget.style.background = '#2563eb'}
              onMouseLeave={e => e.currentTarget.style.background = '#3B82F6'}
            >+ Add</button>
            <button
              onClick={() => navigate('/workspace')}
              disabled={resources.length === 0}
              style={{
                padding: '8px 16px', borderRadius: 9, border: 'none',
                background: resources.length === 0 ? '#1e293b' : 'linear-gradient(135deg, #22C55E, #16a34a)',
                color: resources.length === 0 ? '#334155' : 'white',
                cursor: resources.length === 0 ? 'not-allowed' : 'pointer',
                fontSize: '13px', fontWeight: '600',
                boxShadow: resources.length > 0 ? '0 2px 10px rgba(34,197,94,0.25)' : 'none',
                transition: 'all 0.12s',
              }}
            >🚀 Focus Mode</button>
          </div>
        </div>

        {/* Search */}
        {resources.length > 0 && (
          <div style={{ padding: '10px 20px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: '#334155', fontSize: 13 }}>🔍</span>
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search resources…"
                style={{
                  width: '100%', padding: '8px 12px 8px 32px',
                  background: '#1A2332', border: '1px solid rgba(255,255,255,0.07)',
                  borderRadius: 9, color: '#e2e8f0', fontSize: '13px', outline: 'none',
                  boxSizing: 'border-box', transition: 'border-color 0.15s',
                }}
                onFocus={e => e.currentTarget.style.borderColor = 'rgba(59,130,246,0.35)'}
                onBlur={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)'}
              />
            </div>
          </div>
        )}

        {/* List */}
        <div style={{ padding: '8px 12px', minHeight: 80 }}>
          {resources.length === 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 24px', gap: 10, textAlign: 'center' }}>
              <span style={{ fontSize: 36 }}>📂</span>
              <p style={{ margin: 0, fontSize: '14px', color: '#475569' }}>No resources yet</p>
              <p style={{ margin: 0, fontSize: '12px', color: '#334155' }}>Click "Add" to add PDFs, documents, or images</p>
            </div>
          ) : filtered.length === 0 ? (
            <div style={{ padding: '24px', color: '#475569', fontSize: '13px', textAlign: 'center' }}>
              No resources match "{search}"
            </div>
          ) : (
            filtered.map((resource, index) => {
              const realIndex = resources.indexOf(resource)
              return (
                <div
                  key={index}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 12,
                    padding: '10px 14px', borderRadius: 11, marginBottom: 4,
                    background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)',
                    transition: 'all 0.12s',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = '#1A2332'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)' }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.02)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.05)' }}
                >
                  <div style={{
                    width: 36, height: 36, borderRadius: 9, flexShrink: 0,
                    background: 'rgba(255,255,255,0.05)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18,
                  }}>{resource.icon}</div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                      <span style={{ color: '#e2e8f0', fontSize: '13.5px', fontWeight: '600', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {resource.name}
                      </span>
                      <TypeBadge type={resource.type} />
                    </div>
                    <div style={{ color: '#334155', fontSize: '11px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {resource.path}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                    {resource.type === 'application'
                      ? <ActionBtn label="▶ Launch" color="#22C55E" onClick={() => launchApp(resource)} />
                      : resource.type !== 'folder'
                      ? <ActionBtn label="Open" color="#3B82F6" onClick={() => openResource(resource)} />
                      : null}
                    <ActionBtn label="✕" color="#ef4444" onClick={() => removeResource(realIndex)} />
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>

      <AddResourceModal open={openModal} onClose={() => setOpenModal(false)} onPick={pickResource} />
    </>
  )
}

export default ResourcesCard
