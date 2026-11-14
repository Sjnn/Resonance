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
      entities: { characters: 0, weapons: 0, echoes: 0, bosses: 0 },
    }
  }

  // Count dynamically from actual data arrays if present, or fallback to entities object
  const chars = source.data?.characters?.length ?? source.characters?.length ?? source.entities?.characters ?? 0
  const weaps = source.data?.weapons?.length ?? source.weapons?.length ?? source.entities?.weapons ?? 0
  const echos = source.data?.echoes?.length ?? source.echoes?.length ?? source.entities?.echoes ?? 0
  const boss = source.data?.bosses?.length ?? source.bosses?.length ?? source.entities?.bosses ?? 0

  return {
    isReady: true,
    lastSync: source.updatedAt || null,
    version: source.version || '1.0.0-seed',
    entities: {
      characters: chars,
      weapons: weaps,
      echoes: echos,
      bosses: boss,
    },
  }
}

module.exports = {
  getDataStatus,
  getSeedSnapshot,
}
