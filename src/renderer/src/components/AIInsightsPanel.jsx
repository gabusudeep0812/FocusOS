import { useState } from 'react'

// ── Skeleton ──────────────────────────────────────────────────────────────────
function Skel({ w = '100%', h = '10px', mb = '6px' }) {
  return <div className="skeleton-pulse" style={{ width: w, height: h, borderRadius: 4, background: 'rgba(255,255,255,0.05)', marginBottom: mb }} />
}

// ── Loading stages ─────────────────────────────────────────────────────────────
const STAGES = [
  { label: 'Loading Document', icon: '📂' },
  { label: 'Reading Content',  icon: '📖' },
  { label: 'AI Analyzing',     icon: '🧠' },
  { label: 'Generating Notes', icon: '✍️' },
  { label: 'AI Ready',         icon: '✅' },
]

function LoadingStages({ stage }) {
  return (
    <div style={{ padding: '4px 0' }}>
      {STAGES.map((s, i) => {
        const done    = i < stage
        const active  = i === stage
        const pending = i > stage
        return (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10, opacity: pending ? 0.3 : 1, transition: 'opacity 0.3s' }}>
            <div style={{
              width: 22, height: 22, borderRadius: '50%', flexShrink: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: done ? 'rgba(34,197,94,0.12)' : active ? 'rgba(59,130,246,0.12)' : 'rgba(255,255,255,0.03)',
              border: done ? '1px solid rgba(34,197,94,0.3)' : active ? '1px solid rgba(59,130,246,0.35)' : '1px solid rgba(255,255,255,0.06)',
              fontSize: 10,
            }}>
              {done
                ? <span style={{ color: '#22C55E', fontWeight: '700', fontSize: 11 }}>✓</span>
                : active
                ? <span className="skeleton-pulse" style={{ color: '#60a5fa', fontSize: 11 }}>⟳</span>
                : <span style={{ color: '#334155', fontSize: 9 }}>○</span>}
            </div>
            <span style={{ fontSize: 12, color: done ? '#22C55E' : active ? '#93c5fd' : '#334155', fontWeight: active ? '600' : '400' }}>
              {s.label}
            </span>
          </div>
        )
      })}
    </div>
  )
}

// ── Section card ──────────────────────────────────────────────────────────────
function SectionCard({ title, icon, badge, accent = '#94A3B8', children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div style={{
      background: '#1A2332', borderRadius: 12,
      border: '1px solid rgba(255,255,255,0.06)',
      overflow: 'hidden',
      boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
    }}>
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          width: '100%', display: 'flex', alignItems: 'center', gap: 8,
          background: 'transparent', border: 'none', cursor: 'pointer',
          padding: '10px 14px', textAlign: 'left',
        }}
        onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.03)'}
        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
      >
        <span style={{ fontSize: 13 }}>{icon}</span>
        <span style={{ color: '#94A3B8', fontSize: '10.5px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.07em', flex: 1 }}>{title}</span>
        {badge != null && (
          <span style={{ background: 'rgba(255,255,255,0.06)', color: '#475569', fontSize: '10px', fontWeight: '600', padding: '1px 7px', borderRadius: 100 }}>
            {badge}
          </span>
        )}
        <span style={{ color: '#334155', fontSize: 10, marginLeft: 2, flexShrink: 0 }}>{open ? '▼' : '▶'}</span>
      </button>
      {open && (
        <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)', padding: '12px 14px' }}>
          {children}
        </div>
      )}
    </div>
  )
}

// ── Status badge ──────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const map = {
    idle:      { color: '#475569', text: 'No document' },
    analyzing: { color: '#F59E0B', text: 'Analyzing…', glow: true },
    ready:     { color: '#22C55E', text: 'AI Ready',   glow: true },
    error:     { color: '#f87171', text: 'Failed' },
  }
  const c = map[status] || map.idle
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
      <span style={{
        width: 6, height: 6, borderRadius: '50%',
        background: c.color, display: 'inline-block',
        boxShadow: c.glow ? `0 0 6px ${c.color}` : 'none',
      }} />
      <span style={{ fontSize: '10.5px', color: c.color, fontWeight: '600' }}>{c.text}</span>
    </div>
  )
}

