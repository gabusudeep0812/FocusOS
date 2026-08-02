import 'dotenv/config'
import { app, shell, BrowserWindow, ipcMain, dialog } from 'electron'
import { join } from 'path'
import path from 'path'
import fs from 'fs'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'

import { processDocument, loadPDF, askCurrentPDF } from './ai/aiService.js'
import { getDocumentType } from './ai/documentEngine.js'
import { hasFocusGuardianPin, setFocusGuardianPin, verifyFocusGuardianPin } from './focusGuardian.js'
import {
  getFocusGuardLists,
  addBlockedApp,
  removeBlockedApp,
  addBlockedWebsite,
  removeBlockedWebsite,
} from './focusGuard.js'
import { startFocusGuardService, stopFocusGuardService, clearFocusGuardAlert } from './focusGuardService.js'
import { startWebsiteGuardService, stopWebsiteGuardService } from './websiteGuardService.js'

let mainWindow = null

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 860,
    show: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
    },
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  electronApp.setAppUserModelId('com.focusos.pro')

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // ── Resource Picker ──────────────────────────────────────────────────────
  ipcMain.handle('pick-resource', async (_, type) => {
    let options = {}

    switch (type) {
      case 'application':
        options = {
          title: 'Select Application',
          properties: ['openFile'],
          filters: [{ name: 'Applications', extensions: ['exe'] }],
        }
        break
      case 'pdf':
        options = {
          title: 'Select PDF',
          properties: ['openFile'],
          filters: [{ name: 'PDF', extensions: ['pdf'] }],
        }
        break
      case 'docx':
        options = {
          title: 'Select Word Document',
          properties: ['openFile'],
          filters: [{ name: 'Word Document', extensions: ['docx', 'doc'] }],
        }
        break
      case 'pptx':
        options = {
          title: 'Select PowerPoint',
          properties: ['openFile'],
          filters: [{ name: 'PowerPoint', extensions: ['pptx', 'ppt'] }],
        }
        break
      case 'image':
        options = {
          title: 'Select Image',
          properties: ['openFile'],
          filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp'] }],
        }
        break
      case 'folder':
        options = {
          title: 'Select Study Folder',
          properties: ['openDirectory'],
        }
        break
      default:
        return null
    }

    const result = await dialog.showOpenDialog(options)
    if (result.canceled) return null
    return result.filePaths[0]
  })

  // ── File / App Actions ───────────────────────────────────────────────────
  ipcMain.handle('open-file', async (_, filePath) => {
    const err = await shell.openPath(filePath)
    if (err) return { success: false, error: err }
    return { success: true }
  })

  ipcMain.handle('launch-app', async (_, appPath) => {
    const err = await shell.openPath(appPath)
    if (err) return { success: false, error: err }
    return { success: true }
  })

  // ── File Buffer (for PDF / image rendering) ──────────────────────────────
  ipcMain.handle('read-file-buffer', (_, filePath) => {
    const nodeBuffer = fs.readFileSync(filePath)
    const clean = new Uint8Array(nodeBuffer.byteLength)
    clean.set(nodeBuffer)
    return clean
  })

  // ── Folder Scanner ───────────────────────────────────────────────────────
  ipcMain.handle('scan-folder', async (_, folderPath) => {
    try {
      const SUPPORTED = new Set(['.pdf', '.pptx', '.ppt', '.docx', '.doc', '.png', '.jpg', '.jpeg', '.webp'])
      const TYPE_ICONS = {
        '.pdf': '📄',
        '.pptx': '📊', '.ppt': '📊',
        '.docx': '📝', '.doc': '📝',
        '.png': '🖼️', '.jpg': '🖼️', '.jpeg': '🖼️', '.webp': '🖼️',
      }

      const entries = fs.readdirSync(folderPath, { withFileTypes: true })
      const files = entries
        .filter((e) => e.isFile())
        .map((e) => {
          const ext = path.extname(e.name).toLowerCase()
          return { name: e.name, path: path.join(folderPath, e.name), ext, supported: SUPPORTED.has(ext) }
        })
        .filter((f) => f.supported)
        .map((f) => ({
          name: f.name,
          path: f.path,
          type: getDocumentType(f.path),
          icon: TYPE_ICONS[f.ext] || '📄',
        }))

      return { success: true, files }
    } catch (err) {
      console.error('scan-folder error:', err)
      return { success: false, error: err.message }
    }
  })

  // ── Unified Document Processor ───────────────────────────────────────────
  ipcMain.handle('process-document', async (_, filePath) => {
    try {
      const result = await processDocument(filePath)
      return { success: true, ...result }
    } catch (err) {
      console.error('process-document error:', err)
      return { success: false, error: err.message }
    }
  })

  // ── AI ───────────────────────────────────────────────────────────────────
  ipcMain.handle('load-pdf', async (_, pdfPath) => {
    try {
      const result = await loadPDF(pdfPath)
      return { success: true, analysis: result?.analysis }
    } catch (err) {
      console.error('load-pdf error:', err)
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('ask-ai', async (_, question, currentSlide) => {
    try {
      const answer = await askCurrentPDF(question, currentSlide)
      return { success: true, answer }
    } catch (err) {
      console.error('ask-ai error:', err)
      return { success: false, error: err.message }
    }
  })

  // ── Focus Guardian (PIN) ──────────────────────────────────────────────────
  ipcMain.handle('focus-guardian-has-pin', () => {
    return hasFocusGuardianPin()
  })

  ipcMain.handle('focus-guardian-set-pin', (_, pin) => {
    return setFocusGuardianPin(pin)
  })

  ipcMain.handle('focus-guardian-verify-pin', (_, pin) => {
    return { success: verifyFocusGuardianPin(pin) }
  })

  // ── Focus Guard (blocked apps / websites lists) ──────────────────────────
  ipcMain.handle('focus-guard-get-lists', () => {
    return getFocusGuardLists()
  })

  ipcMain.handle('focus-guard-add-app', (_, name) => {
    return addBlockedApp(name)
  })

  ipcMain.handle('focus-guard-remove-app', (_, name) => {
    return removeBlockedApp(name)
  })

  ipcMain.handle('focus-guard-add-website', (_, url) => {
    return addBlockedWebsite(url)
  })

  ipcMain.handle('focus-guard-remove-website', (_, url) => {
    return removeBlockedWebsite(url)
  })

  // ── Focus Guard Service (background process monitor) ────────────────────
  ipcMain.handle('focus-guard-service-start', () => {
    startFocusGuardService(mainWindow)
    return { success: true }
  })

  ipcMain.handle('focus-guard-service-stop', () => {
    stopFocusGuardService()
    return { success: true }
  })

  ipcMain.handle('focus-guard-dismiss-alert', () => {
    clearFocusGuardAlert()
    return { success: true }
  })

  ipcMain.handle('website-guard-service-start', () => {
    startWebsiteGuardService()
    return { success: true }
  })

  ipcMain.handle('website-guard-service-stop', () => {
    stopWebsiteGuardService()
    return { success: true }
  })

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  stopFocusGuardService()
  stopWebsiteGuardService()
  if (process.platform !== 'darwin') app.quit()
})
