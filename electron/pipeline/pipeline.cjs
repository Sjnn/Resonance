const fs = require('fs')
const path = require('path')
const crypto = require('crypto')
const { PoliteFetcher } = require('./fetcher.cjs')
const { transformResonanceDataset } = require('./datasetTransform.cjs')
const {
  saveSourceCache,
  loadSourceCache,
  saveUnifiedDataset,
  loadUnifiedDataset,
  saveConflicts,
} = require('./atomicStorage.cjs')
const RESONANCE_DATA_BASE_URL = 'https://raw.githubusercontent.com/Sjnn/resonance-data/main'
const RESONANCE_DATA_MANIFEST_URL = `${RESONANCE_DATA_BASE_URL}/manifest.json`
const RESONANCE_DATA_DATASET_URL = `${RESONANCE_DATA_BASE_URL}/wuwa/dataset.json`
const RESONANCE_ELEMENTS = ['aero', 'electro', 'fusion', 'glacio', 'havoc', 'spectro'].map((id) => ({
  id,
  name: id.charAt(0).toUpperCase() + id.slice(1),
  imageUrl: `/images/wuwa/elements/${id}.png`,
  remoteImageUrl: `${RESONANCE_DATA_BASE_URL}/wuwa/elements/${id}.png`,
}))
const DEFAULT_ASSET_TIMEOUT_MS = 5000
const SOURCE_DEADLINE_MS = 45000

const SHA256_HEX_REGEX = /^[a-f0-9]{64}$/

function parseValidSha256(value) {
  if (typeof value !== 'string') return null
  const normalized = value.trim().toLowerCase()
  return SHA256_HEX_REGEX.test(normalized) ? normalized : null
}

function emitProgress(onProgress, stage, message, percent) {
  if (typeof onProgress !== 'function') return
  try {
    onProgress({ stage, message, percent })
  } catch {
    // Non-fatal UI progress reporting
  }
}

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
  timeoutMs = DEFAULT_ASSET_TIMEOUT_MS,
  onItemComplete = null
) {
  const normalizedById = new Map(
    normalizedRecords.map((record) => [record.id, record])
  )
  const normalizedByName = new Map(
    normalizedRecords.map((record) => [record.name.toLowerCase(), record])
  )

  const pending = []
  for (const rawRecord of rawRecords) {
    const normalized =
      (rawRecord?.id && normalizedById.get(rawRecord.id)) ||
      normalizedByName.get(String(rawRecord?.name || '').toLowerCase())
    const imageUrl = rawRecord?.remoteImageUrl || rawRecord?.imageUrl || rawRecord?.iconUrl || normalized?.remoteImageUrl || normalized?.imageUrl
    if (!imageUrl || !/^https:\/\//i.test(imageUrl)) continue

    if (!normalized) continue

    normalized.remoteImageUrl = imageUrl
    const extension = getAssetExtension(imageUrl)
    const filename = `${normalized.id}${extension}`
    const destination = path.join(userDataPath, 'assets', kind, filename)
    if (fs.existsSync(destination) && fs.statSync(destination).size > 0) {
      normalized.imageUrl = `resonance-asset://${kind}/${encodeURIComponent(filename)}`
      if (typeof onItemComplete === 'function') onItemComplete()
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
      } finally {
        if (typeof onItemComplete === 'function') onItemComplete()
      }
    }
  }

  const workerCount = Math.min(Math.max(1, concurrency), pending.length)
  await Promise.all(Array.from({ length: workerCount }, () => worker()))
}

