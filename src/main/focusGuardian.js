import { app } from 'electron'
import fs from 'fs'
import path from 'path'
import crypto from 'crypto'

function getPinFilePath() {
  return path.join(app.getPath('userData'), 'focus-guardian.json')
}

export function hasFocusGuardianPin() {
  return fs.existsSync(getPinFilePath())
}

export function setFocusGuardianPin(pin) {
  if (typeof pin !== 'string' || !/^\d{6}$/.test(pin)) {
    return { success: false, error: 'PIN must be exactly 6 digits' }
  }

  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.scryptSync(pin, salt, 64).toString('hex')

  fs.writeFileSync(getPinFilePath(), JSON.stringify({ salt, hash }), 'utf-8')
  return { success: true }
}

export function verifyFocusGuardianPin(pin) {
  if (typeof pin !== 'string' || !/^\d{6}$/.test(pin)) return false

  try {
    const { salt, hash } = JSON.parse(fs.readFileSync(getPinFilePath(), 'utf-8'))
    const candidate = crypto.scryptSync(pin, salt, 64)
    const stored = Buffer.from(hash, 'hex')
    return candidate.length === stored.length && crypto.timingSafeEqual(candidate, stored)
  } catch {
    return false
  }
}
