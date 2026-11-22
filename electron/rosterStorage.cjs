const fs = require('fs')
const path = require('path')
const { writeJsonAtomic, rotateValidBackup } = require('./atomicFs.cjs')

/**
 * Returns the path to the main roster JSON file.
 * @param {string} userDataPath
 * @returns {string}
 */
function getRosterPath(userDataPath) {
  return path.join(userDataPath, 'roster.json')
}

/**
 * Returns the path to the roster backup file.
 * @param {string} userDataPath
 * @returns {string}
 */
function getBackupPath(userDataPath) {
  return path.join(userDataPath, 'roster.json.bak')
}

/**
 * Returns the path to the temporary roster file used for atomic writes.
 * @param {string} userDataPath
 * @returns {string}
 */
function getTempPath(userDataPath) {
  return path.join(userDataPath, 'roster.json.tmp')
}

const VALID_GAMES = ['wuwa', 'zzz', 'endfield', 'nte']
const FORBIDDEN_PROTOTYPE_KEYS = ['__proto__', 'constructor', 'prototype']

function isPlainObject(val) {
  return Boolean(
    val &&
      typeof val === 'object' &&
      !Array.isArray(val) &&
      Object.prototype.toString.call(val) === '[object Object]'
  )
}

function hasPrototypePollution(val) {
  if (!val || typeof val !== 'object') return false
  const keys = Object.getOwnPropertyNames(val)
  for (const key of keys) {
    if (FORBIDDEN_PROTOTYPE_KEYS.includes(key)) return true
    if (typeof val[key] === 'object' && val[key] !== null) {
      if (hasPrototypePollution(val[key])) return true
    }
  }
  return false
}

/**
 * Validates roster schema according to B-16:
 * - activeGame in ['wuwa','zzz','endfield','nte']
 * - owned is a plain object keyed by valid game IDs
 * - each entry: characterId string === key, sequences integer 0..6, planningOnly boolean, weaponId optional string
 * - rejects unknown top-level keys, prototype keys, and payloads > 1 MB
 * - accepts both { version: 1, state: { ... } } and legacy { activeGame, owned }
 * @param {any} data
 * @returns {{ valid: boolean, error?: string }}
 */
function validateRosterPayload(data) {
  if (!isPlainObject(data)) {
    return { valid: false, error: 'Invalid payload: roster data must be an object' }
  }

  if (hasPrototypePollution(data)) {
    return { valid: false, error: 'Invalid payload: prototype property injection detected' }
  }

  let serialized
  try {
    serialized = JSON.stringify(data)
  } catch {
    return { valid: false, error: 'Invalid payload: data could not be serialized to JSON' }
  }

  if (Buffer.byteLength(serialized, 'utf8') > 1_000_000) {
    return { valid: false, error: 'Payload too large: exceeds maximum permitted size of 1MB' }
  }

  let state
  const topKeys = Object.keys(data)
  const isShapeA = topKeys.includes('version')

  if (isShapeA) {
    // Shape A: { version: 1, state: { ... } }
    const allowedTopKeys = ['version', 'state']
    for (const key of topKeys) {
      if (!allowedTopKeys.includes(key)) {
        return { valid: false, error: `Invalid payload: unknown top-level property "${key}"` }
      }
    }
    if (data.version !== 1) {
      return { valid: false, error: 'Invalid payload: version must be 1' }
    }
    if (!isPlainObject(data.state)) {
      return { valid: false, error: 'Invalid payload: state must be a plain object' }
    }
    state = data.state
  } else {
    // Shape B: legacy { activeGame, owned }
    const allowedTopKeys = ['activeGame', 'owned']
    for (const key of topKeys) {
      if (!allowedTopKeys.includes(key)) {
        return { valid: false, error: `Invalid payload: unknown top-level property "${key}"` }
      }
    }
    state = data
  }

  const stateKeys = Object.keys(state)
  const allowedStateKeys = ['activeGame', 'owned']
  for (const key of stateKeys) {
    if (!allowedStateKeys.includes(key)) {
      return { valid: false, error: `Invalid payload: unknown state property "${key}"` }
    }
  }

  if (!VALID_GAMES.includes(state.activeGame)) {
    return { valid: false, error: `Invalid payload: activeGame must be one of [${VALID_GAMES.join(', ')}]` }
  }

  if (!isPlainObject(state.owned)) {
    return { valid: false, error: 'Invalid payload: owned property must be a plain object' }
  }

  for (const gameKey of Object.keys(state.owned)) {
    if (!VALID_GAMES.includes(gameKey)) {
      return { valid: false, error: `Invalid payload: unknown game in owned "${gameKey}"` }
    }
    const gameMap = state.owned[gameKey]
    if (!isPlainObject(gameMap)) {
      return { valid: false, error: `Invalid payload: owned.${gameKey} must be a plain object` }
    }

    for (const [charId, entry] of Object.entries(gameMap)) {
      if (!isPlainObject(entry)) {
        return { valid: false, error: `Invalid payload: entry for character "${charId}" must be an object` }
      }

      const entryKeys = Object.keys(entry)
      const allowedEntryKeys = ['characterId', 'sequences', 'planningOnly', 'weaponId']
      for (const k of entryKeys) {
        if (!allowedEntryKeys.includes(k)) {
          return { valid: false, error: `Invalid payload: unknown property "${k}" in character entry` }
        }
      }

      if (entry.characterId !== charId) {
        return { valid: false, error: `Invalid payload: characterId "${entry.characterId}" must match key "${charId}"` }
      }

      if (
        typeof entry.sequences !== 'number' ||
        !Number.isInteger(entry.sequences) ||
        entry.sequences < 0 ||
        entry.sequences > 6
      ) {
        return { valid: false, error: `Invalid payload: sequences for "${charId}" must be an integer between 0 and 6` }
      }

      if (isShapeA) {
        if (typeof entry.planningOnly !== 'boolean') {
          return { valid: false, error: `Invalid payload: planningOnly for "${charId}" must be a boolean` }
        }
      } else {
        if (entry.planningOnly !== undefined && typeof entry.planningOnly !== 'boolean') {
          return { valid: false, error: `Invalid payload: planningOnly for "${charId}" must be a boolean` }
        }
      }

      if (entry.weaponId !== undefined && typeof entry.weaponId !== 'string') {
        return { valid: false, error: `Invalid payload: weaponId for "${charId}" must be a string if defined` }
      }
    }
  }

  return { valid: true }
}

