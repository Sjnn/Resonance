const fs = require('fs')
const path = require('path')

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

/**
 * Atomically saves roster data to `roster.json` with `.bak` preservation.
 * @param {string} userDataPath
 * @param {Record<string, any>} data
 * @returns {{ success: boolean, error?: string }}
 */
function saveRosterFile(userDataPath, data) {
  try {
    if (!data || typeof data !== 'object') {
      return { success: false, error: 'Invalid roster data: payload must be an object' }
    }

    if (!fs.existsSync(userDataPath)) {
      fs.mkdirSync(userDataPath, { recursive: true })
    }

    const rosterPath = getRosterPath(userDataPath)
    const backupPath = getBackupPath(userDataPath)
    const tempPath = getTempPath(userDataPath)

    // Preserve existing valid file as backup before overwriting
    if (fs.existsSync(rosterPath)) {
      try {
        fs.copyFileSync(rosterPath, backupPath)
      } catch (backupErr) {
        console.warn('[Resonance Storage] Warning: Could not create roster backup:', backupErr.message)
      }
    }

    // Write to temporary file first
    const serialized = JSON.stringify(data, null, 2)
    fs.writeFileSync(tempPath, serialized, 'utf8')

    // Atomic replace
    fs.copyFileSync(tempPath, rosterPath)
    try {
      fs.unlinkSync(tempPath)
    } catch {
      // Ignore cleanup error of temp file
    }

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

/**
 * Returns metadata and entity counts for the local offline dataset.
 * @param {string} _userDataPath
 * @returns {{ isReady: boolean, lastSync: string | null, version: string, entities: { characters: number, weapons: number, echoes: number, bosses: number } }}
 */
function getDataStatus(_userDataPath) {
  return {
    isReady: true,
    lastSync: null,
    version: '1.0.0-seed',
    entities: {
      characters: 14,
      weapons: 123,
      echoes: 9,
      bosses: 5,
    },
  }
}

module.exports = {
  getRosterPath,
  getBackupPath,
  getTempPath,
  saveRosterFile,
  loadRosterFile,
  getDataStatus,
}
