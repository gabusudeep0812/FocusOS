import { execFile } from 'child_process'
import path from 'path'
import { getFocusGuardLists } from './focusGuard.js'
import { setFocusModeActive } from './focusModeState.js'

const POLL_INTERVAL_MS = 3000

// Core OS/kernel processes that must never be terminated, regardless of
// what ends up in the Blocked Applications list.
const SYSTEM_PROCESS_DENYLIST = new Set([
  'system idle process', 'system', 'registry', 'secure system', 'memory compression',
  'smss.exe', 'csrss.exe', 'wininit.exe', 'winlogon.exe', 'services.exe',
  'lsass.exe', 'lsaiso.exe', 'svchost.exe', 'dwm.exe', 'explorer.exe',
  'taskhostw.exe', 'sihost.exe', 'ctfmon.exe', 'fontdrvhost.exe',
  'conhost.exe', 'dllhost.exe', 'runtimebroker.exe', 'searchindexer.exe',
  'searchhost.exe', 'spoolsv.exe', 'audiodg.exe', 'wudfhost.exe',
  'shellexperiencehost.exe', 'startmenuexperiencehost.exe', 'textinputhost.exe',
  'systemsettings.exe', 'wmiprvse.exe', 'userinit.exe', 'msmpeng.exe',
  'securityhealthservice.exe', 'nissrv.exe', 'lsm.exe',
])

// Never allow the service to terminate the app it's running inside of.
const OWN_PROCESS_NAME = path.basename(process.execPath).toLowerCase()

let intervalId = null
let mainWindowRef = null

function listRunningProcessNames() {
  return new Promise((resolve) => {
    execFile('tasklist', ['/fo', 'csv', '/nh'], (err, stdout) => {
      if (err || !stdout) return resolve([])

      const names = stdout
        .split(/\r?\n/)
        .filter(Boolean)
        .map((line) => {
          const match = line.match(/^"([^"]+)"/)
          return match ? match[1] : null
        })
        .filter(Boolean)

      resolve(names)
    })
  })
}

function bringToForeground() {
  if (!mainWindowRef) return
  if (mainWindowRef.isMinimized()) mainWindowRef.restore()
  mainWindowRef.setAlwaysOnTop(true, 'screen-saver')
  mainWindowRef.show()
  mainWindowRef.focus()
}

export function clearFocusGuardAlert() {
  mainWindowRef?.setAlwaysOnTop(false)
}

function isSafeToTerminate(name) {
  const lower = name.toLowerCase()
  return lower !== OWN_PROCESS_NAME && !SYSTEM_PROCESS_DENYLIST.has(lower)
}

function terminateProcess(name) {
  execFile('taskkill', ['/F', '/IM', name], (err, _stdout, stderr) => {
    if (err) {
      console.log(`[FocusGuard] Failed to terminate ${name}: ${stderr?.trim() || err.message}`)
    } else {
      console.log(`[FocusGuard] Terminated: ${name}`)
    }
  })
}

async function checkForBlockedApps() {
  const { blockedApps } = getFocusGuardLists()
  if (blockedApps.length === 0) return

  // Blocked app entries are { name, path, icon } objects (picked via the
  // native file dialog); older entries saved as plain strings are still
  // supported for backward compatibility.
  const blockedSet = new Set(blockedApps.map((a) => path.basename(typeof a === 'string' ? a : a.path || '').toLowerCase()))
  const runningNames = await listRunningProcessNames()

  const seen = new Set()
  for (const name of runningNames) {
    const lower = name.toLowerCase()
    if (blockedSet.has(lower) && !seen.has(lower)) {
      seen.add(lower)
      console.log(`[FocusGuard] Blocked application detected: ${name}`)

      if (isSafeToTerminate(name)) {
        terminateProcess(name)
      } else {
        console.log(`[FocusGuard] Refusing to terminate protected system process: ${name}`)
      }

      bringToForeground()
      mainWindowRef?.webContents.send('focus-guard-violation', { name })
    }
  }
}

export function startFocusGuardService(mainWindow) {
  if (intervalId) return

  mainWindowRef = mainWindow
  setFocusModeActive(true)
  console.log('[FocusGuard] Service started')
  checkForBlockedApps()
  intervalId = setInterval(checkForBlockedApps, POLL_INTERVAL_MS)
}

export function stopFocusGuardService() {
  if (!intervalId) return

  clearInterval(intervalId)
  intervalId = null
  clearFocusGuardAlert()
  mainWindowRef = null
  setFocusModeActive(false)
  console.log('[FocusGuard] Service stopped')
}
