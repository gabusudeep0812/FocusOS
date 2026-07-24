import Sidebar from '../components/Sidebar'
import Header from '../components/Header'
import StudyFolderCard from '../components/StudyFolderCard'
import StudyAppsCard from '../components/StudyAppsCard'

function StudyFolderPage() {
  return (
    <div style={{ display: 'flex', height: '100vh', background: '#020617' }}>
      <Sidebar />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <Header title="Study Folder" subtitle="Manage your study materials" />
        <div style={{ padding: '32px', overflowY: 'auto', flex: 1 }}>
          <StudyFolderCard />
          <div style={{ marginTop: '24px' }}>
            <StudyAppsCard />
          </div>
        </div>
      </div>
    </div>
  )
}

export default StudyFolderPage
