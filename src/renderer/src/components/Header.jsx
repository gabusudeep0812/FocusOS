import { Bell } from 'lucide-react'

function Header({ title = 'Dashboard', subtitle = 'AI Powered Learning Workspace' }) {
  return (
    <div style={{
      height: '60px', minHeight: '60px',
      background: '#0B1220',
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      padding: '0 28px',
      borderBottom: '1px solid rgba(255,255,255,0.06)',
      flexShrink: 0,
    }}>
      <div>
        <h2 style={{ color: '#F8FAFC', margin: 0, fontSize: '16px', fontWeight: '700', letterSpacing: '-0.01em' }}>
          {title}
        </h2>
        <p style={{ color: '#475569', margin: '2px 0 0', fontSize: '11.5px' }}>{subtitle}</p>
      </div>

      <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
        <button
          style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '7px', borderRadius: '9px', color: '#475569', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.12s' }}
          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; e.currentTarget.style.color = '#94A3B8' }}
          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#475569' }}
        >
          <Bell size={17} />
        </button>
        <div style={{
          width: '34px', height: '34px', borderRadius: '50%',
          background: 'linear-gradient(135deg, #3B82F6, #7C3AED)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: 'pointer', fontSize: '13px', fontWeight: '700', color: 'white',
          boxShadow: '0 2px 8px rgba(59,130,246,0.3)',
          flexShrink: 0,
        }}>S</div>
      </div>
    </div>
  )
}

export default Header
