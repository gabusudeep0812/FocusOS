import { app } from 'electron'
import fs from 'fs'
import path from 'path'
import { isFocusModeActive } from './focusModeState.js'

function getStorePath() {
  return path.join(app.getPath('userData'), 'focus-guard.json')
}

function readStore() {
  try {
    const raw = fs.readFileSync(getStorePath(), 'utf-8')
    const data = JSON.parse(raw)
    return {
      blockedApps: Array.isArray(data.blockedApps) ? data.blockedApps : [],
      blockedWebsites: Array.isArray(data.blockedWebsites) ? data.blockedWebsites : [],
    }
  } catch {
    return { blockedApps: [], blockedWebsites: [] }
  }
}

function writeStore(store) {
  fs.writeFileSync(getStorePath(), JSON.stringify(store, null, 2), 'utf-8')
}

// Blocked app entries are { name, path, icon }, picked via the native file
// dialog. Older entries saved as plain strings (before the picker was added)
// are still read and matched correctly for backward compatibility.
function appEntryPath(entry) {
  return typeof entry === 'string' ? entry : entry?.path || ''
}

export function getFocusGuardLists() {
  return readStore()
}

function rejectIfLocked(action) {
  if (isFocusModeActive()) {
    console.log(`[FocusGuard] Rejected: cannot ${action} while Focus Mode is active`)
    return true
  }
  return false
}

export function addBlockedApp(entry) {
  if (rejectIfLocked('add a blocked application')) return readStore()

  const normalized = typeof entry === 'string'
    ? { name: entry.trim(), path: entry.trim(), icon: '🚀' }
    : { name: String(entry?.name || '').trim(), path: String(entry?.path || '').trim(), icon: entry?.icon || '🚀' }

  const store = readStore()
  const alreadyExists = store.blockedApps.some((a) => appEntryPath(a).toLowerCase() === normalized.path.toLowerCase())
  if (normalized.path && !alreadyExists) store.blockedApps.push(normalized)
  writeStore(store)
  return store
}

export function removeBlockedApp(entryPath) {
  if (rejectIfLocked('remove a blocked application')) return readStore()

  const store = readStore()
  store.blockedApps = store.blockedApps.filter((a) => appEntryPath(a) !== entryPath)
  writeStore(store)
  return store
}

export function addBlockedWebsite(url) {
  if (rejectIfLocked('add a blocked website')) return readStore()

  const store = readStore()
  const trimmed = String(url || '').trim()
  if (trimmed && !store.blockedWebsites.includes(trimmed)) store.blockedWebsites.push(trimmed)
  writeStore(store)
  return store
}

export function removeBlockedWebsite(url) {
  if (rejectIfLocked('remove a blocked website')) return readStore()

  const store = readStore()
  store.blockedWebsites = store.blockedWebsites.filter((w) => w !== url)
  writeStore(store)
  return store
}