/**
 * Validates that an IPC sender frame origin is authorized (dev server or packaged file in dist).
 * @param {{ url?: string } | undefined} senderFrame
 * @param {string} [baseDir]
 * @returns {boolean}
 */
function isSenderOriginValid(senderFrame, baseDir = path.resolve(__dirname, '../dist')) {
  if (!senderFrame || typeof senderFrame.url !== 'string') return false
  try {
    const parsedUrl = new URL(senderFrame.url)
    const isDevOrigin =
      parsedUrl.origin === 'http://localhost:5173' || parsedUrl.origin === 'http://127.0.0.1:5173'
    if (isDevOrigin) return true

    if (parsedUrl.protocol === 'file:') {
      const distDir = path.resolve(baseDir)
      const filePath = path.resolve(decodeURIComponent(parsedUrl.pathname).replace(/^\/([a-zA-Z]:)/, '$1'))
      const rel = path.relative(distDir, filePath)
      return !rel.startsWith('..') && !path.isAbsolute(rel)
    }
  } catch {
    return false
  }
  return false
}

/**
 * Atomically saves roster data to `roster.json` with `.bak` preservation.
 * @param {string} userDataPath
 * @param {Record<string, any>} data
 * @returns {{ success: boolean, error?: string }}
 */
function saveRosterFile(userDataPath, data) {
  try {
    const validation = validateRosterPayload(data)
    if (!validation.valid) {
      return { success: false, error: validation.error }
    }

    const rosterPath = getRosterPath(userDataPath)
    const backupPath = getBackupPath(userDataPath)

    // Preserve existing valid file as backup only if it parses as valid JSON
    rotateValidBackup(rosterPath, backupPath)

    // Atomic write
    writeJsonAtomic(rosterPath, data)

    return { success: true }
  } catch (err) {
    return { success: false, error: err.message || 'Failed to save roster file' }
  }
}

/**
 * Loads roster data from `roster.json` with corrupt-file detection and backup recovery.
 * @param {string} userDataPath
 * @returns {{ success: boolean, data: Record<string, any> | null, recoveredFromBackup?: boolean, error?: string }}
 */
function loadRosterFile(userDataPath) {
  try {
    if (!fs.existsSync(userDataPath)) {
      return { success: true, data: null }
    }

    const rosterPath = getRosterPath(userDataPath)
    const backupPath = getBackupPath(userDataPath)

    if (!fs.existsSync(rosterPath)) {
      // If primary file doesn't exist, check if a backup exists (e.g. after crash before primary recreated)
      if (fs.existsSync(backupPath)) {
        try {
          const backupRaw = fs.readFileSync(backupPath, 'utf8')
          const backupParsed = JSON.parse(backupRaw)
          if (backupParsed && typeof backupParsed === 'object') {
            fs.copyFileSync(backupPath, rosterPath)
            return { success: true, data: backupParsed, recoveredFromBackup: true }
          }
        } catch {
          // Backup also unusable
        }
      }
      return { success: true, data: null }
    }

    const raw = fs.readFileSync(rosterPath, 'utf8')
    let parsed
    try {
      parsed = JSON.parse(raw)
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('Parsed roster data is not a valid object')
      }
      return { success: true, data: parsed }
    } catch (parseError) {
      console.error('[Resonance Storage] Corrupt roster.json detected:', parseError.message)

      // Quarantine the corrupt file with a timestamp
      const corruptFileName = `roster.corrupt.${Date.now()}.json`
      const corruptPath = path.join(userDataPath, corruptFileName)
      try {
        fs.renameSync(rosterPath, corruptPath)
      } catch (quarantineErr) {
        console.error('[Resonance Storage] Could not quarantine corrupt file:', quarantineErr.message)
      }

      // Attempt recovery from backup
      if (fs.existsSync(backupPath)) {
        try {
          const backupRaw = fs.readFileSync(backupPath, 'utf8')
          const backupParsed = JSON.parse(backupRaw)
          if (backupParsed && typeof backupParsed === 'object') {
            // Restore recovered data as the active roster file
            fs.copyFileSync(backupPath, rosterPath)
            return {
              success: true,
              data: backupParsed,
              recoveredFromBackup: true,
              error: `Roster was corrupted. Recovered from backup. Corrupt file preserved as ${corruptFileName}`,
            }
          }
        } catch (backupErr) {
          console.error('[Resonance Storage] Backup recovery failed:', backupErr.message)
        }
      }

      return {
        success: false,
        data: null,
        error: `Roster file was corrupted (${parseError.message}) and no valid backup was available. Corrupt file preserved as ${corruptFileName}`,
      }
    }
  } catch (err) {
    return { success: false, data: null, error: err.message || 'Failed to read roster file' }
  }
}

const { getDataStatus } = require('./dataService.cjs')

module.exports = {
  getRosterPath,
  getBackupPath,
  getTempPath,
  saveRosterFile,
  loadRosterFile,
  getDataStatus,
  validateRosterPayload,
  isSenderOriginValid,
}
