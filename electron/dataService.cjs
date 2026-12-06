const path = require('path')
const fs = require('fs')

/**
 * Loads the bundled seed snapshot from disk.
 * @returns {object|null}
 */
function getSeedSnapshot() {
  try {
    const seedPath = path.join(__dirname, 'seed-snapshot.json')
    if (fs.existsSync(seedPath)) {
      return JSON.parse(fs.readFileSync(seedPath, 'utf8'))
    }
  } catch (err) {
    console.warn('[DataService] Could not read seed-snapshot.json:', err.message)
  }
  return null
}

/**
 * Returns metadata and entity counts dynamically computed from the active unified dataset or seed fallback.
 * @param {string} [userDataPath]
 * @param {object} [customSeed]
 * @returns {{ isReady: boolean, lastSync: string | null, version: string, entities: { characters: number, weapons: number, echoes: number, bosses: number } }}
 */
function getDataStatus(userDataPath, customSeed = null) {
  const seed = customSeed || getSeedSnapshot()
  let dataset = null

  if (userDataPath) {
    const activePath = path.join(userDataPath, 'dataset.json')
    if (fs.existsSync(activePath)) {
      try {
        const raw = fs.readFileSync(activePath, 'utf8')
        const parsed = JSON.parse(raw)
        if (parsed && typeof parsed === 'object') {
          dataset = parsed
        }
      } catch {
        // Corrupt dataset - fallback to seed
      }
    }
  }

  const source = dataset || seed

  if (!source) {
    return {
      isReady: false,
      lastSync: null,
      version: 'unknown',
      isSeed: false,
      conflicts: 0,
      entities: { characters: 0, weapons: 0, echoes: 0, bosses: 0 },
    }
  }

  // Count dynamically from actual data arrays if present, or fallback to entities object
  const chars = source.data?.characters?.length ?? source.characters?.length ?? source.entities?.characters ?? 0
  const weaps = source.data?.weapons?.length ?? source.weapons?.length ?? source.entities?.weapons ?? 0
  const echos = source.data?.echoes?.length ?? source.echoes?.length ?? source.entities?.echoes ?? 0
  const boss = source.data?.bosses?.length ?? source.bosses?.length ?? source.entities?.bosses ?? 0

  let conflicts = 0
  if (userDataPath) {
    try {
      const conflictsPath = path.join(userDataPath, 'conflicts.json')
      if (fs.existsSync(conflictsPath)) {
        const parsedConflicts = JSON.parse(fs.readFileSync(conflictsPath, 'utf8'))
        conflicts = Array.isArray(parsedConflicts) ? parsedConflicts.length : 0
      }
    } catch (err) {
      console.warn('[DataService] Could not read conflicts.json:', err.message)
    }
  }

  return {
    isReady: true,
    lastSync: source.updatedAt || null,
    version: source.version || '1.0.0-seed',
    isSeed: !dataset || Boolean(seed && source.version === seed.version && !source.updatedAt),
    conflicts,
    entities: {
      characters: chars,
      weapons: weaps,
      echoes: echos,
      bosses: boss,
    },
  }
}

/**
 * Formats desktop notification title and body for background sync completion.
 * @param {object|null} result
 * @param {string|null} [errorMessage]
 * @returns {{ title: string, body: string, isError: boolean }}
 */
function buildSyncNotificationPayload(result, errorMessage = null) {
  if (!result || !result.success) {
    const reason = errorMessage || result?.reason || result?.error || 'Could not synchronize dataset.'
    return {
      title: 'Resonance — Data Sync Failed',
      body: `${reason} Click to return to the app and view details.`,
      isError: true,
    }
  }

  const totalChars = result.summary?.totalCharacters ?? 0
  const totalWeapons = result.summary?.totalWeapons ?? 0
  if (result.upToDate) {
    return {
      title: 'Resonance — Dataset Up to Date',
      body: `Dataset is already up to date (${totalChars} characters, ${totalWeapons} weapons).`,
      isError: false,
    }
  }
  const newChars = result.diff?.newCharacters?.length ?? 0
  const newWeapons = result.diff?.newWeapons?.length ?? 0
  const additions =
    newChars > 0 || newWeapons > 0
      ? ` (+${newChars} new character${newChars === 1 ? '' : 's'}, +${newWeapons} new weapon${newWeapons === 1 ? '' : 's'})`
      : ''

  return {
    title: 'Resonance — Data Sync Complete',
    body: `Synced ${totalChars} characters and ${totalWeapons} weapons${additions}. Click to open the sync report.`,
    isError: false,
  }
}

module.exports = {
  getDataStatus,
  getSeedSnapshot,
  buildSyncNotificationPayload,
}
