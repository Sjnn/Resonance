const fs = require('fs')
const path = require('path')
const { PoliteFetcher } = require('./fetcher.cjs')
const akademiyaParser = require('./parsers/akademiyaParser.cjs')
const arabwuwaParser = require('./parsers/arabwuwaParser.cjs')
const wuwaIdsParser = require('./parsers/wuwaIdsParser.cjs')
const { normalizeCharacters, normalizeWeapons } = require('./normalizer.cjs')
const { mergeDatasets } = require('./mergeEngine.cjs')
const {
  saveSourceCache,
  loadSourceCache,
  saveUnifiedDataset,
  loadUnifiedDataset,
  saveConflicts,
} = require('./atomicStorage.cjs')

/**
 * Runs the data ingestion and synchronization pipeline.
 * Can run online via PoliteFetcher or offline via pre-loaded fixtures.
 * @param {object} options
 * @param {string} options.userDataPath
 * @param {object} [options.fixtures] Mock fixtures for testing
 * @param {object} [options.seedSnapshot] Bundled seed snapshot
 * @param {boolean} [options.offlineOnly]
 * @returns {Promise<object>} Sync summary and diff report
 */
async function runSyncPipeline({
  userDataPath,
  fixtures = null,
  seedSnapshot = null,
  offlineOnly = false,
}) {
  const fetcher = new PoliteFetcher({ delayMs: 1000 })
  const sourceReports = []
  const timestamp = new Date().toISOString()

  // Load existing dataset to compute diffs
  const previousState = loadUnifiedDataset(userDataPath, seedSnapshot)
  const prevCharMap = new Map((previousState.data?.characters || []).map((c) => [c.id, c]))
  const prevWeaponMap = new Map((previousState.data?.weapons || []).map((w) => [w.id, w]))

  // 1. Ingest WuWa Akademiya (Primary)
  let akademiyaRawChars = []
  let akademiyaRawWeapons = []
  let _akademiyaRawEquip = []

  if (fixtures?.akademiyaCharactersHtml) {
    akademiyaRawChars = akademiyaParser.parseCharacters(fixtures.akademiyaCharactersHtml)
    akademiyaRawWeapons = fixtures.akademiyaWeaponsHtml
      ? akademiyaParser.parseWeapons(fixtures.akademiyaWeaponsHtml)
      : []
    _akademiyaRawEquip = fixtures.akademiyaEquipmentsHtml
      ? akademiyaParser.parseEquipments(fixtures.akademiyaEquipmentsHtml)
      : []
    sourceReports.push({ name: 'WuWa Akademiya', status: 'Success (Fixture)', count: akademiyaRawChars.length })
  } else if (!offlineOnly) {
    try {
      const charRes = await fetcher.fetch('https://wuwa.akademiya.app/en/characters')
      if (charRes.success) {
        akademiyaRawChars = akademiyaParser.parseCharacters(charRes.data)
        saveSourceCache(userDataPath, 'akademiya-characters', akademiyaRawChars)
        sourceReports.push({ name: 'WuWa Akademiya', status: 'Success', count: akademiyaRawChars.length })
      } else {
        sourceReports.push({
          name: 'WuWa Akademiya',
          status: charRes.blocked ? 'Blocked' : 'Failed',
          error: charRes.error,
        })
      }

      const weaponRes = await fetcher.fetch('https://wuwa.akademiya.app/en/weapons')
      if (weaponRes.success) {
        akademiyaRawWeapons = akademiyaParser.parseWeapons(weaponRes.data)
        saveSourceCache(userDataPath, 'akademiya-weapons', akademiyaRawWeapons)
      }
    } catch (err) {
      sourceReports.push({ name: 'WuWa Akademiya', status: 'Failed', error: err.message })
    }
  } else {
    // Attempt reading from cached raw source
    akademiyaRawChars = loadSourceCache(userDataPath, 'akademiya-characters') || []
    akademiyaRawWeapons = loadSourceCache(userDataPath, 'akademiya-weapons') || []
    sourceReports.push({ name: 'WuWa Akademiya', status: 'Cached', count: akademiyaRawChars.length })
  }

  // 2. Ingest ArabWuWa (Secondary)
  let arabwuwaRawChars = []
  let arabwuwaRawWeapons = []

  if (fixtures?.arabwuwaCharactersJson) {
    arabwuwaRawChars = arabwuwaParser.parseCharacters(fixtures.arabwuwaCharactersJson)
    arabwuwaRawWeapons = fixtures.arabwuwaWeaponsJson
      ? arabwuwaParser.parseWeapons(fixtures.arabwuwaWeaponsJson)
      : []
    sourceReports.push({ name: 'ArabWuWa', status: 'Success (Fixture)', count: arabwuwaRawChars.length })
  } else if (!offlineOnly) {
    try {
      const charRes = await fetcher.fetch('https://arabwuwa.com/data/characters.json')
      if (charRes.success) {
        arabwuwaRawChars = arabwuwaParser.parseCharacters(charRes.data)
        saveSourceCache(userDataPath, 'arabwuwa-characters', arabwuwaRawChars)
        sourceReports.push({ name: 'ArabWuWa', status: 'Success', count: arabwuwaRawChars.length })
      } else {
        sourceReports.push({
          name: 'ArabWuWa',
          status: charRes.blocked ? 'Blocked' : 'Failed',
          error: charRes.error,
        })
      }

      const weaponRes = await fetcher.fetch('https://arabwuwa.com/data/weapons.json')
      if (weaponRes.success) {
        arabwuwaRawWeapons = arabwuwaParser.parseWeapons(weaponRes.data)
        saveSourceCache(userDataPath, 'arabwuwa-weapons', arabwuwaRawWeapons)
      }
    } catch (err) {
      sourceReports.push({ name: 'ArabWuWa', status: 'Failed', error: err.message })
    }
  } else {
    arabwuwaRawChars = loadSourceCache(userDataPath, 'arabwuwa-characters') || []
    arabwuwaRawWeapons = loadSourceCache(userDataPath, 'arabwuwa-weapons') || []
    sourceReports.push({ name: 'ArabWuWa', status: 'Cached', count: arabwuwaRawChars.length })
  }

  // 3. Ingest local reference: wuwa-ids
  let wuwaIdsChars = []
  let wuwaIdsWeapons = []
  try {
    const rootDir = process.cwd()
    const charMdPath = path.join(rootDir, 'data/sources/wuwa-ids/characters.md')
    const weaponMdPath = path.join(rootDir, 'data/sources/wuwa-ids/weapons.md')

    if (fs.existsSync(charMdPath)) {
      wuwaIdsChars = wuwaIdsParser.parseMarkdownTable(fs.readFileSync(charMdPath, 'utf8'))
    }
    if (fs.existsSync(weaponMdPath)) {
      wuwaIdsWeapons = wuwaIdsParser.parseMarkdownTable(fs.readFileSync(weaponMdPath, 'utf8'))
    }
    sourceReports.push({ name: 'yuhkix/wuwa-ids', status: 'Success (Local Reference)', count: wuwaIdsChars.length })
  } catch (err) {
    sourceReports.push({ name: 'yuhkix/wuwa-ids', status: 'Failed', error: err.message })
  }

  // 4. Normalization
  const seedCharactersMap = (seedSnapshot?.data?.characters || []).reduce((acc, c) => {
    acc[c.id] = c
    return acc
  }, {})

  const normAkademiyaChars = normalizeCharacters(akademiyaRawChars, seedCharactersMap, 'Akademiya', 'https://wuwa.akademiya.app/en/characters')
  const normArabwuwaChars = normalizeCharacters(arabwuwaRawChars, seedCharactersMap, 'ArabWuWa', 'https://arabwuwa.com/data/characters.json')

  const normAkademiyaWeapons = normalizeWeapons(akademiyaRawWeapons, 'Akademiya', 'https://wuwa.akademiya.app/en/weapons')
  const normArabwuwaWeapons = normalizeWeapons(arabwuwaRawWeapons, 'ArabWuWa', 'https://arabwuwa.com/data/weapons.json')

  // 5. Merge Datasets
  const merged = mergeDatasets({
    akademiyaCharacters: normAkademiyaChars,
    arabwuwaCharacters: normArabwuwaChars,
    akademiyaWeapons: normAkademiyaWeapons,
    arabwuwaWeapons: normArabwuwaWeapons,
    wuwaIdsCharacters: wuwaIdsChars,
    wuwaIdsWeapons: wuwaIdsWeapons,
    seedMap: seedCharactersMap,
  })

  // Ensure established seed characters are never lost if external scrape returns a subset
  for (const seedChar of (seedSnapshot?.data?.characters || [])) {
    if (!merged.characters.some((c) => c.id === seedChar.id)) {
      merged.characters.push(seedChar)
    }
  }

  // 6. Compute Diff Report
  const newCharacters = []
  const updatedCharacters = []
  for (const char of merged.characters) {
    if (!prevCharMap.has(char.id)) {
      newCharacters.push(char.name)
    } else {
      const prev = prevCharMap.get(char.id)
      if (prev.rarity !== char.rarity || prev.weaponType !== char.weaponType || prev.element !== char.element) {
        updatedCharacters.push(char.name)
      }
    }
  }

  const newWeapons = []
  for (const weapon of merged.weapons) {
    if (!prevWeaponMap.has(weapon.id)) {
      newWeapons.push(weapon.name)
    }
  }

  // 7. Atomic Writes
  const unifiedPayload = {
    version: '1.1.0-synced',
    updatedAt: timestamp,
    entities: {
      characters: merged.characters.length,
      weapons: merged.weapons.length,
      conflicts: merged.conflicts.length,
    },
    characters: merged.characters,
    weapons: merged.weapons,
  }

  saveUnifiedDataset(userDataPath, unifiedPayload)
  saveConflicts(userDataPath, merged.conflicts)

  return {
    success: true,
    timestamp,
    sources: sourceReports,
    summary: {
      totalCharacters: merged.characters.length,
      totalWeapons: merged.weapons.length,
      totalConflicts: merged.conflicts.length,
    },
    diff: {
      newCharacters,
      updatedCharacters,
      newWeapons,
      removedCharacters: [], // Only reported if valid authoritative deletion
    },
  }
}

module.exports = {
  runSyncPipeline,
}
