const fs = require('fs')
const path = require('path')
const { writeJsonAtomic, rotateValidBackup } = require('../atomicFs.cjs')

/**
 * Saves raw payload to isolated cache file for a specific source.
 * @param {string} userDataPath
 * @param {string} sourceKey
 * @param {any} data
 */
function saveSourceCache(userDataPath, sourceKey, data) {
  const sourcesDir = path.join(userDataPath, 'sources')
  const filePath = path.join(sourcesDir, `${sourceKey}-raw.json`)
  writeJsonAtomic(filePath, data)
}

/**
 * Loads raw cached payload for a source if available.
 * @param {string} userDataPath
 * @param {string} sourceKey
 * @returns {any|null}
 */
function loadSourceCache(userDataPath, sourceKey) {
  const filePath = path.join(userDataPath, 'sources', `${sourceKey}-raw.json`)
  if (!fs.existsSync(filePath)) return null
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'))
  } catch {
    return null
  }
}

/**
 * Atomically writes the unified dataset to `userData/dataset.json` with `.bak` preservation.
 * @param {string} userDataPath
 * @param {object} dataset
 * @returns {{ success: boolean, error?: string }}
 */
function saveUnifiedDataset(userDataPath, dataset) {
  try {
    if (!dataset || typeof dataset !== 'object') {
      return { success: false, error: 'Dataset payload must be a non-null object' }
    }

    const activePath = path.join(userDataPath, 'dataset.json')
    const backupPath = path.join(userDataPath, 'dataset.bak.json')

    // 1. If active dataset exists and is valid JSON, rotate to backup
    rotateValidBackup(activePath, backupPath)

    // 2. Atomic write
    writeJsonAtomic(activePath, dataset)

    return { success: true }
  } catch (err) {
    return { success: false, error: err.message || 'Failed to atomically save unified dataset' }
  }
}

/**
 * Loads the active unified dataset. If corrupt, rolls back to `dataset.bak.json`.
 * If neither exists, falls back to the bundled seed snapshot.
 * @param {string} userDataPath
 * @param {object} [seedFallback]
 * @returns {{ success: boolean, data: object, rolledBack?: boolean }}
 */
function loadUnifiedDataset(userDataPath, seedFallback = null) {
  const activePath = path.join(userDataPath, 'dataset.json')
  const backupPath = path.join(userDataPath, 'dataset.bak.json')

  if (fs.existsSync(activePath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(activePath, 'utf8'))
      if (parsed && typeof parsed === 'object') {
        return { success: true, data: parsed }
      }
    } catch (parseErr) {
      console.error('[Resonance Storage] Corrupt dataset.json! Attempting rollback to dataset.bak.json:', parseErr.message)
      if (fs.existsSync(backupPath)) {
        try {
          const backupParsed = JSON.parse(fs.readFileSync(backupPath, 'utf8'))
          if (backupParsed && typeof backupParsed === 'object') {
            fs.copyFileSync(backupPath, activePath)
            return { success: true, data: backupParsed, rolledBack: true }
          }
        } catch {
          // Backup also corrupt
        }
      }
    }
  }

  // Fallback to seed snapshot
  return {
    success: true,
    data: seedFallback || { characters: [], weapons: [], echoes: [], version: '1.0.0-seed' },
    isSeed: true,
  }
}

/**
 * Writes conflicts report to `userData/conflicts.json`.
 * @param {string} userDataPath
 * @param {any[]} conflicts
 */
function saveConflicts(userDataPath, conflicts) {
  if (!Array.isArray(conflicts)) return
  const conflictsPath = path.join(userDataPath, 'conflicts.json')
  writeJsonAtomic(conflictsPath, conflicts)
}

module.exports = {
  saveSourceCache,
  loadSourceCache,
  saveUnifiedDataset,
  loadUnifiedDataset,
  saveConflicts,
}
