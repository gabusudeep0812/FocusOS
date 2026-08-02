import { useState, useRef, useEffect } from 'react'

// ── Lightweight markdown renderer ─────────────────────────────────────────────

const INLINE_RE = /(\*\*[^*\n]+?\*\*|`[^`\n]+?`|\*[^*\n]+?\*)/g

function InlineText({ text }) {
  const parts = String(text).split(INLINE_RE)
  return (
    <>
      {parts.map((part, i) => {
        if (!part) return null
        if (part.startsWith('**') && part.endsWith('**'))
          return <strong key={i} style={{ color: '#f1f5f9', fontWeight: '700' }}>{part.slice(2, -2)}</strong>
        if (part.startsWith('`') && part.endsWith('`'))
          return <code key={i} style={{ background: 'rgba(6,182,212,0.1)', color: '#67e8f9', padding: '1px 5px', borderRadius: 3, fontSize: '12px', fontFamily: 'monospace' }}>{part.slice(1, -1)}</code>
        if (part.startsWith('*') && part.endsWith('*') && part.length > 2)
          return <em key={i} style={{ color: '#a5f3fc', fontStyle: 'italic' }}>{part.slice(1, -1)}</em>
        return <span key={i}>{part}</span>
      })}
    </>
  )
}

function parseBlocks(text) {
  const lines = (text || '').split('\n')
  const blocks = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (line.trimStart().startsWith('```')) {
      const code = []
      i++
      while (i < lines.length && !lines[i].trimStart().startsWith('```')) { code.push(lines[i]); i++ }
      if (i < lines.length) i++
      blocks.push({ t: 'code', v: code.join('\n') }); continue
    }
    const hm = line.match(/^(#{1,3})\s+(.+)$/)
    if (hm) { blocks.push({ t: 'h', level: hm[1].length, v: hm[2].trim() }); i++; continue }
    if (/^[\-\*•]\s/.test(line)) {
      const items = []
      while (i < lines.length && /^[\-\*•]\s/.test(lines[i])) { items.push(lines[i].replace(/^[\-\*•]\s/, '')); i++ }
      blocks.push({ t: 'ul', items }); continue
    }
    if (/^\d+[.)]\s/.test(line)) {
      const items = []
      while (i < lines.length && /^\d+[.)]\s/.test(lines[i])) { items.push(lines[i].replace(/^\d+[.)]\s/, '')); i++ }
      blocks.push({ t: 'ol', items }); continue
    }
    if (!line.trim()) { i++; continue }
    const pLines = []
    while (i < lines.length && lines[i].trim() && !/^(#{1,3}\s|[\-\*•]\s|\d+[.)]\s|```)/.test(lines[i])) { pLines.push(lines[i]); i++ }
    if (pLines.length) blocks.push({ t: 'p', v: pLines.join('\n') })
  }
  return blocks
}

