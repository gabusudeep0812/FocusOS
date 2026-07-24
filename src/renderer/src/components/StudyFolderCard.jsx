import { useAppContext } from '../context/AppContext'

function StudyFolderCard() {
  const { studyFolder, setStudyFolder } = useAppContext()

  const browseFolder = async () => {
    try {
      const selected = await window.api.pickResource('folder')
      if (!selected) return
      setStudyFolder(selected)
    } catch (err) {
      console.error(err)
    }
  }

  const openFolder = async () => {
    if (!studyFolder) return
    try {
      await window.api.openFile(studyFolder)
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <div
      style={{
        background: '#111827',
        borderRadius: '12px',
        padding: '20px',
        color: 'white',
      }}
    >
      <h2 style={{ margin: '0 0 16px 0', fontSize: '20px' }}>📁 Study Folder</h2>

      <div style={{ display: 'flex', gap: '10px' }}>
        <button
          onClick={browseFolder}
          style={{
            padding: '10px 18px',
            cursor: 'pointer',
            border: 'none',
            borderRadius: '8px',
            background: '#16a34a',
            color: 'white',
            fontSize: '15px',
          }}
        >
          Browse Folder
        </button>

        {studyFolder && (
          <button
            onClick={openFolder}
            style={{
              padding: '10px 18px',
              cursor: 'pointer',
              border: 'none',
              borderRadius: '8px',
              background: '#0369a1',
              color: 'white',
              fontSize: '15px',
            }}
          >
            Open in Explorer
          </button>
        )}
      </div>

      <div style={{ marginTop: '18px' }}>
        {!studyFolder ? (
          <p style={{ color: '#64748b', margin: 0 }}>No folder selected.</p>
        ) : (
          <div
            style={{
              background: '#1e293b',
              padding: '14px',
              borderRadius: '10px',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <span style={{ fontSize: '28px' }}>📁</span>
            <div>
              <div style={{ fontWeight: '600', color: '#38bdf8', fontSize: '15px' }}>
                {studyFolder.split('\\').pop() || studyFolder}
              </div>
              <div style={{ color: '#64748b', fontSize: '12px', marginTop: '2px', wordBreak: 'break-all' }}>
                {studyFolder}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default StudyFolderCard
