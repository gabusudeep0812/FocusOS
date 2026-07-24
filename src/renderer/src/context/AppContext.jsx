import { createContext, useContext, useState } from 'react'

const AppContext = createContext()

export function AppProvider({ children }) {
  const [resources, setResources] = useState([])
  const [studyApps, setStudyApps] = useState([])
  const [studyFolder, setStudyFolder] = useState('')
  const [activeDoc, setActiveDoc] = useState(null)

  return (
    <AppContext.Provider
      value={{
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
      }}
    >
      {children}
    </AppContext.Provider>
  )
}

export function useAppContext() {
  return useContext(AppContext)
}
