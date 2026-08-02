import { createContext, useContext, useState, useMemo } from 'react'

const AppContext = createContext()

export function AppProvider({ children }) {
  const [resources, setResources] = useState([])
  const [studyApps, setStudyApps] = useState([])
  const [studyFolder, setStudyFolder] = useState('')
  const [activeDoc, setActiveDoc] = useState(null)

  // Memoized so consumers reading only part of this context don't get a new
  // object identity (and re-render) unless something they actually read changed.
  const value = useMemo(
    () => ({
      resources,
      setResources,
      studyApps,
      setStudyApps,
      studyFolder,
      setStudyFolder,
      activeDoc,
      setActiveDoc,
      // backward compat aliases
      activePDF: activeDoc,
      setActivePDF: setActiveDoc,
    }),
    [resources, studyApps, studyFolder, activeDoc]
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useAppContext() {
  return useContext(AppContext)
}
