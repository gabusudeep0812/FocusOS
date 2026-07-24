import { useState } from 'react'

function SkeletonLine({ width = '100%', height = '13px', mb = '8px' }) {
  return (
    <div
      className="skeleton-pulse"
      style={{
        width,
        height,
        borderRadius: '4px',
        background: '#1e293b',
        marginBottom: mb,
      }}
    />
  )
}

function DocumentSummaryCard({ analysis, loading }) {
  const [collapsed, setCollapsed] = useState(false)

  const cardBase = {
    background: '#0f172a',
    borderBottom: '1px solid #1e293b',
    flexShrink: 0,
  }

  if (loading) {
    return (
      <div style={{ ...cardBase, padding: '14px 18px' }}>
        <SkeletonLine width="55%" height="15px" mb="10px" />
        <SkeletonLine width="28%" height="11px" mb="10px" />
        <SkeletonLine width="92%" height="11px" mb="6px" />
        <SkeletonLine width="76%" height="11px" mb="10px" />
        <div style={{ display: 'flex', gap: '6px' }}>
          <SkeletonLine width="70px" height="22px" mb="0" />
          <SkeletonLine width="90px" height="22px" mb="0" />
          <SkeletonLine width="60px" height="22px" mb="0" />
          <SkeletonLine width="80px" height="22px" mb="0" />
        </div>
      </div>
    )
  }

  if (!analysis) return null

  return (
    <div style={cardBase}>
      {/* Header row — always visible */}
      <div
        onClick={() => setCollapsed((c) => !c)}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: collapsed ? '10px 18px' : '12px 18px 8px',
          cursor: 'pointer',
          userSelect: 'none',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
          <span
            style={{
              color: '#f1f5f9',
              fontWeight: '600',
              fontSize: '14px',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {analysis.title}
          </span>
          {analysis.subject && (
            <span
              style={{
                background: 'rgba(59,130,246,0.15)',
                color: '#93c5fd',
                border: '1px solid rgba(59,130,246,0.25)',
                padding: '2px 8px',
                borderRadius: '4px',
                fontSize: '11px',
                fontWeight: '500',
                flexShrink: 0,
              }}
            >
              {analysis.subject}
            </span>
          )}
        </div>
        <span
          style={{
            color: '#475569',
            fontSize: '11px',
            flexShrink: 0,
            marginLeft: '12px',
            transition: 'transform 0.15s',
            transform: collapsed ? 'rotate(-90deg)' : 'rotate(0deg)',
          }}
        >
          ▼
        </span>
      </div>

      {/* Expanded body */}
      {!collapsed && (
        <div style={{ padding: '0 18px 14px' }}>
          {analysis.summary && (
            <p
              style={{
                color: '#94a3b8',
                fontSize: '13px',
                lineHeight: '1.55',
                margin: '0 0 10px',
              }}
            >
              {analysis.summary}
            </p>
          )}
          {analysis.topics?.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {analysis.topics.map((topic, i) => (
                <span
                  key={i}
                  style={{
                    background: '#020617',
                    border: '1px solid #1e293b',
                    color: '#7dd3fc',
                    padding: '3px 10px',
                    borderRadius: '100px',
                    fontSize: '11px',
                    fontWeight: '500',
                  }}
                >
                  {topic}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default DocumentSummaryCard
