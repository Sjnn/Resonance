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
 * Normalizes dataset payload shape so characters, weapons, echoes, and bosses
 * are consistently top-level arrays.
 * @param {object} raw
 * @param {boolean} isSeed
 * @returns {{ characters: any[], weapons: any[], echoes: any[], bosses: any[], version: string, updatedAt: string|null, isSeed: boolean }}
 */
function normalizeDatasetShape(raw, isSeed = false) {
  if (!raw || typeof raw !== 'object') {
    return {
      schemaVersion: 1,
      characters: [],
      weapons: [],
      echoes: [],
      bosses: [],
      version: '1.0.0-seed',
      updatedAt: null,
      isSeed,
    }
  }

  const inner = raw.data && typeof raw.data === 'object' ? raw.data : raw
  const builds =
    inner.builds && typeof inner.builds === 'object' && !Array.isArray(inner.builds)
      ? inner.builds
      : raw.builds && typeof raw.builds === 'object' && !Array.isArray(raw.builds)
        ? raw.builds
        : undefined
  const elements = Array.isArray(inner.elements)
    ? inner.elements
    : Array.isArray(raw.elements)
      ? raw.elements
      : undefined

  const sourceSha256 =
    typeof (raw.sourceSha256 ?? inner.sourceSha256) === 'string'
      ? (raw.sourceSha256 ?? inner.sourceSha256)
      : undefined

  return {
    schemaVersion: raw.schemaVersion ?? inner.schemaVersion ?? 1,
    characters: Array.isArray(inner.characters)
      ? inner.characters
      : Array.isArray(raw.characters)
        ? raw.characters
        : [],
    weapons: Array.isArray(inner.weapons)
      ? inner.weapons
      : Array.isArray(raw.weapons)
        ? raw.weapons
        : [],
    echoes: Array.isArray(inner.echoes)
      ? inner.echoes
      : Array.isArray(raw.echoes)
        ? raw.echoes
        : [],
    bosses: Array.isArray(inner.bosses)
      ? inner.bosses
      : Array.isArray(raw.bosses)
        ? raw.bosses
        : [],
    ...(elements ? { elements } : {}),
    ...(builds ? { builds } : {}),
    ...(sourceSha256 ? { sourceSha256 } : {}),
    version: raw.version || inner.version || (isSeed ? '1.0.0-seed' : 'unknown'),
    updatedAt: raw.updatedAt || inner.updatedAt || null,
    isSeed,
  }
}

/**
 * Loads the active unified dataset. If corrupt, rolls back to `dataset.bak.json`.
 * If neither exists, falls back to the bundled seed snapshot.
 * Normalizes all outputs so characters, weapons, echoes, and bosses are always top-level arrays.
 * @param {string} userDataPath
 * @param {object} [seedFallback]
 * @returns {{ success: boolean, data: { characters: any[], weapons: any[], echoes: any[], bosses: any[], version: string, updatedAt: string|null, isSeed: boolean }, rolledBack?: boolean, isSeed?: boolean }}
 */
function loadUnifiedDataset(userDataPath, seedFallback = null) {
  const activePath = path.join(userDataPath, 'dataset.json')
  const backupPath = path.join(userDataPath, 'dataset.bak.json')

  if (fs.existsSync(activePath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(activePath, 'utf8'))
      if (parsed && typeof parsed === 'object') {
        const normalized = normalizeDatasetShape(parsed, false)
        const seed = normalizeDatasetShape(seedFallback, true)
        const preservedBuilds =
          normalized.builds && Object.keys(normalized.builds).length > 0
            ? normalized.builds
            : seed.builds
        const preservedElements =
          normalized.elements && normalized.elements.length > 0
            ? normalized.elements
            : seed.elements
        const preserved = {
          ...normalized,
          characters:
            normalized.characters.length > 0 ? normalized.characters : seed.characters,
          weapons: normalized.weapons.length > 0 ? normalized.weapons : seed.weapons,
          echoes: normalized.echoes.length > 0 ? normalized.echoes : seed.echoes,
          bosses: normalized.bosses.length > 0 ? normalized.bosses : seed.bosses,
          ...(preservedElements ? { elements: preservedElements } : {}),
          ...(preservedBuilds ? { builds: preservedBuilds } : {}),
        }
        return { success: true, data: preserved, rolledBack: false, isSeed: false }
      }
    } catch (parseErr) {
      console.error('[Resonance Storage] Corrupt dataset.json! Attempting rollback to dataset.bak.json:', parseErr.message)
      if (fs.existsSync(backupPath)) {
        try {
          const backupParsed = JSON.parse(fs.readFileSync(backupPath, 'utf8'))
          if (backupParsed && typeof backupParsed === 'object') {
            fs.copyFileSync(backupPath, activePath)
            const normalized = normalizeDatasetShape(backupParsed, false)
            const seed = normalizeDatasetShape(seedFallback, true)
            const preserved = {
              ...normalized,
              characters:
                normalized.characters.length > 0 ? normalized.characters : seed.characters,
              weapons: normalized.weapons.length > 0 ? normalized.weapons : seed.weapons,
              echoes: normalized.echoes.length > 0 ? normalized.echoes : seed.echoes,
              bosses: normalized.bosses.length > 0 ? normalized.bosses : seed.bosses,
            }
            return { success: true, data: preserved, rolledBack: true, isSeed: false }
          }
        } catch {
          // Backup also corrupt
        }
      }
    }
  }

  // Fallback to seed snapshot
  const normalizedSeed = normalizeDatasetShape(seedFallback, true)
  return {
    success: true,
    data: normalizedSeed,
    isSeed: true,
  }
}

/**
 * Writes conflicts report to `userData/conflicts.json`.
 * @param {string} userDataPath
 * @param {any[]} conflicts
 * @returns {{ success: boolean, error?: string }}
 */
function saveConflicts(userDataPath, conflicts) {
  try {
    if (!Array.isArray(conflicts)) {
      return { success: false, error: 'Conflicts payload must be an array' }
    }
    const conflictsPath = path.join(userDataPath, 'conflicts.json')
    writeJsonAtomic(conflictsPath, conflicts)
    return { success: true }
  } catch (err) {
    return { success: false, error: err.message || 'Failed to save conflicts' }
  }
}

module.exports = {
  saveSourceCache,
  loadSourceCache,
  saveUnifiedDataset,
  loadUnifiedDataset,
  saveConflicts,
}