// ── Main panel ────────────────────────────────────────────────────────────────
function AIInsightsPanel({ analysis, status, loadStage, docTitle, docSubject }) {
  const isLoading = status === 'analyzing'
  const hasData   = !!analysis

  return (
    <div style={{
      width: '276px', minWidth: '276px',
      background: '#0B1220',
      borderLeft: '1px solid rgba(255,255,255,0.06)',
      display: 'flex', flexDirection: 'column', overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{
        padding: '12px 14px',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        background: '#111827', flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <span style={{ color: '#F8FAFC', fontWeight: '700', fontSize: '13px', letterSpacing: '-0.01em' }}>AI Insights</span>
          <StatusBadge status={status || 'idle'} />
        </div>

        {(docTitle || isLoading) && (
          <div style={{ background: 'rgba(59,130,246,0.05)', border: '1px solid rgba(59,130,246,0.1)', borderRadius: 8, padding: '8px 10px' }}>
            {docTitle
              ? <p style={{ color: '#e2e8f0', fontSize: '12px', margin: '0 0 5px', fontWeight: '600', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{docTitle}</p>
              : <Skel w="60%" h="12px" mb="5px" />}
            {docSubject
              ? <span style={{ background: 'rgba(59,130,246,0.12)', color: '#60a5fa', border: '1px solid rgba(59,130,246,0.2)', padding: '2px 8px', borderRadius: 4, fontSize: '10px', fontWeight: '600' }}>{docSubject}</span>
              : isLoading ? <Skel w="40%" h="10px" mb="0" /> : null}
          </div>
        )}
      </div>

      {/* Body */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '10px 10px', display: 'flex', flexDirection: 'column', gap: 8 }}>

        {/* Idle */}
        {status === 'idle' && (
          <div style={{ padding: '40px 16px', textAlign: 'center', color: '#334155' }}>
            <div style={{ fontSize: 34, marginBottom: 12 }}>🤖</div>
            <p style={{ fontSize: '13px', color: '#475569', margin: 0, lineHeight: 1.6 }}>Open a document to get AI-generated study notes</p>
          </div>
        )}

        {/* Loading */}
        {isLoading && (
          <>
            <div style={{ background: '#1A2332', borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)', padding: '12px 14px' }}>
              <p style={{ color: '#334155', fontSize: '10px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.07em', margin: '0 0 12px' }}>Processing</p>
              <LoadingStages stage={loadStage ?? 0} />
            </div>
            {[3, 5, 4].map((n, si) => (
              <div key={si} style={{ background: '#1A2332', borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)', padding: '12px 14px' }}>
                <Skel w="45%" h="10px" mb="10px" />
                {Array.from({ length: n }).map((_, li) => <Skel key={li} w={`${55 + (li * 9) % 35}%`} />)}
              </div>
            ))}
          </>
        )}

        {/* Data */}
        {hasData && (
          <>
            <SectionCard title="Summary" icon="📋" defaultOpen>
              <p style={{ color: '#94A3B8', fontSize: '12.5px', lineHeight: 1.7, margin: 0 }}>
                {analysis.summary || 'No summary available.'}
              </p>
            </SectionCard>

            <SectionCard title="Key Points" icon="⭐" badge={analysis.keyPoints?.length} defaultOpen>
              <ul style={{ margin: 0, paddingLeft: 16 }}>
                {(analysis.keyPoints || []).map((p, i) => (
                  <li key={i} style={{ color: '#e2e8f0', fontSize: '12.5px', lineHeight: 1.55, marginBottom: 6 }}>{p}</li>
                ))}
                {!analysis.keyPoints?.length && <li style={{ color: '#334155', fontSize: '12px' }}>None extracted.</li>}
              </ul>
            </SectionCard>

            <SectionCard title="Main Topics" icon="🗂" badge={analysis.topics?.length} defaultOpen={false}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                {(analysis.topics || []).map((t, i) => (
                  <span key={i} style={{ background: 'rgba(6,182,212,0.08)', border: '1px solid rgba(6,182,212,0.15)', color: '#67e8f9', padding: '3px 9px', borderRadius: 100, fontSize: '11px' }}>{t}</span>
                ))}
                {!analysis.topics?.length && <p style={{ color: '#334155', fontSize: '12px', margin: 0 }}>None found.</p>}
              </div>
            </SectionCard>

            <SectionCard title="Quick Revision" icon="⚡" badge={analysis.revisionNotes?.length} defaultOpen={false}>
              <ul style={{ margin: 0, paddingLeft: 16 }}>
                {(analysis.revisionNotes || []).map((n, i) => (
                  <li key={i} style={{ color: '#a5f3fc', fontSize: '12.5px', lineHeight: 1.55, marginBottom: 6 }}>{n}</li>
                ))}
                {!analysis.revisionNotes?.length && <li style={{ color: '#334155', fontSize: '12px' }}>None extracted.</li>}
              </ul>
            </SectionCard>

            <SectionCard title="Definitions" icon="📖" badge={analysis.definitions?.length} defaultOpen={false}>
              {(analysis.definitions || []).map((d, i) => (
                <div key={i} style={{ marginBottom: 10, paddingBottom: 10, borderBottom: i < analysis.definitions.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none' }}>
                  <div style={{ color: '#67e8f9', fontSize: '12.5px', fontWeight: '700' }}>{d.term}</div>
                  <div style={{ color: '#64748b', fontSize: '12px', marginTop: 3, lineHeight: 1.55 }}>{d.definition}</div>
                </div>
              ))}
              {!analysis.definitions?.length && <p style={{ color: '#334155', fontSize: '12px', margin: 0 }}>No definitions found.</p>}
            </SectionCard>

            <SectionCard title="Exam Questions" icon="🎓" badge={analysis.examQuestions?.length} defaultOpen={false}>
              <ol style={{ margin: 0, paddingLeft: 16 }}>
                {(analysis.examQuestions || []).map((q, i) => (
                  <li key={i} style={{ color: '#fde68a', fontSize: '12.5px', lineHeight: 1.55, marginBottom: 8 }}>{q}</li>
                ))}
                {!analysis.examQuestions?.length && <li style={{ color: '#334155', fontSize: '12px' }}>None generated.</li>}
              </ol>
            </SectionCard>
          </>
        )}
      </div>
    </div>
  )
}

export { LoadingStages }
export default AIInsightsPanel
