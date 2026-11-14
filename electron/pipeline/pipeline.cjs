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
 * Validates a newly synchronized candidate dataset before saving to disk.
 * Enforces non-empty collections and guards against unexpected data drops (>10%).
 * @param {{ characters: any[], weapons: any[] }} prev
 * @param {{ characters: any[], weapons: any[] }} next
 * @returns {{ valid: boolean, reason?: string }}
 */
function validateCandidate(prev, next) {
  if (!next || !Array.isArray(next.characters) || !Array.isArray(next.weapons)) {
    return { valid: false, reason: 'Invalid candidate structure: characters and weapons must be arrays' }
  }
  if (next.characters.length === 0 && prev.characters.length > 0) {
    return { valid: false, reason: 'Candidate rejected: characters collection is empty' }
  }
  if (next.weapons.length === 0 && prev.weapons.length > 0) {
    return { valid: false, reason: 'Candidate rejected: weapons collection is empty' }
  }
  // Guard against catastrophic data loss (>10% drop in verified resonators)
  if (prev.characters.length > 0 && next.characters.length < prev.characters.length * 0.9) {
    return {
      valid: false,
      reason: `Candidate rejected: character count dropped from ${prev.characters.length} to ${next.characters.length} (>10% drop)`,
    }
  }
  return { valid: true }
}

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

  // Load existing normalized dataset to compute diffs and carry forward unchanged collections
  const previousState = loadUnifiedDataset(userDataPath, seedSnapshot)
  const prevChars = previousState.data?.characters || []
  const prevWeapons = previousState.data?.weapons || []
  const prevEchoes = previousState.data?.echoes || []
  const prevBosses = previousState.data?.bosses || []

  const prevCharMap = new Map(prevChars.map((c) => [c.id, c]))
  const prevWeaponMap = new Map(prevWeapons.map((w) => [w.id, w]))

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
    if (fixtures.akademiyaWeaponsHtml) {
      sourceReports.push({ name: 'WuWa Akademiya Weapons', status: 'Success (Fixture)', count: akademiyaRawWeapons.length })
    }
  } else if (!offlineOnly) {
    try {
      const charRes = await fetcher.fetch('https://wuwa.akademiya.app/en/characters')
      if (charRes.success) {
        akademiyaRawChars = akademiyaParser.parseCharacters(charRes.data)
        saveSourceCache(userDataPath, 'akademiya-characters', akademiyaRawChars)
        sourceReports.push({ name: 'WuWa Akademiya', status: 'Success', count: akademiyaRawChars.length })
      } else {
        const cached = loadSourceCache(userDataPath, 'akademiya-characters')
        if (cached && cached.length > 0) {
          akademiyaRawChars = cached
          sourceReports.push({ name: 'WuWa Akademiya', status: 'Cached (Network Failed)', count: cached.length })
        } else {
          sourceReports.push({
            name: 'WuWa Akademiya',
            status: charRes.blocked ? 'Blocked' : 'Failed',
            error: charRes.error,
          })
        }
      }

      const weaponRes = await fetcher.fetch('https://wuwa.akademiya.app/en/weapons')
      if (weaponRes.success) {
        akademiyaRawWeapons = akademiyaParser.parseWeapons(weaponRes.data)
        saveSourceCache(userDataPath, 'akademiya-weapons', akademiyaRawWeapons)
        sourceReports.push({ name: 'WuWa Akademiya Weapons', status: 'Success', count: akademiyaRawWeapons.length })
      } else {
        const cachedWeapons = loadSourceCache(userDataPath, 'akademiya-weapons')
        if (cachedWeapons && cachedWeapons.length > 0) {
          akademiyaRawWeapons = cachedWeapons
          sourceReports.push({ name: 'WuWa Akademiya Weapons', status: 'Cached (Network Failed)', count: cachedWeapons.length })
        } else {
          sourceReports.push({
            name: 'WuWa Akademiya Weapons',
            status: weaponRes.blocked ? 'Blocked' : 'Failed',
            error: weaponRes.error,
          })
        }
      }
    } catch (err) {
      sourceReports.push({ name: 'WuWa Akademiya', status: 'Failed', error: err.message })
    }
  } else {
    // Reading from cached raw source in offline mode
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
    if (fixtures.arabwuwaWeaponsJson) {
      sourceReports.push({ name: 'ArabWuWa Weapons', status: 'Success (Fixture)', count: arabwuwaRawWeapons.length })
    }
  } else if (!offlineOnly) {
    try {
      const charRes = await fetcher.fetch('https://arabwuwa.com/data/characters.json')
      if (charRes.success) {
        arabwuwaRawChars = arabwuwaParser.parseCharacters(charRes.data)
        saveSourceCache(userDataPath, 'arabwuwa-characters', arabwuwaRawChars)
        sourceReports.push({ name: 'ArabWuWa', status: 'Success', count: arabwuwaRawChars.length })
      } else {
        const cached = loadSourceCache(userDataPath, 'arabwuwa-characters')
        if (cached && cached.length > 0) {
          arabwuwaRawChars = cached
          sourceReports.push({ name: 'ArabWuWa', status: 'Cached (Network Failed)', count: cached.length })
        } else {
          sourceReports.push({
            name: 'ArabWuWa',
            status: charRes.blocked ? 'Blocked' : 'Failed',
            error: charRes.error,
          })
        }
      }

      const weaponRes = await fetcher.fetch('https://arabwuwa.com/data/weapons.json')
      if (weaponRes.success) {
        arabwuwaRawWeapons = arabwuwaParser.parseWeapons(weaponRes.data)
        saveSourceCache(userDataPath, 'arabwuwa-weapons', arabwuwaRawWeapons)
        sourceReports.push({ name: 'ArabWuWa Weapons', status: 'Success', count: arabwuwaRawWeapons.length })
      } else {
        const cachedWeapons = loadSourceCache(userDataPath, 'arabwuwa-weapons')
        if (cachedWeapons && cachedWeapons.length > 0) {
          arabwuwaRawWeapons = cachedWeapons
          sourceReports.push({ name: 'ArabWuWa Weapons', status: 'Cached (Network Failed)', count: cachedWeapons.length })
        } else {
          sourceReports.push({
            name: 'ArabWuWa Weapons',
            status: weaponRes.blocked ? 'Blocked' : 'Failed',
            error: weaponRes.error,
          })
        }
      }
    } catch (err) {
      sourceReports.push({ name: 'ArabWuWa', status: 'Failed', error: err.message })
    }
  } else {
    arabwuwaRawChars = loadSourceCache(userDataPath, 'arabwuwa-characters') || []
    arabwuwaRawWeapons = loadSourceCache(userDataPath, 'arabwuwa-weapons') || []
    sourceReports.push({ name: 'ArabWuWa', status: 'Cached', count: arabwuwaRawChars.length })
  }

  // 3. Ingest local reference: wuwa-ids (B-09)
  let wuwaIdsChars = []
  let wuwaIdsWeapons = []
  try {
    const candidates = [
      path.join(__dirname, '../sources/wuwa-ids'),
      path.join(__dirname, '../../data/sources/wuwa-ids'),
      path.join(process.resourcesPath || '', 'sources/wuwa-ids'),
      path.join(process.cwd(), 'electron/sources/wuwa-ids'),
      path.join(process.cwd(), 'data/sources/wuwa-ids'),
    ]
    const resolvedDir = candidates.find((dir) => fs.existsSync(dir))

    if (resolvedDir) {
      const charMdPath = path.join(resolvedDir, 'characters.md')
      const weaponMdPath = path.join(resolvedDir, 'weapons.md')
      if (fs.existsSync(charMdPath)) {
        wuwaIdsChars = wuwaIdsParser.parseMarkdownTable(fs.readFileSync(charMdPath, 'utf8'))
      }
      if (fs.existsSync(weaponMdPath)) {
        wuwaIdsWeapons = wuwaIdsParser.parseMarkdownTable(fs.readFileSync(weaponMdPath, 'utf8'))
      }
    }

    if (wuwaIdsChars.length > 0) {
      sourceReports.push({ name: 'yuhkix/wuwa-ids', status: 'Success (Local Reference)', count: wuwaIdsChars.length })
    } else {
      sourceReports.push({ name: 'yuhkix/wuwa-ids', status: 'Failed', error: '0 rows parsed from reference tables' })
    }
  } catch (err) {
    sourceReports.push({ name: 'yuhkix/wuwa-ids', status: 'Failed', error: err.message })
  }

  // 4. Normalization with Alias Mapping (B-04)
  const seedCharactersMap = (seedSnapshot?.data?.characters || []).reduce((acc, c) => {
    acc[c.id] = c
    return acc
  }, {})

  // Build Kuro rawId alias map ONLY from matching wuwa-ids names against seed names
  const aliasMap = {}
  const seedByName = new Map((seedSnapshot?.data?.characters || []).map((c) => [c.name.toLowerCase(), c.id]))
  for (const raw of wuwaIdsChars) {
    const matchedSeedId = seedByName.get(raw.name.toLowerCase())
    if (matchedSeedId) {
      aliasMap[raw.rawId] = matchedSeedId
    }
  }

  const normAkademiyaChars = normalizeCharacters(
    akademiyaRawChars,
    seedCharactersMap,
    'Akademiya',
    'https://wuwa.akademiya.app/en/characters',
    aliasMap
  )
  const normArabwuwaChars = normalizeCharacters(
    arabwuwaRawChars,
    seedCharactersMap,
    'ArabWuWa',
    'https://arabwuwa.com/data/characters.json',
    aliasMap
  )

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

  // 6. Carry Forward & Candidate Validation (B-05, B-06)
  const candidateWeapons = merged.weapons.length > 0 ? merged.weapons : prevWeapons
  const candidate = {
    characters: merged.characters,
    weapons: candidateWeapons,
  }

  const validation = validateCandidate({ characters: prevChars, weapons: prevWeapons }, candidate)
  if (!validation.valid) {
    console.warn('[Data Pipeline] Candidate rejected:', validation.reason)
    return {
      success: false,
      reason: validation.reason,
      sources: sourceReports,
    }
  }

  // 7. Compute Diff Report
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
  for (const weapon of candidateWeapons) {
    if (!prevWeaponMap.has(weapon.id)) {
      newWeapons.push(weapon.name)
    }
  }

  // 8. Atomic Writes
  const unifiedPayload = {
    version: '1.1.0-synced',
    updatedAt: timestamp,
    entities: {
      characters: merged.characters.length,
      weapons: candidateWeapons.length,
      echoes: prevEchoes.length,
      bosses: prevBosses.length,
      conflicts: merged.conflicts.length,
    },
    characters: merged.characters,
    weapons: candidateWeapons,
    echoes: prevEchoes,
    bosses: prevBosses,
  }

  saveUnifiedDataset(userDataPath, unifiedPayload)
  saveConflicts(userDataPath, merged.conflicts)

  return {
    success: true,
    timestamp,
    sources: sourceReports,
    summary: {
      totalCharacters: merged.characters.length,
      totalWeapons: candidateWeapons.length,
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

module.exports = {
  runSyncPipeline,
}
