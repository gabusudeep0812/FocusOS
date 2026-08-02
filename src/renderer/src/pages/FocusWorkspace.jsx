import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppContext } from '../context/AppContext'

import PDFViewer    from '../components/PDFViewer'
import PPTXViewer   from '../components/PPTXViewer'
import DOCXViewer   from '../components/DOCXViewer'
import ImageViewer  from '../components/ImageViewer'
import AIInsightsPanel, { LoadingStages } from '../components/AIInsightsPanel'
import FloatingAI   from '../components/FloatingAI'
import FocusModeCard from '../components/FocusModeCard'
import FocusGuardBlockModal from '../components/FocusGuardBlockModal'
import FocusGuardianVerifyModal from '../components/FocusGuardianVerifyModal'

// ── Helpers ───────────────────────────────────────────────────────────────────
function resolveType(resource) {
  if (resource.type && resource.type !== 'unknown') return resource.type
  const ext = resource.path?.split('.').pop()?.toLowerCase() || ''
  return { pdf: 'pdf', pptx: 'pptx', ppt: 'pptx', docx: 'docx', doc: 'docx', png: 'image', jpg: 'image', jpeg: 'image', webp: 'image' }[ext] || 'unknown'
}

const TYPE_LABELS = { pdf: 'PDF', pptx: 'PPT', docx: 'DOC', image: 'IMG', folder: 'DIR', application: 'APP' }
const TYPE_COLORS = {
  pdf:         { bg: 'rgba(239,68,68,0.1)',    color: '#fca5a5',  border: 'rgba(239,68,68,0.2)' },
  pptx:        { bg: 'rgba(249,115,22,0.1)',   color: '#fdba74',  border: 'rgba(249,115,22,0.2)' },
  docx:        { bg: 'rgba(59,130,246,0.1)',   color: '#93c5fd',  border: 'rgba(59,130,246,0.2)' },
  image:       { bg: 'rgba(168,85,247,0.1)',   color: '#c4b5fd',  border: 'rgba(168,85,247,0.2)' },
  folder:      { bg: 'rgba(234,179,8,0.1)',    color: '#fde047',  border: 'rgba(234,179,8,0.2)' },
  application: { bg: 'rgba(34,197,94,0.1)',    color: '#86efac',  border: 'rgba(34,197,94,0.2)' },
}

// ── Loading overlay ───────────────────────────────────────────────────────────
function CenterLoadingOverlay({ docName, loadStage }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 28 }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{
          width: 60, height: 60, borderRadius: 18, margin: '0 auto 14px',
          background: 'linear-gradient(135deg, rgba(59,130,246,0.2), rgba(124,58,237,0.2))',
          border: '1px solid rgba(59,130,246,0.2)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26,
        }}>🤖</div>
        <p style={{ color: '#F8FAFC', fontSize: '15px', fontWeight: '600', margin: '0 0 5px', letterSpacing: '-0.01em' }}>{docName}</p>
        <p style={{ color: '#475569', fontSize: '12.5px', margin: 0 }}>AI is preparing your study material…</p>
      </div>
      <div style={{ background: '#1A2332', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 14, padding: '18px 24px', minWidth: 280, boxShadow: '0 4px 20px rgba(0,0,0,0.3)' }}>
        <LoadingStages stage={loadStage ?? 0} />
      </div>
    </div>
  )
}

// ── Document viewer router ─────────────────────────────────────────────────────
function ViewerRouter({ doc, docStatus, loadStage, slides, docHtml, onSlideChange }) {
  if (!doc) return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 14 }}>
      <span style={{ fontSize: 52, filter: 'grayscale(1) opacity(0.3)' }}>📚</span>
      <div style={{ textAlign: 'center' }}>
        <p style={{ color: '#475569', fontSize: '15px', fontWeight: '600', margin: '0 0 5px' }}>No document selected</p>
        <p style={{ color: '#334155', fontSize: '13px', margin: 0 }}>Select a file from the sidebar to begin studying</p>
      </div>
    </div>
  )

  const type    = resolveType(doc)
  const loading = docStatus === 'analyzing'

  if (type === 'pdf') return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', position: 'relative' }}>
      {loading && (
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0,
          background: 'rgba(11,18,32,0.9)', backdropFilter: 'blur(2px)',
          zIndex: 10, display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: '10px 16px', borderBottom: '1px solid rgba(255,255,255,0.06)',
        }}>
          <span className="skeleton-pulse" style={{ width: 7, height: 7, borderRadius: '50%', background: '#F59E0B', marginRight: 9, display: 'inline-block' }} />
          <span style={{ color: '#94A3B8', fontSize: '12px' }}>AI is preparing study notes…</span>
        </div>
      )}
      <PDFViewer file={doc.path} />
    </div>
  )

  if (loading) return <CenterLoadingOverlay docName={doc.name} loadStage={loadStage} />
  if (type === 'pptx')  return <PPTXViewer  slides={slides} onSlideChange={onSlideChange} />
  if (type === 'docx')  return <DOCXViewer  html={docHtml} />
  if (type === 'image') return <ImageViewer file={doc.path} />

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#475569', fontSize: 14 }}>
      Unsupported file type: .{doc.path?.split('.').pop()}
    </div>
  )
}