async function downloadAndResolveAssets(fetcher, userDataPath, assetGroups, timeoutMs = 60000, onProgress = null) {
  const cachedImages = new Map()
  if (!fetcher || typeof fetcher.downloadImage !== 'function') {
    return cachedImages
  }
  const totalCount = assetGroups.reduce((sum, group) => sum + (group.rawRecords?.length || 0), 0)
  let processedCount = 0
  const reportAssetTick = () => {
    processedCount += 1
    if (totalCount <= 0) return
    if (processedCount === totalCount || processedCount % 12 === 0) {
      const ratio = Math.min(1, processedCount / totalCount)
      const percent = Math.round(62 + ratio * 28)
      emitProgress(onProgress, 'assets', `Caching icons (${Math.min(processedCount, totalCount)}/${totalCount})...`, percent)
    }
  }
  emitProgress(onProgress, 'assets', 'Caching character, weapon, boss, echo & element icons...', 62)

  try {
    let timeoutId
    const timeoutPromise = new Promise((resolve) => {
      timeoutId = setTimeout(() => resolve('timeout'), timeoutMs)
    })
    const cachePromise = Promise.all(
      assetGroups.map((group) =>
        cacheRemoteAssets(fetcher, userDataPath, group.rawRecords, group.normalizedRecords, group.kind, 6, DEFAULT_ASSET_TIMEOUT_MS, reportAssetTick)
      )
    )
    await Promise.race([cachePromise, timeoutPromise]).finally(() => clearTimeout(timeoutId))

    for (const group of assetGroups) {
      for (const record of group.normalizedRecords) {
        if (record.imageUrl?.startsWith('resonance-asset://')) {
          cachedImages.set(`${group.kind}:${record.id}`, {
            imageUrl: record.imageUrl,
            remoteImageUrl: record.remoteImageUrl,
          })
        }
      }
    }
  } catch (error) {
    console.warn('[Data Pipeline] Asset caching failed (non-fatal):', error.message)
  }
  return cachedImages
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
 * Enforces non-empty collections, guards against drops (>10%), validates record integrity and uniqueness.
 * @param {{ characters?: any[], weapons?: any[], bosses?: any[], echoes?: any[] }} prev
 * @param {{ characters?: any[], weapons?: any[], bosses?: any[], echoes?: any[] }} next
 * @returns {{ valid: boolean, reason?: string }}
 */
function validateCandidate(prev, next) {
  if (!next || typeof next !== 'object') {
    return {
      valid: false,
      reason: 'Candidate rejected: payload must be a non-null object',
    }
  }

  const collections = ['characters', 'weapons', 'bosses', 'echoes']
  for (const col of collections) {
    if (!Array.isArray(next[col])) {
      return {
        valid: false,
        reason: `Candidate rejected: ${col} must be an array`,
      }
    }
  }

  for (const col of collections) {
    const prevList = Array.isArray(prev?.[col]) ? prev[col] : []
    const nextList = next[col]

    // None empty when prev was non-empty
    if (prevList.length > 0 && nextList.length === 0) {
      return {
        valid: false,
        reason: `Candidate rejected: ${col} collection is empty`,
      }
    }

    // Each count >= 90% of prev count
    if (prevList.length > 0 && nextList.length < prevList.length * 0.9) {
      return {
        valid: false,
        reason: `Candidate rejected: ${col} count dropped from ${prevList.length} to ${nextList.length} (>10% drop)`,
      }
    }

    // Every record has a non-empty string id and name; ids unique per collection
    const seenIds = new Set()
    for (const record of nextList) {
      if (!record || typeof record !== 'object') {
        return {
          valid: false,
          reason: `Candidate rejected: invalid record in ${col}`,
        }
      }
      if (typeof record.id !== 'string' || !record.id.trim()) {
        return {
          valid: false,
          reason: `Candidate rejected: record in ${col} missing non-empty string id`,
        }
      }
      if (typeof record.name !== 'string' || !record.name.trim()) {
        return {
          valid: false,
          reason: `Candidate rejected: record "${record.id}" in ${col} missing non-empty string name`,
        }
      }
      if (seenIds.has(record.id)) {
        return {
          valid: false,
          reason: `Candidate rejected: duplicate id "${record.id}" in ${col}`,
        }
      }
      seenIds.add(record.id)
    }
  }

  // Characters with dataComplete === true have element, weaponType, rarity
  for (const char of next.characters) {
    if (char.dataComplete === true) {
      if (typeof char.element !== 'string' || !char.element.trim()) {
        return {
          valid: false,
          reason: `Candidate rejected: character "${char.id}" has dataComplete: true but missing valid element`,
        }
      }
      if (typeof char.weaponType !== 'string' || !char.weaponType.trim()) {
        return {
          valid: false,
          reason: `Candidate rejected: character "${char.id}" has dataComplete: true but missing valid weaponType`,
        }
      }
      const hasValidRarity =
        (typeof char.rarity === 'string' && char.rarity.trim().length > 0) ||
        (typeof char.rarity === 'number' && !Number.isNaN(char.rarity) && char.rarity > 0)
      if (!hasValidRarity) {
        return {
          valid: false,
          reason: `Candidate rejected: character "${char.id}" has dataComplete: true but missing valid rarity`,
        }
      }
    }
  }

  return { valid: true }
}

function applyCachedImagesToCandidate(candidate, cachedImages) {
  if (!cachedImages || cachedImages.size === 0) return candidate
  return {
    ...candidate,
    characters: candidate.characters.map((record) => ({
      ...record,
      ...(cachedImages.get(`characters:${record.id}`) || {}),
    })),
    weapons: candidate.weapons.map((record) => ({
      ...record,
      ...(cachedImages.get(`weapons:${record.id}`) || {}),
    })),
    bosses: candidate.bosses.map((record) => ({
      ...record,
      ...(cachedImages.get(`bosses:${record.id}`) || {}),
    })),
    echoes: candidate.echoes.map((record) => ({
      ...record,
      ...(cachedImages.get(`echoes:${record.id}`) || {}),
    })),
    ...(Array.isArray(candidate.elements)
      ? {
          elements: candidate.elements.map((record) => ({
            ...record,
            ...(cachedImages.get(`elements:${record.id}`) || {}),
          })),
        }
      : {}),
  }
}

function finalizeAndSaveCandidate({
  userDataPath,
  timestamp,
  prevChars,
  prevWeapons,
  prevEchoes,
  prevBosses,
  candidate,
  conflicts,
  sourceReports,
  sourceSha256 = null,
  onAssetsUpdated,
  onProgress,
}) {
  const prevCharMap = new Map(prevChars.map((c) => [c.id, c]))
  const prevWeaponMap = new Map(prevWeapons.map((w) => [w.id, w]))

  emitProgress(onProgress, 'saving', 'Validating and saving synchronized dataset...', 95)

  const validation = validateCandidate(
    { characters: prevChars, weapons: prevWeapons, echoes: prevEchoes, bosses: prevBosses },
    candidate
  )
  if (!validation.valid) {
    console.warn('[Data Pipeline] Candidate rejected:', validation.reason)
    emitProgress(onProgress, 'error', validation.reason, 100)
    return {
      success: false,
      reason: validation.reason,
      sources: sourceReports,
    }
  }

  const newCharacters = []
  const updatedCharacters = []
  for (const char of candidate.characters) {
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
  for (const weapon of candidate.weapons) {
    if (!prevWeaponMap.has(weapon.id)) {
      newWeapons.push(weapon.name)
    }
  }

  const unifiedPayload = {
    schemaVersion: 1,
    version: `synced-${timestamp}`,
    updatedAt: timestamp,
    entities: {
      characters: candidate.characters.length,
      weapons: candidate.weapons.length,
      echoes: candidate.echoes.length,
      bosses: candidate.bosses.length,
      ...(candidate.builds ? { builds: Object.keys(candidate.builds).length } : {}),
      conflicts: conflicts.length,
    },
    characters: candidate.characters,
    weapons: candidate.weapons,
    echoes: candidate.echoes,
    bosses: candidate.bosses,
    ...(Array.isArray(candidate.elements) ? { elements: candidate.elements } : {}),
    ...(candidate.builds ? { builds: candidate.builds } : {}),
    ...(sourceSha256 ? { sourceSha256 } : {}),
  }

  const saveDatasetResult = saveUnifiedDataset(userDataPath, unifiedPayload)
  if (!saveDatasetResult.success) {
    const errMsg = saveDatasetResult.error || 'Failed to save unified dataset'
    emitProgress(onProgress, 'error', errMsg, 100)
    return {
      success: false,
      error: errMsg,
      sources: sourceReports,
    }
  }

  const saveConflictsResult = saveConflicts(userDataPath, conflicts)
  if (!saveConflictsResult.success) {
    const errMsg = saveConflictsResult.error || 'Failed to save conflicts'
    emitProgress(onProgress, 'error', errMsg, 100)
    return {
      success: false,
      error: errMsg,
      sources: sourceReports,
    }
  }

  onAssetsUpdated?.()
  emitProgress(onProgress, 'complete', 'Dataset synchronization complete.', 100)

  return {
    success: true,
    timestamp,
    sources: sourceReports,
    summary: {
      totalCharacters: candidate.characters.length,
      totalWeapons: candidate.weapons.length,
      totalConflicts: conflicts.length,
    },
    diff: {
      newCharacters,
      updatedCharacters,
      newWeapons,
      removedCharacters: [],
    },
  }
}

function parseJsonSafe(raw) {
  if (!raw) return null
  if (typeof raw === 'object') return raw
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw)
    } catch {
      return null
    }
  }
  return null
}

