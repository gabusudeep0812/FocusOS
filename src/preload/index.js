import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

const api = {
  pickResource: (type) => ipcRenderer.invoke('pick-resource', type),
  processDocument: (filePath) => ipcRenderer.invoke('process-document', filePath),
  loadPDF: (pdfPath) => ipcRenderer.invoke('load-pdf', pdfPath),
  askAI: (question, currentSlide) => ipcRenderer.invoke('ask-ai', question, currentSlide),
  readFileBuffer: (filePath) => ipcRenderer.invoke('read-file-buffer', filePath),
  openFile: (filePath) => ipcRenderer.invoke('open-file', filePath),
  launchApp: (appPath) => ipcRenderer.invoke('launch-app', appPath),
  scanFolder: (folderPath) => ipcRenderer.invoke('scan-folder', folderPath),
  hasFocusGuardianPin: () => ipcRenderer.invoke('focus-guardian-has-pin'),
  setFocusGuardianPin: (pin) => ipcRenderer.invoke('focus-guardian-set-pin', pin),
  verifyFocusGuardianPin: (pin) => ipcRenderer.invoke('focus-guardian-verify-pin', pin),
  getFocusGuardLists: () => ipcRenderer.invoke('focus-guard-get-lists'),
  addBlockedApp: (name) => ipcRenderer.invoke('focus-guard-add-app', name),
  removeBlockedApp: (name) => ipcRenderer.invoke('focus-guard-remove-app', name),
  addBlockedWebsite: (url) => ipcRenderer.invoke('focus-guard-add-website', url),
  removeBlockedWebsite: (url) => ipcRenderer.invoke('focus-guard-remove-website', url),
  startFocusGuardService: () => ipcRenderer.invoke('focus-guard-service-start'),
  stopFocusGuardService: () => ipcRenderer.invoke('focus-guard-service-stop'),
  dismissFocusGuardAlert: () => ipcRenderer.invoke('focus-guard-dismiss-alert'),
  startWebsiteGuardService: () => ipcRenderer.invoke('website-guard-service-start'),
  stopWebsiteGuardService: () => ipcRenderer.invoke('website-guard-service-stop'),
  onFocusGuardViolation: (callback) => {
    const listener = (_, data) => callback(data)
    ipcRenderer.on('focus-guard-violation', listener)
    return () => ipcRenderer.removeListener('focus-guard-violation', listener)
  },
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  window.electron = electronAPI
  window.api = api
}