// ── Main workspace ─────────────────────────────────────────────────────────────
function FocusWorkspace() {
  const navigate = useNavigate()
  const { resources, activeDoc, setActiveDoc } = useAppContext()

  const [docStatus, setDocStatus]       = useState('idle')
  const [loadStage, setLoadStage]       = useState(0)
  const [analysis, setAnalysis]         = useState(null)
  const [slides, setSlides]             = useState(null)
  const [docHtml, setDocHtml]           = useState(null)
  const [currentSlide, setCurrentSlide] = useState(1)
  const [sidebarOpen, setSidebarOpen]   = useState(true)
  const [folderFiles, setFolderFiles]   = useState(null)
  const [search, setSearch]             = useState('')
  const [violationApp, setViolationApp] = useState(null)
  const [endSessionOpen, setEndSessionOpen] = useState(false)
  const [showInsights, setShowInsights] = useState(false)
  const stageTimers = useRef([])

  useEffect(() => {
    window.api.startFocusGuardService()
    window.api.startWebsiteGuardService()
    const unsubscribe = window.api.onFocusGuardViolation((data) => {
      console.log('[FocusGuard] Blocked application detected:', data.name)
      setViolationApp(data.name)
    })
    return () => {
      window.api.stopFocusGuardService()
      window.api.stopWebsiteGuardService()
      unsubscribe?.()
    }
  }, [])

  const handleReturnToStudy = async () => {
    setViolationApp(null)
    await window.api.dismissFocusGuardAlert()
  }

  const handleEndFocusSessionEnded = async () => {
    setEndSessionOpen(false)
    setViolationApp(null)
    await window.api.dismissFocusGuardAlert()
    navigate('/')
  }

  const openDocument = async (resource, force = false) => {
    if (!force && activeDoc?.path === resource.path) return
    const type = resolveType(resource)
    if (type === 'unknown') return
    stageTimers.current.forEach(clearTimeout)
    setDocStatus('analyzing'); setLoadStage(0); setAnalysis(null); setSlides(null); setDocHtml(null); setCurrentSlide(1)
    setActiveDoc(resource)
    stageTimers.current = [
      setTimeout(() => setLoadStage(1), 700),
      setTimeout(() => setLoadStage(2), 1600),
      setTimeout(() => setLoadStage(3), 3200),
    ]
    try {
      const result = await window.api.processDocument(resource.path)
      stageTimers.current.forEach(clearTimeout)
      if (result.success) {
        setLoadStage(4); setAnalysis(result.analysis || null)
        setSlides(result.slides || null); setDocHtml(result.html || null)
        setDocStatus('ready')
      } else {
        console.error('[FocusOS] Document processing failed for', resource.path, '—', result.error)
        setDocStatus('error')
      }
    } catch (err) {
      stageTimers.current.forEach(clearTimeout)
      console.error('[FocusOS] Document processing threw for', resource.path, '—', err)
      setDocStatus('error')
    }
  }

  // If a document was selected before navigating here (e.g. "Open" on a
  // resource card), process it immediately instead of showing a blank
  // workspace until the user clicks it again in the sidebar.
  useEffect(() => {
    if (activeDoc && docStatus === 'idle') openDocument(activeDoc, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const openFolder = async (resource) => {
    try {
      const result = await window.api.scanFolder(resource.path)
      if (result.success) setFolderFiles({ folder: resource.name, files: result.files })
    } catch (err) { console.error(err) }
  }

  const launchApp = async (resource) => { try { await window.api.launchApp(resource.path) } catch (err) { console.error(err) } }

  const handleClick = (r) => {
    if (r.type === 'application') return launchApp(r)
    if (r.type === 'folder')      return openFolder(r)
    openDocument(r)
  }

  const allItems = [...resources, ...(folderFiles ? folderFiles.files.map(f => ({ ...f, _fromFolder: folderFiles.folder })) : [])]
  const filtered = allItems.filter(r => r.name.toLowerCase().includes(search.toLowerCase()))

  return (
    <div style={{ display: 'flex', height: '100vh', background: '#0B1220', color: 'white', overflow: 'hidden' }}>

      {/* LEFT SIDEBAR */}
      {sidebarOpen && (
        <div style={{
          width: 224, minWidth: 224,
          background: '#0B1220',
          borderRight: '1px solid rgba(255,255,255,0.06)',
          display: 'flex', flexDirection: 'column', overflow: 'hidden',
        }}>
          {/* Header */}
          <div style={{ padding: '12px 14px', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 26, height: 26, borderRadius: 8, background: 'linear-gradient(135deg, #3B82F6, #7C3AED)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, boxShadow: '0 2px 8px rgba(59,130,246,0.25)' }}>🎯</div>
              <span style={{ color: '#F8FAFC', fontWeight: '800', fontSize: '13.5px', letterSpacing: '-0.01em' }}>FocusOS</span>
            </div>
            <button
              onClick={() => navigate('/')}
              style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.07)', color: '#64748b', cursor: 'pointer', fontSize: '11px', padding: '4px 9px', borderRadius: 7, fontWeight: '600', transition: 'all 0.12s' }}
              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; e.currentTarget.style.color = '#94A3B8' }}
              onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; e.currentTarget.style.color = '#64748b' }}
            >← Home</button>
          </div>

          {/* Compact timer */}
          <div style={{ padding: '10px 12px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
            <FocusModeCard compact />
          </div>

          {/* Search */}
          <div style={{ padding: '8px 10px', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: '#334155', fontSize: 12 }}>🔍</span>
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search…"
                style={{
                  width: '100%', padding: '6px 8px 6px 28px', boxSizing: 'border-box',
                  background: '#1A2332', border: '1px solid rgba(255,255,255,0.07)',
                  borderRadius: 8, color: '#e2e8f0', fontSize: '12px', outline: 'none',
                  transition: 'border-color 0.15s',
                }}
                onFocus={e => e.currentTarget.style.borderColor = 'rgba(59,130,246,0.35)'}
                onBlur={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)'}
              />
            </div>
          </div>

          {/* Resource list */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '6px' }}>
            <p style={{ color: '#334155', fontSize: '9.5px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 6px 6px' }}>
              Resources ({allItems.length})
            </p>

            {filtered.length === 0 && (
              <p style={{ color: '#1e293b', fontSize: '12px', padding: '8px 8px' }}>
                {allItems.length === 0 ? 'No resources. Go home to add.' : `No match for "${search}"`}
              </p>
            )}

            {filtered.map((r, i) => {
              const isActive = activeDoc?.path === r.path
              const tc = TYPE_COLORS[r.type] || TYPE_COLORS.pdf
              return (
                <button
                  key={i}
                  onClick={() => handleClick(r)}
                  title={r.path}
                  style={{
                    width: '100%', textAlign: 'left', cursor: 'pointer', marginBottom: 2,
                    padding: '8px 8px', borderRadius: 9, border: 'none',
                    background: isActive ? 'rgba(59,130,246,0.1)' : 'transparent',
                    borderLeft: isActive ? '2px solid #3B82F6' : '2px solid transparent',
                    paddingLeft: 6, display: 'flex', alignItems: 'center', gap: 8,
                    transition: 'all 0.1s',
                  }}
                  onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = 'rgba(255,255,255,0.04)' }}
                  onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'transparent' }}
                >
                  <span style={{ fontSize: 14, flexShrink: 0 }}>{r.icon}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '12px', color: isActive ? '#F8FAFC' : '#94A3B8', fontWeight: isActive ? '600' : '400' }}>
                      {r.name}
                    </div>
                    {r._fromFolder && <div style={{ fontSize: '10px', color: '#334155', marginTop: 1 }}>📁 {r._fromFolder}</div>}
                  </div>
                  <span style={{ fontSize: '9px', fontWeight: '700', color: tc.color, background: tc.bg, border: `1px solid ${tc.border}`, padding: '1px 5px', borderRadius: 4, flexShrink: 0 }}>
                    {TYPE_LABELS[r.type] || 'FILE'}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* CENTER + RIGHT */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
        {/* Top bar */}
        <div style={{
          height: 44, background: '#111827',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
          display: 'flex', alignItems: 'center', padding: '0 12px', gap: 10, flexShrink: 0,
        }}>
          <button
            onClick={() => setSidebarOpen(s => !s)}
            style={{ background: 'transparent', border: 'none', color: '#475569', cursor: 'pointer', fontSize: 15, padding: '5px', borderRadius: 7, display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.12s' }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; e.currentTarget.style.color = '#94A3B8' }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#475569' }}
            title="Toggle sidebar"
          >☰</button>

          {/* Breadcrumb */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, overflow: 'hidden' }}>
            <span style={{ color: '#334155', fontSize: '12px' }}>Workspace</span>
            {activeDoc && (
              <>
                <span style={{ color: '#1e293b', fontSize: '12px' }}>›</span>
                <span style={{ color: '#64748b', fontSize: '12px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{activeDoc.name}</span>
              </>
            )}
          </div>

          {/* Status pill */}
          {docStatus === 'analyzing' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: 100, padding: '4px 10px', flexShrink: 0 }}>
              <span className="skeleton-pulse" style={{ width: 6, height: 6, borderRadius: '50%', background: '#F59E0B', display: 'inline-block' }} />
              <span style={{ color: '#F59E0B', fontSize: '11px', fontWeight: '600' }}>AI Preparing…</span>
            </div>
          )}
          {docStatus === 'ready' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.2)', borderRadius: 100, padding: '4px 10px', flexShrink: 0 }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#22C55E', display: 'inline-block', boxShadow: '0 0 5px #22C55E' }} />
              <span style={{ color: '#22C55E', fontSize: '11px', fontWeight: '600' }}>AI Ready</span>
            </div>
          )}
          {docStatus === 'error' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(248,113,113,0.08)', border: '1px solid rgba(248,113,113,0.2)', borderRadius: 100, padding: '4px 10px', flexShrink: 0 }}>
              <span style={{ color: '#f87171', fontSize: '11px', fontWeight: '600' }}>⚠ Error loading document</span>
            </div>
          )}

          {/* AI Insights toggle */}
          <button
            onClick={() => setShowInsights((v) => !v)}
            title="Toggle AI Insights panel"
            style={{
              display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0,
              padding: '5px 12px', borderRadius: 100, cursor: 'pointer',
              border: showInsights ? '1px solid rgba(59,130,246,0.35)' : '1px solid rgba(255,255,255,0.08)',
              background: showInsights ? 'rgba(59,130,246,0.15)' : 'rgba(255,255,255,0.04)',
              color: showInsights ? '#93c5fd' : '#94A3B8',
              fontSize: '11px', fontWeight: '600', transition: 'all 0.12s',
            }}
          >
            🤖 AI Insights
          </button>
        </div>

        {/* Viewer + AI panel */}
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
          <div style={{ flex: 1, overflow: 'hidden', minWidth: 0, background: '#0d1424' }}>
            <ViewerRouter
              doc={activeDoc}
              docStatus={docStatus}
              loadStage={loadStage}
              slides={slides}
              docHtml={docHtml}
              onSlideChange={setCurrentSlide}
            />
          </div>

          {showInsights && (
            <AIInsightsPanel
              analysis={analysis}
              status={docStatus}
              loadStage={loadStage}
              docTitle={analysis?.title || activeDoc?.name}
              docSubject={analysis?.subject}
            />
          )}
        </div>
      </div>

      <FloatingAI docReady={docStatus === 'ready'} analysis={analysis} currentSlide={currentSlide} />

      {violationApp && (
        <FocusGuardBlockModal
          appName={violationApp}
          onReturnToStudy={handleReturnToStudy}
          onEndSession={() => setEndSessionOpen(true)}
        />
      )}

      <FocusGuardianVerifyModal
        open={endSessionOpen}
        onClose={() => setEndSessionOpen(false)}
        onVerified={handleEndFocusSessionEnded}
      />
    </div>
  )
}

export default FocusWorkspace
