import { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'

// Route-level code splitting: each page (and its heavy dependencies, e.g.
// react-pdf inside FocusWorkspace) loads on demand instead of all being
// bundled into the initial chunk the app has to parse on startup.
const Dashboard = lazy(() => import('./pages/Dashboard'))
const FocusWorkspace = lazy(() => import('./pages/FocusWorkspace'))
const StudyFolderPage = lazy(() => import('./pages/StudyFolderPage'))
const NotesPage = lazy(() => import('./pages/NotesPage'))
const FocusGuardPage = lazy(() => import('./pages/FocusGuardPage'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))

function App() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh', background: '#0B1220' }} />}>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/workspace" element={<FocusWorkspace />} />
        <Route path="/folder" element={<StudyFolderPage />} />
        <Route path="/notes" element={<NotesPage />} />
        <Route path="/guard" element={<FocusGuardPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Routes>
    </Suspense>
  )
}

export default App
