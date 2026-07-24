import Sidebar from '../components/Sidebar'
import Header from '../components/Header'

function NotesPage() {
  return (
    <div style={{ display: 'flex', height: '100vh', background: '#0B1220', overflow: 'hidden' }}>
      <Sidebar />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <Header title="Notes" subtitle="Your personal study notes" />
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 14 }}>
          <div style={{
            width: 64, height: 64, borderRadius: 18,
            background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.15)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28,
          }}>📝</div>
          <h2 style={{ color: '#F8FAFC', margin: 0, fontSize: '18px', fontWeight: '700', letterSpacing: '-0.01em' }}>Notes</h2>
          <p style={{ color: '#475569', margin: 0, fontSize: '13px', textAlign: 'center', maxWidth: 300, lineHeight: 1.65 }}>
            AI-generated study notes will appear here.<br />Open a document in the AI Workspace to get started.
          </p>
        </div>
      </div>
    </div>
  )
}

export default NotesPage
