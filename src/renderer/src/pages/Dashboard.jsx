import Sidebar from '../components/Sidebar'
import Header from '../components/Header'
import ResourcesCard from '../components/ResourcesCard'
import FocusModeCard from '../components/FocusModeCard'

const STATS = [
  { icon: '🧠', label: 'AI Engine',  value: 'Gemini Flash', color: '#22C55E',  bg: 'rgba(34,197,94,0.08)',   border: 'rgba(34,197,94,0.15)' },
  { icon: '📄', label: 'Formats',    value: 'PDF · PPT · DOCX · IMG', color: '#06B6D4', bg: 'rgba(6,182,212,0.08)', border: 'rgba(6,182,212,0.15)' },
  { icon: '⚡', label: 'Analysis',   value: 'Auto on open', color: '#7C3AED',  bg: 'rgba(124,58,237,0.08)', border: 'rgba(124,58,237,0.15)' },
]

function Dashboard() {
  return (
    <div style={{ display: 'flex', height: '100vh', background: '#0B1220', overflow: 'hidden' }}>
      <Sidebar />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <Header title="Dashboard" subtitle="AI Powered Study Operating System" />

        <div style={{ flex: 1, overflowY: 'auto', padding: '28px 32px' }}>

          {/* Welcome */}
          <div style={{ marginBottom: '28px' }}>
            <h1 style={{ color: '#F8FAFC', fontSize: '28px', fontWeight: '800', margin: '0 0 6px', letterSpacing: '-0.03em' }}>
              Welcome back 👋
            </h1>
            <p style={{ color: '#475569', fontSize: '14px', margin: 0, lineHeight: 1.5 }}>
              Add your study materials below and let FocusOS AI understand them automatically.
            </p>
          </div>

          {/* Stats */}
          <div style={{ display: 'flex', gap: 10, marginBottom: 28 }}>
            {STATS.map((stat, i) => (
              <div key={i} style={{
                flex: 1, background: stat.bg, border: `1px solid ${stat.border}`,
                borderRadius: 12, padding: '14px 16px',
                display: 'flex', alignItems: 'center', gap: 12,
              }}>
                <span style={{ fontSize: 20 }}>{stat.icon}</span>
                <div>
                  <div style={{ color: stat.color, fontSize: '13px', fontWeight: '700' }}>{stat.value}</div>
                  <div style={{ color: '#475569', fontSize: '11px', marginTop: 1 }}>{stat.label}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Main content */}
          <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <ResourcesCard />
            </div>
            <div style={{ flexShrink: 0 }}>
              <FocusModeCard />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard
