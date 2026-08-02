import { execFile } from 'child_process'
import { app } from 'electron'
import fs from 'fs'
import path from 'path'
import { getFocusGuardLists } from './focusGuard.js'

const POLL_INTERVAL_MS = 3000

// Only Chromium-based browsers are supported. Both Chrome and Edge share the
// "Chrome_WidgetWin_1" window class and expose their address bar to UI
// Automation under the accessible name "Address and search bar" — verified
// directly against real Chrome and Edge windows. Firefox, Safari, and other
// non-Chromium browsers use a different accessibility tree and are NOT
// supported by this script; they are silently skipped rather than guessed at.
const SUPPORTED_BROWSER_PROCESSES = new Set(['chrome.exe', 'msedge.exe'])

// Detects Chrome/Edge windows via UI Automation, matches the active tab's
// address-bar text against the blocked domains passed as arguments, and
// closes any matching window immediately. Runs as a single PowerShell
// invocation per poll to minimize process-spawn overhead.
const PS_SCRIPT = `
param([string]$BlockedDomainsCsv)

$BlockedDomains = $BlockedDomainsCsv -split ','

Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes

function Get-Hostname([string]$text) {
  $t = $text.Trim()
  if ($t -eq "") { return $null }
  if ($t -notmatch "^[a-zA-Z][a-zA-Z0-9+.-]*://") { $t = "https://" + $t }
  try {
    $uri = [System.Uri]$t
    return $uri.Host.ToLower() -replace "^www\\.", ""
  } catch {
    return $null
  }
}

function Test-Blocked([string]$hostname, [string[]]$blocked) {
  foreach ($domain in $blocked) {
    $d = $domain.Trim().ToLower() -replace "^https?://", "" -replace "^www\\.", ""
    $d = $d.Split("/")[0]
    if ($d -eq "") { continue }
    if ($hostname -eq $d -or $hostname.EndsWith("." + $d)) { return $d }
  }
  return $null
}

$root = [System.Windows.Automation.AutomationElement]::RootElement
$cond = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ClassNameProperty, "Chrome_WidgetWin_1")
$windows = $root.FindAll([System.Windows.Automation.TreeScope]::Children, $cond)

foreach ($win in $windows) {
  try {
    $procId = $win.Current.ProcessId
    $proc = Get-Process -Id $procId -ErrorAction SilentlyContinue
    if (-not $proc) { continue }
    $pname = ($proc.ProcessName.ToLower() + ".exe")
    if ($pname -ne "chrome.exe" -and $pname -ne "msedge.exe") { continue }

    $editCond = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ControlTypeProperty, [System.Windows.Automation.ControlType]::Edit)
    $edits = $win.FindAll([System.Windows.Automation.TreeScope]::Descendants, $editCond)

    foreach ($edit in $edits) {
      if ($edit.Current.Name -ne "Address and search bar") { continue }
      $val = ""
      try {
        $vp = $edit.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern)
        $val = $vp.Current.Value
      } catch { continue }

      $hostname = Get-Hostname $val
      if (-not $hostname) { continue }

      $matched = Test-Blocked $hostname $BlockedDomains
      if ($matched) {
        try {
          $wp = $win.GetCurrentPattern([System.Windows.Automation.WindowPattern]::Pattern)
          $wp.Close()
          Write-Output ("CLOSED" + [char]9 + $pname + [char]9 + $hostname + [char]9 + $matched)
        } catch {
          Write-Output ("CLOSE_FAILED" + [char]9 + $pname + [char]9 + $hostname + [char]9 + $matched)
        }
      }
    }
  } catch {}
}
`

let intervalId = null
let scriptPath = null

function ensureScriptFile() {
  if (scriptPath && fs.existsSync(scriptPath)) return scriptPath
  scriptPath = path.join(app.getPath('temp'), 'focusos-website-guard.ps1')
  fs.writeFileSync(scriptPath, PS_SCRIPT, 'utf-8')
  return scriptPath
}

function runCheck(blockedDomains) {
  const file = ensureScriptFile()
  const args = ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', file, '-BlockedDomainsCsv', blockedDomains.join(',')]

  execFile('powershell.exe', args, (err, stdout, stderr) => {
    if (err) {
      console.log(`[WebsiteGuard] Detection unavailable: ${stderr?.trim() || err.message}`)
      return
    }

    const lines = stdout.split(/\r?\n/).filter(Boolean)
    for (const line of lines) {
      const [status, pname, hostname, matched] = line.split('\t')
      if (status === 'CLOSED') {
        console.log(`[WebsiteGuard] Blocked website detected and closed: ${hostname} (matched "${matched}", ${pname})`)
      } else if (status === 'CLOSE_FAILED') {
        console.log(`[WebsiteGuard] Blocked website detected but could not be closed: ${hostname} (${pname})`)
      }
    }
  })
}

async function checkForBlockedWebsites() {
  const { blockedWebsites } = getFocusGuardLists()
  if (blockedWebsites.length === 0) return

  const domains = blockedWebsites
    .map((w) => String(w).trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0])
    .filter(Boolean)

  if (domains.length === 0) return
  runCheck(domains)
}

export function startWebsiteGuardService() {
  if (intervalId) return

  console.log('[WebsiteGuard] Service started (monitoring Chrome and Edge)')
  checkForBlockedWebsites()
  intervalId = setInterval(checkForBlockedWebsites, POLL_INTERVAL_MS)
}

export function stopWebsiteGuardService() {
  if (!intervalId) return

  clearInterval(intervalId)
  intervalId = null
  console.log('[WebsiteGuard] Service stopped')
}

export { SUPPORTED_BROWSER_PROCESSES }
