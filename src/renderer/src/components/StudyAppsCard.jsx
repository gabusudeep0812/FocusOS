import { useAppContext } from '../context/AppContext'

function StudyAppsCard() {
  const { studyApps, setStudyApps } = useAppContext()

  const addApplication = async () => {
    try {
      const selected = await window.api.pickResource('application')
      if (!selected) return

      const fileName = selected.split('\\').pop()
      setStudyApps((prev) => [...prev, { name: fileName, path: selected }])
    } catch (err) {
      console.error(err)
    }
  }

  const launchApp = async (app) => {
    try {
      const result = await window.api.launchApp(app.path)
      if (!result.success) {
        console.error('Failed to launch:', result.error)
      }
    } catch (err) {
      console.error(err)
    }
  }

  const removeApp = (index) => {
    setStudyApps((prev) => prev.filter((_, i) => i !== index))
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
      <h2 style={{ margin: '0 0 16px 0', fontSize: '20px' }}>📂 Study Applications</h2>

      <button
        onClick={addApplication}
        style={{
          padding: '10px 18px',
          cursor: 'pointer',
          border: 'none',
          borderRadius: '8px',
          background: '#2563eb',
          color: 'white',
          fontSize: '15px',
        }}
      >
        + Add Application
      </button>

      <div style={{ marginTop: '18px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {studyApps.length === 0 ? (
          <p style={{ color: '#64748b', margin: 0 }}>No applications added yet.</p>
        ) : (
          studyApps.map((app, index) => (
            <div
              key={index}
              style={{
                background: '#1e293b',
                padding: '14px',
                borderRadius: '10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
              }}
            >
              <div style={{ flex: 1, overflow: 'hidden' }}>
                <div style={{ fontWeight: '600', color: '#38bdf8', fontSize: '15px' }}>
                  📱 {app.name}
                </div>
                <div
                  style={{
                    color: '#64748b',
                    fontSize: '12px',
                    marginTop: '4px',
                    wordBreak: 'break-all',
                  }}
                >
                  {app.path}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                <button
                  onClick={() => launchApp(app)}
                  style={{
                    padding: '6px 12px',
                    border: 'none',
                    borderRadius: '6px',
                    background: '#16a34a',
                    color: 'white',
                    cursor: 'pointer',
                    fontSize: '13px',
                  }}
                >
                  ▶ Launch
                </button>
                <button
                  onClick={() => removeApp(index)}
                  style={{
                    padding: '6px 10px',
                    border: 'none',
                    borderRadius: '6px',
                    background: '#7f1d1d',
                    color: 'white',
                    cursor: 'pointer',
                    fontSize: '13px',
                  }}
                >
                  ✕
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

export default StudyAppsCard
