const fs = require('fs')
const path = require('path')
const { PoliteFetcher } = require('./fetcher.cjs')
const akademiyaParser = require('./parsers/akademiyaParser.cjs')
const arabwuwaParser = require('./parsers/arabwuwaParser.cjs')
const game8Parser = require('./parsers/game8Parser.cjs')
const wuwaIdsParser = require('./parsers/wuwaIdsParser.cjs')
const { normalizeCharacters, normalizeWeapons, normalizeBosses } = require('./normalizer.cjs')
const { mergeDatasets } = require('./mergeEngine.cjs')
const {
  saveSourceCache,
  loadSourceCache,
  saveUnifiedDataset,
  loadUnifiedDataset,
  saveConflicts,
} = require('./atomicStorage.cjs')
const DEFAULT_ASSET_TIMEOUT_MS = 5000
const SOURCE_DEADLINE_MS = 12000

function withDeadline(promise, timeoutMs) {
  let timeoutId
  const timeout = new Promise((resolve) => {
    timeoutId = setTimeout(() => resolve([]), timeoutMs)
  })
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timeoutId))
}

function getAssetExtension(imageUrl) {
  try {
    const extension = path.extname(new URL(imageUrl).pathname).toLowerCase()
    return /^\.(png|jpe?g|webp|gif|svg)$/.test(extension) ? extension : '.img'
  } catch {
    return '.img'
  }
}

