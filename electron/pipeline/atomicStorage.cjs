const fs = require('fs')
const path = require('path')

/**
 * Saves raw payload to isolated cache file for a specific source.
 * @param {string} userDataPath
 * @param {string} sourceKey
 * @param {any} data
 */
function saveSourceCache(userDataPath, sourceKey, data) {
  const sourcesDir = path.join(userDataPath, 'sources')
  if (!fs.existsSync(sourcesDir)) {
    fs.mkdirSync(sourcesDir, { recursive: true })
  }
  const filePath = path.join(sourcesDir, `${sourceKey}-raw.json`)
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8')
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

    if (!fs.existsSync(userDataPath)) {
      fs.mkdirSync(userDataPath, { recursive: true })
    }

    const activePath = path.join(userDataPath, 'dataset.json')
    const backupPath = path.join(userDataPath, 'dataset.bak.json')
    const tempPath = path.join(userDataPath, 'dataset.tmp.json')

    // 1. If active dataset exists, rotate to backup first
    if (fs.existsSync(activePath)) {
      try {
        fs.copyFileSync(activePath, backupPath)
      } catch (backupErr) {
        console.warn('[Resonance Storage] Warning: Could not create dataset backup:', backupErr.message)
      }
    }

    // 2. Write new dataset to temp file
    fs.writeFileSync(tempPath, JSON.stringify(dataset, null, 2), 'utf8')

    // 3. Atomic swap
    fs.copyFileSync(tempPath, activePath)
    try {
      fs.unlinkSync(tempPath)
    } catch {
      // Ignore temp file cleanup error
    }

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
  fs.writeFileSync(conflictsPath, JSON.stringify(conflicts, null, 2), 'utf8')
}

module.exports = {
  saveSourceCache,
  loadSourceCache,
  saveUnifiedDataset,
  loadUnifiedDataset,
  saveConflicts,
}
