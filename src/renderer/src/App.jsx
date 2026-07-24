import { Routes, Route } from 'react-router-dom'
import Dashboard from './pages/Dashboard'
import FocusWorkspace from './pages/FocusWorkspace'
import StudyFolderPage from './pages/StudyFolderPage'
import NotesPage from './pages/NotesPage'
import SettingsPage from './pages/SettingsPage'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/workspace" element={<FocusWorkspace />} />
      <Route path="/folder" element={<StudyFolderPage />} />
      <Route path="/notes" element={<NotesPage />} />
      <Route path="/settings" element={<SettingsPage />} />
    </Routes>
  )
}

export default App