async function cacheRemoteAssets(
  fetcher,
  userDataPath,
  rawRecords,
  normalizedRecords,
  kind,
  concurrency = 6,
  timeoutMs = DEFAULT_ASSET_TIMEOUT_MS
) {
  const normalizedByName = new Map(
    normalizedRecords.map((record) => [record.name.toLowerCase(), record])
  )

  const pending = []
  for (const rawRecord of rawRecords) {
    const normalized = normalizedByName.get(String(rawRecord?.name || '').toLowerCase())
    const imageUrl = rawRecord?.imageUrl || rawRecord?.iconUrl || normalized?.remoteImageUrl || normalized?.imageUrl
    if (!imageUrl || !/^https:\/\//i.test(imageUrl)) continue

    if (!normalized) continue

    normalized.remoteImageUrl = imageUrl
    const extension = getAssetExtension(imageUrl)
    const filename = `${normalized.id}${extension}`
    const destination = path.join(userDataPath, 'assets', kind, filename)
    if (fs.existsSync(destination) && fs.statSync(destination).size > 0) {
      normalized.imageUrl = `resonance-asset://${kind}/${encodeURIComponent(filename)}`
      continue
    }
    if (fs.existsSync(destination)) fs.rmSync(destination, { force: true })
    pending.push({ imageUrl, destination, filename, normalized })
  }

  let nextIndex = 0
  const worker = async () => {
    while (nextIndex < pending.length) {
      const current = pending[nextIndex]
      nextIndex += 1
      try {
        let timeoutId
        const timeout = new Promise((resolve) => {
          timeoutId = setTimeout(() => resolve({ success: false, error: 'Asset download timed out' }), timeoutMs)
        })
        const result = await Promise.race([fetcher.downloadImage(current.imageUrl, current.destination), timeout])
        clearTimeout(timeoutId)
        if (result.success && fs.existsSync(current.destination) && fs.statSync(current.destination).size > 0) {
          current.normalized.imageUrl = `resonance-asset://${kind}/${encodeURIComponent(current.filename)}`
        }
      } catch (error) {
        console.warn(`[Data Pipeline] Could not cache ${kind} asset:`, error.message)
      }
    }
  }

  const workerCount = Math.min(Math.max(1, concurrency), pending.length)
  await Promise.all(Array.from({ length: workerCount }, () => worker()))
}

async function cacheDatasetAssets(fetcher, userDataPath, payload, assetGroups, onAssetsUpdated) {
  try {
    await Promise.all(assetGroups.map((group) =>
      cacheRemoteAssets(fetcher, userDataPath, group.rawRecords, group.normalizedRecords, group.kind)
    ))

    const cachedImages = new Map()
    for (const group of assetGroups) {
      for (const record of group.normalizedRecords) {
        if (record.imageUrl?.startsWith('resonance-asset://')) {
          cachedImages.set(record.id, {
            imageUrl: record.imageUrl,
            remoteImageUrl: record.remoteImageUrl,
          })
        }
      }
    }

    const updatedPayload = {
      ...payload,
      characters: payload.characters.map((record) => ({
        ...record,
        ...(cachedImages.get(record.id) || {}),
      })),
      weapons: payload.weapons.map((record) => ({
        ...record,
        ...(cachedImages.get(record.id) || {}),
      })),
      bosses: payload.bosses.map((record) => ({
        ...record,
        ...(cachedImages.get(record.id) || {}),
      })),
    }
    const saved = saveUnifiedDataset(userDataPath, updatedPayload)
    if (saved.success) onAssetsUpdated?.()
  } catch (error) {
    console.warn('[Data Pipeline] Background asset caching failed:', error.message)
  }
}
function keepOnlyExistingBundledImages(records, bundledRoots = []) {
  const roots = Array.isArray(bundledRoots) && bundledRoots.length > 0
    ? bundledRoots
    : [
        path.resolve(__dirname, '../../dist'),
        path.resolve(__dirname, '../../public'),
        ...(typeof process !== 'undefined' && process.resourcesPath ? [process.resourcesPath] : []),
      ]

  for (const record of records) {
    if (!record || !record.imageUrl || !record.imageUrl.startsWith('/images/')) continue
    const relativePath = record.imageUrl.slice(1)
    if (!roots.some((root) => fs.existsSync(path.join(root, relativePath)))) {
      delete record.imageUrl
    }
  }
}

/**
 * Validates a newly synchronized candidate dataset before saving to disk.
 * Enforces non-empty collections and guards against unexpected data drops (>10%).
 * @param {{ characters: any[], weapons: any[], bosses: any[] }} prev
 * @param {{ characters: any[], weapons: any[], bosses: any[] }} next
 * @returns {{ valid: boolean, reason?: string }}
 */
function validateCandidate(prev, next) {
  const previousCharacters = Array.isArray(prev?.characters) ? prev.characters : []
  const previousWeapons = Array.isArray(prev?.weapons) ? prev.weapons : []
  const previousBosses = Array.isArray(prev?.bosses) ? prev.bosses : []
  if (
    !next ||
    !Array.isArray(next.characters) ||
    !Array.isArray(next.weapons) ||
    !Array.isArray(next.bosses)
  ) {
    return {
      valid: false,
      reason: 'Invalid candidate structure: characters, weapons, and bosses must be arrays',
    }
  }
  if (next.characters.length === 0 && previousCharacters.length > 0) {
    return { valid: false, reason: 'Candidate rejected: characters collection is empty' }
  }
  if (next.weapons.length === 0 && previousWeapons.length > 0) {
    return { valid: false, reason: 'Candidate rejected: weapons collection is empty' }
  }
  if (next.bosses.length === 0 && previousBosses.length > 0) {
    return { valid: false, reason: 'Candidate rejected: bosses collection is empty' }
  }
  // Guard against catastrophic data loss (>10% drop in verified resonators)
  if (previousCharacters.length > 0 && next.characters.length < previousCharacters.length * 0.9) {
    return {
      valid: false,
      reason: `Candidate rejected: character count dropped from ${previousCharacters.length} to ${next.characters.length} (>10% drop)`,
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
  fetcher: providedFetcher = null,
  onAssetsUpdated = null,
  bundledRoots = [],
}) {
  const fetcher = providedFetcher || new PoliteFetcher({ delayMs: 1000 })
  const sourceReports = []
  const timestamp = new Date().toISOString()
  const networkSourcesPromise = !offlineOnly && !fixtures
    ? withDeadline(
      Promise.allSettled([
        Promise.all([
          fetcher.fetch('https://wuwa.akademiya.app/en/characters'),
          fetcher.fetch('https://wuwa.akademiya.app/en/weapons'),
          fetcher.fetch('https://wuwa.akademiya.app/enemies'),
        ]),
        Promise.all([
          fetcher.fetch('https://arabwuwa.com/data/characters.json'),
          fetcher.fetch('https://arabwuwa.com/data/weapons.json'),
        ]),
        fetcher.fetchGame8(),
        fetcher.fetchWuWaIds(),
      ]),
      SOURCE_DEADLINE_MS
    )
    : null
  const getNetworkResult = (results, index, label) => {
    const result = results?.[index]
    return result?.status === 'fulfilled'
      ? result.value
      : { success: false, error: result?.reason?.message || `${label} request failed` }
  }

  // Load existing normalized dataset to compute diffs and carry forward unchanged collections
  const previousState = loadUnifiedDataset(userDataPath, seedSnapshot)
  const prevChars = previousState.data?.characters || []
  const prevWeapons = previousState.data?.weapons || []
  const prevEchoes = previousState.data?.echoes || []
  const prevBosses = previousState.data?.bosses || []
  const seedData = seedSnapshot?.data || {}

  const prevCharMap = new Map(prevChars.map((c) => [c.id, c]))
  const prevWeaponMap = new Map(prevWeapons.map((w) => [w.id, w]))

  // 1. Ingest WuWa Akademiya (Primary)
  let akademiyaRawChars = []
  let akademiyaRawWeapons = []
  let akademiyaRawBosses = []
  let _akademiyaRawEquip = []

  if (fixtures?.akademiyaCharactersHtml) {
    akademiyaRawChars = akademiyaParser.parseCharacters(fixtures.akademiyaCharactersHtml)
    akademiyaRawWeapons = fixtures.akademiyaWeaponsHtml
      ? akademiyaParser.parseWeapons(fixtures.akademiyaWeaponsHtml)
      : []
    akademiyaRawBosses = fixtures.akademiyaBossesHtml
      ? akademiyaParser.parseBosses(fixtures.akademiyaBossesHtml)
      : []
    _akademiyaRawEquip = fixtures.akademiyaEquipmentsHtml
      ? akademiyaParser.parseEquipments(fixtures.akademiyaEquipmentsHtml)
      : []
    sourceReports.push({ name: 'WuWa Akademiya', status: 'Success (Fixture)', count: akademiyaRawChars.length })
    if (fixtures.akademiyaWeaponsHtml) {
      sourceReports.push({ name: 'WuWa Akademiya Weapons', status: 'Success (Fixture)', count: akademiyaRawWeapons.length })
    }
    if (fixtures.akademiyaBossesHtml) {
      sourceReports.push({ name: 'WuWa Akademiya Bosses', status: 'Success (Fixture)', count: akademiyaRawBosses.length })
    }
  } else if (!offlineOnly) {
    try {
      const networkResults = networkSourcesPromise ? await networkSourcesPromise : []
      const akademiyaResults = getNetworkResult(networkResults, 0, 'WuWa Akademiya')
      const charRes = akademiyaResults?.[0] || { success: false, error: 'WuWa Akademiya request failed' }
      const weaponRes = akademiyaResults?.[1] || { success: false, error: 'WuWa Akademiya request failed' }
      const bossRes = akademiyaResults?.[2] || { success: false, error: 'WuWa Akademiya request failed' }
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

      if (bossRes.success) {
        akademiyaRawBosses = akademiyaParser.parseBosses(bossRes.data)
        saveSourceCache(userDataPath, 'akademiya-bosses', akademiyaRawBosses)
        sourceReports.push({ name: 'WuWa Akademiya Bosses', status: 'Success', count: akademiyaRawBosses.length })
      } else {
        const cachedBosses = loadSourceCache(userDataPath, 'akademiya-bosses')
        if (cachedBosses && cachedBosses.length > 0) {
          akademiyaRawBosses = cachedBosses
          sourceReports.push({ name: 'WuWa Akademiya Bosses', status: 'Cached (Network Failed)', count: cachedBosses.length })
        } else {
          sourceReports.push({
            name: 'WuWa Akademiya Bosses',
            status: bossRes.blocked ? 'Blocked' : 'Failed',
            error: bossRes.error,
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
    akademiyaRawBosses = loadSourceCache(userDataPath, 'akademiya-bosses') || []
    sourceReports.push({ name: 'WuWa Akademiya', status: 'Cached', count: akademiyaRawChars.length })
  }

  // 2. Ingest ArabWuWa (Secondary)
  let arabwuwaRawChars = []
  let arabwuwaRawWeapons = []
  let game8RawChars = []
  let game8RawWeapons = []
  let game8RawBosses = []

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
      const networkResults = networkSourcesPromise ? await networkSourcesPromise : []
      const arabwuwaResults = getNetworkResult(networkResults, 1, 'ArabWuWa')
      const charRes = arabwuwaResults?.[0] || { success: false, error: 'ArabWuWa request failed' }
      const weaponRes = arabwuwaResults?.[1] || { success: false, error: 'ArabWuWa request failed' }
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

  // 3. Ingest Game8 as an additional independent source
  if (fixtures?.game8CharactersHtml || fixtures?.game8WeaponsHtml || fixtures?.game8BossesHtml) {
    game8RawChars = fixtures.game8CharactersHtml ? game8Parser.parseCharacters(fixtures.game8CharactersHtml) : []
    game8RawWeapons = fixtures.game8WeaponsHtml ? game8Parser.parseWeapons(fixtures.game8WeaponsHtml) : []
    game8RawBosses = fixtures.game8BossesHtml ? game8Parser.parseBosses(fixtures.game8BossesHtml) : []
    sourceReports.push({ name: 'Game8', status: 'Success (Fixture)', count: game8RawChars.length })
  } else if (!offlineOnly) {
    const networkResults = networkSourcesPromise ? await networkSourcesPromise : []
    const game8 = getNetworkResult(networkResults, 2, 'Game8')
    if (!game8.characters) {
      game8.characters = { success: false, error: 'Game8 request failed' }
      game8.weapons = { success: false, error: 'Game8 request failed' }
      game8.bosses = { success: false, error: 'Game8 request failed' }
    }
    const pages = [
      ['characters', game8.characters, 'game8-characters'],
      ['weapons', game8.weapons, 'game8-weapons'],
      ['bosses', game8.bosses, 'game8-bosses'],
    ]
    for (const [kind, result, cacheKey] of pages) {
      if (result.success) {
        saveSourceCache(userDataPath, cacheKey, result.data)
        let parsedCount = 0
        if (kind === 'characters') {
          game8RawChars = game8Parser.parseCharacters(result.data)
          parsedCount = game8RawChars.length
        }
        if (kind === 'weapons') {
          game8RawWeapons = game8Parser.parseWeapons(result.data)
          parsedCount = game8RawWeapons.length
        }
        if (kind === 'bosses') {
          game8RawBosses = game8Parser.parseBosses(result.data)
          parsedCount = game8RawBosses.length
        }
        sourceReports.push({ name: `Game8 ${kind}`, status: 'Success', count: parsedCount })
      } else {
        const cached = loadSourceCache(userDataPath, cacheKey)
        if (typeof cached === 'string') {
          if (kind === 'characters') game8RawChars = game8Parser.parseCharacters(cached)
          if (kind === 'weapons') game8RawWeapons = game8Parser.parseWeapons(cached)
          if (kind === 'bosses') game8RawBosses = game8Parser.parseBosses(cached)
          sourceReports.push({ name: `Game8 ${kind}`, status: 'Cached (Network Failed)' })
        } else {
          sourceReports.push({ name: `Game8 ${kind}`, status: result.blocked ? 'Blocked' : 'Failed', error: result.error })
        }
      }
    }
  } else {
    const cachedChars = loadSourceCache(userDataPath, 'game8-characters')
    const cachedWeapons = loadSourceCache(userDataPath, 'game8-weapons')
    const cachedBosses = loadSourceCache(userDataPath, 'game8-bosses')
    if (typeof cachedChars === 'string') game8RawChars = game8Parser.parseCharacters(cachedChars)
    if (typeof cachedWeapons === 'string') game8RawWeapons = game8Parser.parseWeapons(cachedWeapons)
    if (typeof cachedBosses === 'string') game8RawBosses = game8Parser.parseBosses(cachedBosses)
    sourceReports.push({ name: 'Game8', status: 'Cached', count: game8RawChars.length })
  }

  // 4. Ingest live reference: wuwa-ids, with cached and bundled fallbacks (B-09)
  let wuwaIdsChars = []
  let wuwaIdsWeapons = []
  try {
    let charMarkdown = null
    let weaponMarkdown = null
    if (!offlineOnly) {
      const networkResults = networkSourcesPromise ? await networkSourcesPromise : []
      const latest = getNetworkResult(networkResults, 3, 'yuhkix/wuwa-ids')
      if (!latest.characters) {
        latest.characters = { success: false, error: 'yuhkix/wuwa-ids request failed' }
        latest.weapons = { success: false, error: 'yuhkix/wuwa-ids request failed' }
      }
      if (latest.characters.success) {
        charMarkdown = latest.characters.data
        saveSourceCache(userDataPath, 'wuwa-ids-characters', charMarkdown)
      }
      if (latest.weapons.success) {
        weaponMarkdown = latest.weapons.data
        saveSourceCache(userDataPath, 'wuwa-ids-weapons', weaponMarkdown)
      }
    }

    charMarkdown = charMarkdown || loadSourceCache(userDataPath, 'wuwa-ids-characters')
    weaponMarkdown = weaponMarkdown || loadSourceCache(userDataPath, 'wuwa-ids-weapons')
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
      if (!charMarkdown && fs.existsSync(charMdPath)) charMarkdown = fs.readFileSync(charMdPath, 'utf8')
      if (!weaponMarkdown && fs.existsSync(weaponMdPath)) weaponMarkdown = fs.readFileSync(weaponMdPath, 'utf8')
    }

    wuwaIdsChars = wuwaIdsParser.parseMarkdownTable(charMarkdown)
    wuwaIdsWeapons = wuwaIdsParser.parseMarkdownTable(weaponMarkdown)
    if (wuwaIdsChars.length > 0) {
      sourceReports.push({
        name: 'yuhkix/wuwa-ids',
        status: charMarkdown && !offlineOnly ? 'Success (Live Reference)' : 'Success (Cached/Bundled Reference)',
        count: wuwaIdsChars.length,
      })
    } else {
      sourceReports.push({ name: 'yuhkix/wuwa-ids', status: 'Failed', error: '0 rows parsed from reference tables' })
    }
  } catch (err) {
    sourceReports.push({ name: 'yuhkix/wuwa-ids', status: 'Failed', error: err.message })
  }

  // 5. Normalization with Alias Mapping (B-04)
  const seedCharactersMap = (seedSnapshot?.data?.characters || []).reduce((acc, c) => {
    acc[c.id] = c
    return acc
  }, {})

  // Build Kuro rawId alias map ONLY from matching wuwa-ids names against seed names
  const aliasMap = {}
  const normalizeReferenceName = (name) =>
    String(name || '')
      .trim()
      .replace(/^\+/, '')
      .replace(/\s+/g, ' ')
      .toLowerCase()
  const seedByName = new Map(
    (seedSnapshot?.data?.characters || []).map((c) => [normalizeReferenceName(c.name), c.id])
  )
  for (const raw of wuwaIdsChars) {
    const matchedSeedId = seedByName.get(normalizeReferenceName(raw.name))
    if (matchedSeedId) aliasMap[raw.rawId] = matchedSeedId
    aliasMap[normalizeReferenceName(raw.name)] = matchedSeedId || normalizeReferenceName(raw.name).replace(/[^a-z0-9]+/g, '-')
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
  const normAkademiyaBosses = normalizeBosses(
    akademiyaRawBosses,
    'WuWa Akademiya',
    'https://wuwa.akademiya.app/enemies'
  )
  const normGame8Chars = normalizeCharacters(
    game8RawChars,
    seedCharactersMap,
    'Game8',
    'https://game8.co/games/Wuthering-Waves',
    aliasMap
  )
  const normGame8Weapons = normalizeWeapons(game8RawWeapons, 'Game8', 'https://game8.co/games/Wuthering-Waves')
  const normGame8Bosses = normalizeBosses(game8RawBosses, 'Game8', 'https://game8.co/games/Wuthering-Waves')

  const normAkademiyaWeapons = normalizeWeapons(akademiyaRawWeapons, 'Akademiya', 'https://wuwa.akademiya.app/en/weapons')
  const normArabwuwaWeapons = normalizeWeapons(arabwuwaRawWeapons, 'ArabWuWa', 'https://arabwuwa.com/data/weapons.json')

  keepOnlyExistingBundledImages(normAkademiyaChars, bundledRoots)
  keepOnlyExistingBundledImages(normArabwuwaChars, bundledRoots)
  keepOnlyExistingBundledImages(normAkademiyaWeapons, bundledRoots)
  keepOnlyExistingBundledImages(normArabwuwaWeapons, bundledRoots)
  keepOnlyExistingBundledImages(normAkademiyaBosses, bundledRoots)
  keepOnlyExistingBundledImages(normGame8Chars, bundledRoots)
  keepOnlyExistingBundledImages(normGame8Weapons, bundledRoots)
  keepOnlyExistingBundledImages(normGame8Bosses, bundledRoots)

  // 6. Merge Datasets
  const merged = mergeDatasets({
    akademiyaCharacters: normAkademiyaChars,
    arabwuwaCharacters: normArabwuwaChars,
    akademiyaWeapons: normAkademiyaWeapons,
    arabwuwaWeapons: normArabwuwaWeapons,
    akademiyaBosses: normAkademiyaBosses,
    game8Characters: normGame8Chars,
    game8Weapons: normGame8Weapons,
    game8Bosses: normGame8Bosses,
    wuwaIdsCharacters: wuwaIdsChars,
    wuwaIdsWeapons: wuwaIdsWeapons,
    seedMap: seedCharactersMap,
    seedWeapons: seedData.weapons || [],
    previousWeapons: prevWeapons,
    seedBosses: seedData.bosses || [],
    previousBosses: prevBosses,
    seedEchoes: seedData.echoes || [],
    previousEchoes: prevEchoes,
  })

  // Ensure established seed characters are never lost if external scrape returns a subset
  for (const seedChar of (seedSnapshot?.data?.characters || [])) {
    if (!merged.characters.some((c) => c.id === seedChar.id)) {
      merged.characters.push(seedChar)
    }
  }

  // 7. Carry Forward & Candidate Validation (B-05, B-06)
  const candidateWeapons =
    merged.weapons.length > 0 ? merged.weapons : prevWeapons.length > 0 ? prevWeapons : seedData.weapons || []
  const candidateEchoes =
    merged.echoes.length > 0 ? merged.echoes : prevEchoes.length > 0 ? prevEchoes : seedData.echoes || []
  const candidateBosses =
    merged.bosses.length > 0 ? merged.bosses : prevBosses.length > 0 ? prevBosses : seedData.bosses || []
  const candidate = {
    characters: merged.characters,
    weapons: candidateWeapons,
    bosses: candidateBosses,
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

  // 8. Compute Diff Report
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

  // 9. Atomic Writes
  const unifiedPayload = {
    version: '1.1.0-synced',
    updatedAt: timestamp,
    entities: {
      characters: merged.characters.length,
      weapons: candidateWeapons.length,
      echoes: candidateEchoes.length,
      bosses: candidateBosses.length,
      conflicts: merged.conflicts.length,
    },
    characters: merged.characters,
    weapons: candidateWeapons,
    echoes: candidateEchoes,
    bosses: candidateBosses,
  }

  saveUnifiedDataset(userDataPath, unifiedPayload)
  saveConflicts(userDataPath, merged.conflicts)

  if (!offlineOnly) {
    void cacheDatasetAssets(fetcher, userDataPath, unifiedPayload, [
      { rawRecords: akademiyaRawChars, normalizedRecords: normAkademiyaChars, kind: 'characters' },
      { rawRecords: arabwuwaRawChars, normalizedRecords: normArabwuwaChars, kind: 'characters' },
      { rawRecords: game8RawChars, normalizedRecords: normGame8Chars, kind: 'characters' },
      { rawRecords: akademiyaRawWeapons, normalizedRecords: normAkademiyaWeapons, kind: 'weapons' },
      { rawRecords: arabwuwaRawWeapons, normalizedRecords: normArabwuwaWeapons, kind: 'weapons' },
      { rawRecords: game8RawWeapons, normalizedRecords: normGame8Weapons, kind: 'weapons' },
      { rawRecords: akademiyaRawBosses, normalizedRecords: normAkademiyaBosses, kind: 'bosses' },
      { rawRecords: game8RawBosses, normalizedRecords: normGame8Bosses, kind: 'bosses' },
    ], onAssetsUpdated)
  }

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
  cacheRemoteAssets,
  keepOnlyExistingBundledImages,
}
