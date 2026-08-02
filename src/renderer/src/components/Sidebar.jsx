import { NavLink } from 'react-router-dom'
import { LayoutDashboard, FolderOpen, Cpu, BookOpen, ShieldAlert, Settings } from 'lucide-react'

const NAV = [
  { icon: LayoutDashboard, label: 'Dashboard',    path: '/' },
  { icon: FolderOpen,      label: 'Study Folder', path: '/folder' },
  { icon: Cpu,             label: 'AI Workspace', path: '/workspace' },
  { icon: BookOpen,        label: 'Notes',        path: '/notes' },
  { icon: ShieldAlert,     label: 'Focus Guard',  path: '/guard' },
  { icon: Settings,        label: 'Settings',     path: '/settings' },
]

function Sidebar() {
  return (
    <div style={{
      width: '220px', minWidth: '220px',
      background: '#0B1220',
      display: 'flex', flexDirection: 'column',
      borderRight: '1px solid rgba(255,255,255,0.07)',
      height: '100vh', overflow: 'hidden',
    }}>
      {/* Logo */}
      <div style={{ padding: '18px 16px 14px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '32px', height: '32px', borderRadius: '10px',
            background: 'linear-gradient(135deg, #3B82F6, #7C3AED)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '16px', flexShrink: 0,
            boxShadow: '0 4px 12px rgba(59,130,246,0.3)',
          }}>🎯</div>
          <div>
            <div style={{ color: '#F8FAFC', fontWeight: '800', fontSize: '15px', letterSpacing: '-0.02em', lineHeight: 1.1 }}>
              FocusOS
            </div>
            <div style={{ color: '#3B82F6', fontSize: '9px', fontWeight: '700', letterSpacing: '0.1em', textTransform: 'uppercase', marginTop: '1px' }}>
              AI Study OS
            </div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '8px', overflowY: 'auto' }}>
        <div style={{ marginBottom: '4px', padding: '0 8px 6px', color: '#334155', fontSize: '9px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
          Navigation
        </div>
        {NAV.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              style={({ isActive }) => ({
                display: 'flex', alignItems: 'center', gap: '10px',
                padding: '8px 10px',
                borderRadius: '10px', marginBottom: '1px',
                textDecoration: 'none',
                fontSize: '13px', fontWeight: isActive ? '600' : '450',
                color: isActive ? '#F8FAFC' : '#64748b',
                background: isActive ? 'rgba(59,130,246,0.12)' : 'transparent',
                borderLeft: isActive ? '2px solid #3B82F6' : '2px solid transparent',
                transition: 'all 0.12s ease',
              })}
              onMouseEnter={e => {
                const link = e.currentTarget
                if (!link.getAttribute('aria-current')) link.style.background = 'rgba(255,255,255,0.04)'
              }}
              onMouseLeave={e => {
                const link = e.currentTarget
                if (!link.getAttribute('aria-current')) link.style.background = 'transparent'
              }}
            >
              {({ isActive }) => (
                <>
                  <Icon size={15} strokeWidth={isActive ? 2.2 : 1.8} />
                  {item.label}
                </>
              )}
            </NavLink>
          )
        })}
      </nav>

      {/* Footer */}
      <div style={{ padding: '12px 16px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: '8px',
          padding: '8px 10px', borderRadius: '8px',
          background: 'rgba(34,197,94,0.06)', border: '1px solid rgba(34,197,94,0.12)',
        }}>
          <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#22C55E', boxShadow: '0 0 6px #22C55E', flexShrink: 0 }} />
          <span style={{ color: '#22C55E', fontSize: '11px', fontWeight: '500' }}>Gemini AI Connected</span>
        </div>
      </div>
    </div>
  )
}

export default Sidebar