/**
 * Runs the data ingestion and synchronization pipeline.
 * Primary authoritative source: Sjnn/resonance-data on GitHub.
 * Can also run offline via pre-loaded fixtures for testing.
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
  onProgress = null,
  bundledRoots = [],
}) {
  const fetcher = providedFetcher || new PoliteFetcher()
  const sourceReports = []
  const timestamp = new Date().toISOString()

  emitProgress(onProgress, 'starting', 'Preparing data synchronization...', 5)

  // Load existing normalized dataset to compute diffs
  const previousState = loadUnifiedDataset(userDataPath, seedSnapshot)
  const prevChars = previousState.data?.characters || []
  const prevWeapons = previousState.data?.weapons || []
  const prevEchoes = previousState.data?.echoes || []
  const prevBosses = previousState.data?.bosses || []

  let manifest = null
  let rawDataset = null
  let resolvedSha256 = null

  if (fixtures?.resonanceDataJson) {
    emitProgress(onProgress, 'dataset', 'Loading resonance-data fixture...', 25)
    const hasManifestFixture = fixtures.resonanceManifestJson !== undefined && fixtures.resonanceManifestJson !== null
    manifest = parseJsonSafe(fixtures.resonanceManifestJson)
    const expectedSha256 = parseValidSha256(manifest?.games?.wuwa?.sha256)
    if (hasManifestFixture && (!manifest || !expectedSha256)) {
      const reason = !manifest
        ? 'Invalid manifest JSON'
        : 'Manifest missing valid 64-char sha256 for wuwa'
      sourceReports.push({
        name: 'Resonance Data (Manifest)',
        status: 'Failed',
        error: reason,
      })
      emitProgress(onProgress, 'error', reason, 100)
      return {
        success: false,
        reason,
        sources: sourceReports,
      }
    }
    const rawText = typeof fixtures.resonanceDataJson === 'string'
      ? fixtures.resonanceDataJson
      : JSON.stringify(fixtures.resonanceDataJson)
    const actualSha256 = crypto.createHash('sha256').update(Buffer.from(rawText, 'utf8')).digest('hex')
    if (expectedSha256 && actualSha256 !== expectedSha256) {
      throw new Error(`Dataset integrity check failed: sha256 mismatch (expected ${expectedSha256}, got ${actualSha256})`)
    }
    resolvedSha256 = expectedSha256 || actualSha256
    rawDataset = parseJsonSafe(fixtures.resonanceDataJson)
    sourceReports.push({
      name: 'Resonance Data (Manifest)',
      status: manifest ? 'Success (Fixture)' : 'Skipped (Fixture)',
    })
    if (rawDataset) {
      const entityTotal =
        (rawDataset.characters?.length || 0) +
        (rawDataset.weapons?.length || 0) +
        (rawDataset.bosses?.length || 0) +
        (rawDataset.echoes?.length || 0)
      sourceReports.push({
        name: 'Resonance Data (GitHub)',
        status: 'Success (Fixture)',
        count: entityTotal,
      })
    } else {
      sourceReports.push({
        name: 'Resonance Data (GitHub)',
        status: 'Failed',
        error: 'Invalid resonance-data fixture JSON',
      })
    }
  } else if (offlineOnly) {
    rawDataset = loadSourceCache(userDataPath, 'resonance-data-dataset')
    if (rawDataset) {
      const entityTotal =
        (rawDataset.characters?.length || 0) +
        (rawDataset.weapons?.length || 0) +
        (rawDataset.bosses?.length || 0) +
        (rawDataset.echoes?.length || 0)
      sourceReports.push({
        name: 'Resonance Data (GitHub)',
        status: 'Cached',
        count: entityTotal,
      })
    } else {
      sourceReports.push({
        name: 'Resonance Data (GitHub)',
        status: 'Failed',
        error: 'No cached resonance-data dataset available offline',
      })
    }
  } else {
    emitProgress(onProgress, 'manifest', 'Checking latest dataset manifest...', 15)
    const manifestRes = await withDeadline(fetcher.fetch(RESONANCE_DATA_MANIFEST_URL), SOURCE_DEADLINE_MS)
    if (manifestRes?.success) {
      manifest = parseJsonSafe(manifestRes.data)
      if (manifest) {
        sourceReports.push({ name: 'Resonance Data (Manifest)', status: 'Success' })
      } else {
        sourceReports.push({ name: 'Resonance Data (Manifest)', status: 'Failed', error: 'Invalid manifest JSON' })
      }
    } else {
      sourceReports.push({
        name: 'Resonance Data (Manifest)',
        status: manifestRes?.blocked ? 'Blocked' : 'Failed',
        error: manifestRes?.error || 'Manifest request failed',
      })
    }

    const expectedSha256 = parseValidSha256(manifest?.games?.wuwa?.sha256)
    if (!manifestRes?.success || !manifest || !expectedSha256) {
      const reason = !manifestRes?.success
        ? 'No source reachable; dataset unchanged'
        : !manifest
          ? 'Invalid manifest JSON'
          : 'Manifest missing valid 64-char sha256 for wuwa'
      emitProgress(onProgress, 'error', reason, 100)
      return {
        success: false,
        reason,
        sources: sourceReports,
      }
    }

    const relPath = manifest?.games?.wuwa?.path
    if (relPath !== undefined && relPath !== null) {
      const isSafeRelPath =
        typeof relPath === 'string' && /^[a-z0-9/_-]+\.json$/i.test(relPath) && !relPath.includes('..')
      if (!isSafeRelPath) {
        const reason = 'Manifest contains invalid dataset path for wuwa'
        emitProgress(onProgress, 'error', reason, 100)
        return {
          success: false,
          reason,
          sources: sourceReports,
        }
      }
    }

    const localSha256 = parseValidSha256(previousState.data?.sourceSha256)
    const activeDatasetExists = fs.existsSync(path.join(userDataPath, 'dataset.json'))

    if (localSha256 && activeDatasetExists && expectedSha256 === localSha256) {
      const entityTotal = prevChars.length + prevWeapons.length + prevBosses.length + prevEchoes.length
      emitProgress(onProgress, 'complete', 'Dataset is already up to date.', 100)
      return {
        success: true,
        upToDate: true,
        timestamp,
        sources: [
          ...sourceReports,
          { name: 'Resonance Data (GitHub)', status: 'Up to Date', count: entityTotal },
        ],
        summary: {
          totalCharacters: prevChars.length,
          totalWeapons: prevWeapons.length,
          totalConflicts: 0,
        },
        diff: {
          newCharacters: [],
          updatedCharacters: [],
          newWeapons: [],
          removedCharacters: [],
        },
      }
    }

    const datasetUrl = relPath ? `${RESONANCE_DATA_BASE_URL}/${relPath}` : RESONANCE_DATA_DATASET_URL

    emitProgress(onProgress, 'dataset', 'Downloading game dataset from Sjnn/resonance-data...', 35)
    const datasetRes = await withDeadline(fetcher.fetch(datasetUrl), SOURCE_DEADLINE_MS)
    if (datasetRes?.success) {
      const rawBuffer =
        typeof datasetRes.data === 'string'
          ? Buffer.from(datasetRes.data, 'utf8')
          : Buffer.from(JSON.stringify(datasetRes.data), 'utf8')
      const actualSha256 = crypto.createHash('sha256').update(rawBuffer).digest('hex')
      if (actualSha256 !== expectedSha256) {
        throw new Error(`Dataset integrity check failed: sha256 mismatch (expected ${expectedSha256}, got ${actualSha256})`)
      }
      resolvedSha256 = expectedSha256

      rawDataset = parseJsonSafe(datasetRes.data)
      if (rawDataset) {
        if (manifest) {
          saveSourceCache(userDataPath, 'resonance-data-manifest', manifest)
        }
        saveSourceCache(userDataPath, 'resonance-data-dataset', rawDataset)
        const entityTotal =
          (rawDataset.characters?.length || 0) +
          (rawDataset.weapons?.length || 0) +
          (rawDataset.bosses?.length || 0) +
          (rawDataset.echoes?.length || 0)
        sourceReports.push({
          name: 'Resonance Data (GitHub)',
          status: 'Success',
          count: entityTotal,
        })
      } else {
        sourceReports.push({
          name: 'Resonance Data (GitHub)',
          status: 'Failed',
          error: 'Invalid dataset JSON payload',
        })
      }
    } else {
      sourceReports.push({
        name: 'Resonance Data (GitHub)',
        status: datasetRes?.blocked ? 'Blocked' : 'Failed',
        error: datasetRes?.error || 'Dataset request failed',
      })
    }
  }

  if (!rawDataset) {
    const reason = 'No source reachable; dataset unchanged'
    emitProgress(onProgress, 'error', reason, 100)
    return {
      success: false,
      reason,
      sources: sourceReports,
    }
  }

  emitProgress(onProgress, 'transform', 'Processing characters, weapons, bosses, echoes & builds...', 55)
  const transformed = transformResonanceDataset(rawDataset, {
    dataSource: 'Resonance Data (Sjnn/resonance-data)',
  })

  const rawElements = Array.isArray(rawDataset.elements) && rawDataset.elements.length > 0
    ? rawDataset.elements
    : RESONANCE_ELEMENTS
  const normalizedElements = rawElements.map((el) => ({
    id: String(el.id || el.name || '').toLowerCase(),
    name: el.name || String(el.id || ''),
    imageUrl: `/images/wuwa/elements/${String(el.id || el.name || '').toLowerCase()}.png`,
    ...(el.remoteImageUrl ? { remoteImageUrl: el.remoteImageUrl } : {}),
  }))

  keepOnlyExistingBundledImages(transformed.characters, bundledRoots)
  keepOnlyExistingBundledImages(transformed.weapons, bundledRoots)
  keepOnlyExistingBundledImages(transformed.bosses, bundledRoots)
  keepOnlyExistingBundledImages(transformed.echoes, bundledRoots)
  keepOnlyExistingBundledImages(normalizedElements, bundledRoots)

  let candidate = {
    characters: transformed.characters,
    weapons: transformed.weapons,
    echoes: transformed.echoes,
    bosses: transformed.bosses,
    elements: normalizedElements,
    builds: transformed.builds,
  }

  if (!offlineOnly && fetcher && typeof fetcher.downloadImage === 'function') {
    const assetGroups = [
      { rawRecords: rawDataset.characters || [], normalizedRecords: transformed.characters, kind: 'characters' },
      { rawRecords: rawDataset.weapons || [], normalizedRecords: transformed.weapons, kind: 'weapons' },
      { rawRecords: rawDataset.bosses || [], normalizedRecords: transformed.bosses, kind: 'bosses' },
      { rawRecords: rawDataset.echoes || [], normalizedRecords: transformed.echoes, kind: 'echoes' },
      { rawRecords: rawElements, normalizedRecords: normalizedElements, kind: 'elements' },
    ]
    const cachedImages = await downloadAndResolveAssets(fetcher, userDataPath, assetGroups, 60000, onProgress)
    candidate = applyCachedImagesToCandidate(candidate, cachedImages)
  }

  return finalizeAndSaveCandidate({
    userDataPath,
    timestamp,
    prevChars,
    prevWeapons,
    prevEchoes,
    prevBosses,
    candidate,
    conflicts: [],
    sourceReports,
    sourceSha256: resolvedSha256,
    onAssetsUpdated,
    onProgress,
  })
}

module.exports = {
  runSyncPipeline,
  cacheRemoteAssets,
  keepOnlyExistingBundledImages,
  validateCandidate,
  RESONANCE_DATA_MANIFEST_URL,
  RESONANCE_DATA_DATASET_URL,
}
