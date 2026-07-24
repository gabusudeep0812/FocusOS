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