function MBlock({ block, user }) {
  const hStyles = [
    { color: '#F8FAFC', fontSize: '14px', fontWeight: '800', margin: '12px 0 5px', borderBottom: '1px solid rgba(255,255,255,0.07)', paddingBottom: 4 },
    { color: '#e2e8f0', fontSize: '13px', fontWeight: '700', margin: '10px 0 4px' },
    { color: '#cbd5e1', fontSize: '12.5px', fontWeight: '600', margin: '8px 0 3px' },
  ]
  const textColor = user ? 'rgba(255,255,255,0.92)' : '#94A3B8'
  const listColor = user ? 'rgba(255,255,255,0.9)' : '#CBD5E1'

  if (block.t === 'code')
    return <pre style={{ background: 'rgba(0,0,0,0.45)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 8, padding: '10px 13px', overflowX: 'auto', margin: '7px 0', fontFamily: 'monospace', fontSize: '12px', color: '#7dd3fc', lineHeight: 1.6, whiteSpace: 'pre' }}><code>{block.v}</code></pre>
  if (block.t === 'h')
    return <div style={hStyles[block.level - 1]}><InlineText text={block.v} /></div>
  if (block.t === 'ul')
    return <ul style={{ margin: '5px 0', paddingLeft: 16 }}>{block.items.map((it, j) => <li key={j} style={{ color: listColor, fontSize: '13px', lineHeight: 1.6, marginBottom: 3 }}><InlineText text={it} /></li>)}</ul>
  if (block.t === 'ol')
    return <ol style={{ margin: '5px 0', paddingLeft: 16 }}>{block.items.map((it, j) => <li key={j} style={{ color: listColor, fontSize: '13px', lineHeight: 1.6, marginBottom: 3 }}><InlineText text={it} /></li>)}</ol>
  return <p style={{ color: textColor, fontSize: '13px', lineHeight: 1.65, margin: '4px 0', whiteSpace: 'pre-wrap' }}><InlineText text={block.v} /></p>
}

function Markdown({ text, user = false }) {
  const blocks = parseBlocks(text)
  return <div>{blocks.map((b, i) => <MBlock key={i} block={b} user={user} />)}</div>
}

// ── Components ────────────────────────────────────────────────────────────────

const TABS = [
  { id: 'summary',   label: 'Summary',    icon: '📋' },
  { id: 'keypoints', label: 'Key Points', icon: '⭐' },
  { id: 'revision',  label: 'Revision',   icon: '⚡' },
  { id: 'exam',      label: 'Exam Qs',    icon: '🎓' },
  { id: 'chat',      label: 'Ask AI',     icon: '💬' },
]

function timeStr() {
  const d = new Date()
  return `${d.getHours().toString().padStart(2,'0')}:${d.getMinutes().toString().padStart(2,'0')}`
}

function TypingDots() {
  return (
    <div style={{ display: 'flex', gap: 5, alignItems: 'center', padding: '10px 14px' }}>
      {[0,1,2].map(i => (
        <div key={i} style={{
          width: 6, height: 6, borderRadius: '50%', background: '#3B82F6',
          animation: `bounce 1.2s ease-in-out ${i * 0.2}s infinite`,
        }} />
      ))}
    </div>
  )
}

function InsightView({ tab, analysis }) {
  if (!analysis) return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 20, textAlign: 'center' }}>
      <span style={{ fontSize: 28, marginBottom: 10 }}>
        {tab === 'summary' ? '📋' : tab === 'keypoints' ? '⭐' : tab === 'revision' ? '⚡' : '🎓'}
      </span>
      <p style={{ fontSize: '13px', color: '#475569', margin: 0, lineHeight: 1.6 }}>
        Open a document to see AI-generated {tab === 'keypoints' ? 'key points' : tab === 'revision' ? 'revision notes' : tab === 'exam' ? 'exam questions' : 'summary'}.
      </p>
    </div>
  )

  if (tab === 'summary') return (
    <div style={{ flex: 1, overflowY: 'auto', padding: '14px 16px' }}>
      <p style={{ color: '#94A3B8', fontSize: '13px', lineHeight: 1.7, margin: '0 0 14px' }}>{analysis.summary || 'No summary generated.'}</p>
      {analysis.topics?.length > 0 && (
        <>
          <p style={{ color: '#334155', fontSize: '10px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 8px' }}>Topics</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
            {analysis.topics.map((t, i) => (
              <span key={i} style={{ background: 'rgba(6,182,212,0.08)', border: '1px solid rgba(6,182,212,0.15)', color: '#67e8f9', padding: '3px 9px', borderRadius: 100, fontSize: '11px' }}>{t}</span>
            ))}
          </div>
        </>
      )}
    </div>
  )

  const items = tab === 'keypoints' ? analysis.keyPoints : tab === 'revision' ? analysis.revisionNotes : analysis.examQuestions
  const itemColor = tab === 'revision' ? '#a5f3fc' : tab === 'exam' ? '#fde68a' : '#e2e8f0'

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: '14px 16px' }}>
      {tab === 'exam'
        ? <ol style={{ margin: 0, paddingLeft: 18 }}>{(items || []).map((q, i) => <li key={i} style={{ color: itemColor, fontSize: '13px', lineHeight: 1.6, marginBottom: 10 }}>{q}</li>)}</ol>
        : <ul style={{ margin: 0, paddingLeft: 16 }}>{(items || []).map((p, i) => <li key={i} style={{ color: itemColor, fontSize: '13px', lineHeight: 1.6, marginBottom: 7 }}>{p}</li>)}</ul>
      }
      {!items?.length && <p style={{ color: '#334155', fontSize: '13px', margin: 0 }}>None generated for this document.</p>}
    </div>
  )
}

function ChatView({ docReady, messages, loading, question, setQuestion, askAI, handleKeyDown, messagesEndRef }) {
  return (
    <>
      <div style={{ flex: 1, overflowY: 'auto', padding: '12px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {messages.length === 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', textAlign: 'center', gap: 10, padding: 20 }}>
            <span style={{ fontSize: 28 }}>💬</span>
            <p style={{ fontSize: '13px', color: '#475569', margin: 0, lineHeight: 1.6 }}>
              {docReady ? 'Ask anything about your document.\nI already understand it.' : 'Open a document first to enable AI answers.'}
            </p>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start', gap: 3 }}>
            <div style={{
              maxWidth: '88%', padding: '9px 13px',
              borderRadius: msg.role === 'user' ? '16px 16px 4px 16px' : '4px 16px 16px 16px',
              background: msg.role === 'user'
                ? 'linear-gradient(135deg, #1d4ed8, #2563eb)'
                : '#1A2332',
              border: msg.role === 'user' ? 'none' : '1px solid rgba(255,255,255,0.07)',
              boxShadow: msg.role === 'user' ? '0 2px 12px rgba(37,99,235,0.3)' : '0 2px 8px rgba(0,0,0,0.3)',
            }}>
              <Markdown text={msg.text} user={msg.role === 'user'} />
            </div>
            <span style={{ fontSize: '10px', color: '#334155', paddingLeft: 4, paddingRight: 4 }}>{msg.time}</span>
          </div>
        ))}

        {loading && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 3 }}>
            <div style={{ background: '#1A2332', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '4px 16px 16px 16px', boxShadow: '0 2px 8px rgba(0,0,0,0.3)' }}>
              <TypingDots />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div style={{ padding: '10px 12px', borderTop: '1px solid rgba(255,255,255,0.06)', flexShrink: 0, background: '#0B1220' }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
          <textarea
            value={question}
            onChange={e => setQuestion(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about your document…"
            rows={1}
            style={{
              flex: 1, padding: '9px 12px',
              background: '#1A2332',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: 10, color: '#F8FAFC', fontSize: '13px',
              outline: 'none', resize: 'none', fontFamily: 'inherit', lineHeight: 1.5,
              transition: 'border-color 0.15s',
            }}
            onFocus={e => e.currentTarget.style.borderColor = 'rgba(59,130,246,0.4)'}
            onBlur={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)'}
          />
          <button
            onClick={askAI}
            disabled={loading || !question.trim()}
            style={{
              width: 36, height: 36, border: 'none', borderRadius: 10,
              cursor: loading || !question.trim() ? 'not-allowed' : 'pointer',
              background: loading || !question.trim() ? 'rgba(255,255,255,0.05)' : 'linear-gradient(135deg, #3B82F6, #7C3AED)',
              color: loading || !question.trim() ? '#334155' : 'white',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16,
              flexShrink: 0, transition: 'all 0.12s',
              boxShadow: loading || !question.trim() ? 'none' : '0 2px 10px rgba(59,130,246,0.3)',
            }}
          >↑</button>
        </div>
        <p style={{ color: '#1e293b', fontSize: '10px', margin: '5px 0 0', textAlign: 'right' }}>
          Enter to send · Shift+Enter for new line
        </p>
      </div>
    </>
  )
}

// ── Main component ────────────────────────────────────────────────────────────
function FloatingAI({ docReady, analysis, currentSlide }) {
  const [open, setOpen]           = useState(false)
  const [activeTab, setActiveTab] = useState('chat')
  const [question, setQuestion]   = useState('')
  const [messages, setMessages]   = useState([])
  const [loading, setLoading]     = useState(false)
  const messagesEndRef = useRef(null)

  useEffect(() => {
    if (messagesEndRef.current) messagesEndRef.current.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  async function askAI() {
    const trimmed = question.trim()
    if (!trimmed || loading) return
    setMessages(p => [...p, { role: 'user', text: trimmed, time: timeStr() }])
    setQuestion('')
    setLoading(true)
    try {
      const result = await window.api.askAI(trimmed, currentSlide)
      if (!result.success) console.error('[FocusOS] ask-ai failed:', result.error)
      const answer = result.success ? result.answer : 'AI is temporarily unavailable. Please try again.'
      setMessages(p => [...p, { role: 'ai', text: answer, time: timeStr() }])
    } catch (err) {
      console.error('[FocusOS] ask-ai threw:', err)
      setMessages(p => [...p, { role: 'ai', text: 'Unable to connect to AI. Please check your connection and try again.', time: timeStr() }])
    }
    setLoading(false)
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); askAI() }
  }

  // FAB
  if (!open) return (
    <button
      onClick={() => setOpen(true)}
      title="Open AI Study Assistant"
      style={{
        position: 'fixed', bottom: 22, right: 22,
        width: 52, height: 52, borderRadius: '50%',
        border: 'none', cursor: 'pointer', fontSize: '22px',
        background: 'linear-gradient(135deg, #3B82F6, #7C3AED)',
        color: 'white',
        boxShadow: docReady
          ? '0 4px 20px rgba(59,130,246,0.5), 0 0 0 2px rgba(59,130,246,0.15)'
          : '0 4px 16px rgba(0,0,0,0.5)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        zIndex: 1000, transition: 'transform 0.15s, box-shadow 0.15s',
      }}
      onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.08)'}
      onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
    >
      🤖
    </button>
  )

  return (
    <div style={{
      position: 'fixed', right: 18, bottom: 18,
      width: 380, height: 580,
      background: '#0B1220',
      borderRadius: 18,
      display: 'flex', flexDirection: 'column',
      boxShadow: '0 24px 64px rgba(0,0,0,0.8), 0 0 0 1px rgba(255,255,255,0.08)',
      zIndex: 1000, overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{
        padding: '12px 14px',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        background: '#111827',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 34, height: 34, borderRadius: 10,
            background: 'linear-gradient(135deg, #3B82F6, #7C3AED)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16,
            boxShadow: '0 2px 8px rgba(59,130,246,0.3)',
          }}>🤖</div>
          <div>
            <div style={{ fontWeight: '700', fontSize: '14px', color: '#F8FAFC', letterSpacing: '-0.01em' }}>FocusOS AI</div>
            <div style={{ fontSize: '10px', color: docReady ? '#22C55E' : '#475569', display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 5, height: 5, borderRadius: '50%', background: docReady ? '#22C55E' : '#334155', display: 'inline-block', boxShadow: docReady ? '0 0 5px #22C55E' : 'none' }} />
              {docReady ? 'Document ready · Ask anything' : 'No document loaded'}
            </div>
          </div>
        </div>
        <button
          onClick={() => setOpen(false)}
          style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 8, width: 28, height: 28, cursor: 'pointer', color: '#64748b', fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.12s' }}
          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; e.currentTarget.style.color = '#94A3B8' }}
          onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; e.currentTarget.style.color = '#64748b' }}
        >✕</button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', background: '#0d1626', borderBottom: '1px solid rgba(255,255,255,0.05)', flexShrink: 0 }}>
        {TABS.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{
            flex: 1, padding: '7px 2px',
            background: 'transparent', border: 'none',
            borderBottom: activeTab === tab.id ? '2px solid #3B82F6' : '2px solid transparent',
            color: activeTab === tab.id ? '#93c5fd' : '#334155',
            cursor: 'pointer', fontSize: '10px', fontWeight: '600',
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2,
            transition: 'color 0.12s',
          }}
            onMouseEnter={e => { if (activeTab !== tab.id) e.currentTarget.style.color = '#64748b' }}
            onMouseLeave={e => { if (activeTab !== tab.id) e.currentTarget.style.color = '#334155' }}
          >
            <span style={{ fontSize: 13 }}>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Content */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {activeTab === 'chat'
          ? <ChatView docReady={docReady} messages={messages} loading={loading} question={question} setQuestion={setQuestion} askAI={askAI} handleKeyDown={handleKeyDown} messagesEndRef={messagesEndRef} />
          : <InsightView tab={activeTab} analysis={analysis} />
        }
      </div>
    </div>
  )
}

export default FloatingAI
