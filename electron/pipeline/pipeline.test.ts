import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import fs from 'fs'
import path from 'path'
import os from 'os'
import crypto from 'crypto'
import { createRequire } from 'module'

const cjsRequire = createRequire(import.meta.url)
const cjsAxios = cjsRequire('axios').default || cjsRequire('axios')

// @ts-expect-error CJS modules
import { PoliteFetcher, DEFAULT_USER_AGENT, isAllowedResonanceDataUrl } from './fetcher.cjs'
// @ts-expect-error CJS modules
import { saveSourceCache, loadSourceCache, saveUnifiedDataset, loadUnifiedDataset, saveConflicts } from './atomicStorage.cjs'
// @ts-expect-error CJS modules
import { runSyncPipeline, keepOnlyExistingBundledImages, validateCandidate, cacheRemoteAssets, RESONANCE_DATA_MANIFEST_URL, RESONANCE_DATA_DATASET_URL } from './pipeline.cjs'
// @ts-expect-error CJS modules
import { transformResonanceDataset } from './datasetTransform.cjs'
// @ts-expect-error CJS modules
import { buildSyncNotificationPayload } from '../dataService.cjs'

const SAMPLE_RESONANCE_DATA = {
  schemaVersion: 1,
  updatedAt: '2026-11-26T00:00:00.000Z',
  characters: [
    {
      id: 'jiyan',
      name: 'Jiyan',
      element: 'Aero',
      weaponType: 'Broadblade',
      rarity: 5,
      roles: ['main-dps'],
      rotationType: 'sustained',
      synergyTags: ['aero-dmg', 'heavy-attack'],
      dataComplete: true,
      remoteImageUrl: 'https://raw.githubusercontent.com/Sjnn/resonance-data/main/wuwa/characters/jiyan/icon.png',
    },
  ],
  weapons: [
    {
      id: 'verdant-summit',
      name: 'Verdant Summit',
      weaponType: 'Broadblade',
      rarity: 5,
      baseAtk: 587,
      subStat: 'Crit DMG',
      subStatValue: '48.6%',
      passive: 'Heavy Attack DMG boost.',
      remoteImageUrl: 'https://raw.githubusercontent.com/Sjnn/resonance-data/main/wuwa/weapons/verdant-summit/icon.png',
    },
  ],
  bosses: [
    {
      id: 'crownless',
      name: 'Crownless',
      element: 'Havoc',
      cost: 4,
      echoSetId: 'havoc-eclipse',
      location: 'Gorges of Spirits',
      remoteImageUrl: 'https://raw.githubusercontent.com/Sjnn/resonance-data/main/wuwa/bosses/crownless/icon.png',
    },
  ],
  echoes: [
    {
      id: 'havoc-eclipse',
      name: 'Havoc Eclipse',
      twoPiece: 'Havoc DMG +10%',
      fivePiece: 'Havoc DMG stacking.',
      remoteImageUrl: 'https://raw.githubusercontent.com/Sjnn/resonance-data/main/wuwa/echoes/havoc-eclipse/icon.png',
    },
  ],
  builds: [
    {
      characterId: 'jiyan',
      role: 'main-dps',
      weapons: ['verdant-summit'],
      echoSets: ['havoc-eclipse'],
      mainStats: { cost4: 'Crit Rate / Crit DMG', cost3: 'Aero DMG', cost1: 'ATK%' },
      substats: ['Crit Rate', 'Crit DMG'],
    },
  ],
}

describe('Data Pipeline — Atomic Storage & Rollback', () => {
  let tempDir: string

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'resonance-pipeline-test-'))
  })

  afterEach(() => {
    try {
      fs.rmSync(tempDir, { recursive: true, force: true })
    } catch {
      // Ignore cleanup error
    }
  })

  it('saves raw source cache and atomically saves unified dataset with backup', () => {
    saveSourceCache(tempDir, 'test-source', { count: 12 })
    const cached = loadSourceCache(tempDir, 'test-source')
    expect(cached).toEqual({ count: 12 })

    const dataset1 = { version: '1.0.0', characters: [{ id: 'jiyan' }] }
    saveUnifiedDataset(tempDir, dataset1)

    const loaded1 = loadUnifiedDataset(tempDir)
    expect(loaded1.data.characters.length).toBe(1)

    const dataset2 = { version: '1.1.0', characters: [{ id: 'jiyan' }, { id: 'yinlin' }] }
    saveUnifiedDataset(tempDir, dataset2)

    expect(fs.existsSync(path.join(tempDir, 'dataset.bak.json'))).toBe(true)

    fs.writeFileSync(path.join(tempDir, 'dataset.json'), '{corrupt...', 'utf8')

    const recovered = loadUnifiedDataset(tempDir)
    expect(recovered.rolledBack).toBe(true)
    expect(recovered.data.version).toBe('1.0.0')
  })
})

describe('Data Pipeline — End-to-End runSyncPipeline', () => {
  let tempDir: string

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'resonance-pipeline-e2e-'))
  })

  afterEach(() => {
    vi.useRealTimers()
    try {
      fs.rmSync(tempDir, { recursive: true, force: true })
    } catch {
      // Ignore cleanup error
    }
  })

  it('runs sync pipeline offline using resonanceDataJson fixture and does not touch roster.json', async () => {
    const initialRoster = { owned: { wuwa: { jiyan: { sequences: 2 } } }, activeGame: 'wuwa' }
    fs.writeFileSync(path.join(tempDir, 'roster.json'), JSON.stringify(initialRoster), 'utf8')

    const report = await runSyncPipeline({
      userDataPath: tempDir,
      fixtures: { resonanceDataJson: JSON.stringify(SAMPLE_RESONANCE_DATA) },
      offlineOnly: true,
    })

    expect(report.success).toBe(true)
    expect(report.sources.length).toBeGreaterThanOrEqual(1)
    expect(report.summary.totalCharacters).toBe(1)
    expect(report.summary.totalWeapons).toBe(1)

    expect(fs.existsSync(path.join(tempDir, 'dataset.json'))).toBe(true)
    expect(fs.existsSync(path.join(tempDir, 'conflicts.json'))).toBe(true)

    const rosterAfterSync = JSON.parse(fs.readFileSync(path.join(tempDir, 'roster.json'), 'utf8'))
    expect(rosterAfterSync).toEqual(initialRoster)
  })

  it('resolves and caches images into candidate before single atomic write (B3)', async () => {
    let assetsUpdatedCalled = false
    const fetcher = {
      downloadImage: async (_url: string, destination: string) => {
        fs.mkdirSync(path.dirname(destination), { recursive: true })
        fs.writeFileSync(destination, 'cached')
        return { success: true, path: destination }
      },
    }

    const report = await runSyncPipeline({
      userDataPath: tempDir,
      fixtures: { resonanceDataJson: JSON.stringify(SAMPLE_RESONANCE_DATA) },
      offlineOnly: false,
      fetcher,
      onAssetsUpdated: () => {
        assetsUpdatedCalled = true
      },
    })

    expect(report.success).toBe(true)
    expect(assetsUpdatedCalled).toBe(true)

    const saved = loadUnifiedDataset(tempDir)
    const cachedImages = [...saved.data.characters, ...saved.data.weapons]
      .filter((record) => record.imageUrl?.startsWith('resonance-asset://'))
    expect(cachedImages.length).toBe(2)
  })

  it('keeps existing bundled images and removes truly missing ones with bundledRoots option (A5)', () => {
    const imagesDir = path.join(tempDir, 'images/wuwa/characters')
    fs.mkdirSync(imagesDir, { recursive: true })
    fs.writeFileSync(path.join(imagesDir, 'jiyan.png'), 'fake-image-bytes')

    const records = [
      { id: 'jiyan', name: 'Jiyan', imageUrl: '/images/wuwa/characters/jiyan.png' },
      { id: 'missing', name: 'Missing', imageUrl: '/images/wuwa/characters/missing.png' },
      { id: 'no-image', name: 'No Image' },
    ]

    keepOnlyExistingBundledImages(records, [tempDir])

    expect(records[0].imageUrl).toBe('/images/wuwa/characters/jiyan.png')
    expect(records[1].imageUrl).toBeUndefined()
    expect(records[2].imageUrl).toBeUndefined()
  })

  describe('Phase B — Pipeline Safety, Validation, Politeness', () => {
    it('total-failure rule: returns failure and writes nothing if resonance-data is unreachable (B1)', async () => {
      const initialDataset = {
        version: '1.0.0',
        characters: [{ id: 'jiyan', name: 'Jiyan' }],
        weapons: [{ id: 'verdant-summit', name: 'Verdant Summit' }],
        echoes: [{ id: 'sierra-gale', name: 'Sierra Gale' }],
        bosses: [{ id: 'crownless', name: 'Crownless' }],
      }
      const initialConflicts = [{ recordId: 'test', field: 'element' }]
      saveUnifiedDataset(tempDir, initialDataset)
      saveConflicts(tempDir, initialConflicts)

      const datasetPath = path.join(tempDir, 'dataset.json')
      const conflictsPath = path.join(tempDir, 'conflicts.json')
      const datasetBefore = fs.readFileSync(datasetPath, 'utf8')
      const conflictsBefore = fs.readFileSync(conflictsPath, 'utf8')

      const failingFetcher = {
        fetch: vi.fn().mockResolvedValue({ success: false, error: 'Network error', status: 500 }),
      }

      const report = await runSyncPipeline({
        userDataPath: tempDir,
        offlineOnly: false,
        fetcher: failingFetcher,
        bundledRoots: [tempDir],
      })

      expect(report.success).toBe(false)
      expect(report.reason).toBe('No source reachable; dataset unchanged')
      expect(fs.readFileSync(datasetPath, 'utf8')).toBe(datasetBefore)
      expect(fs.readFileSync(conflictsPath, 'utf8')).toBe(conflictsBefore)
    })

    describe('validateCandidate (B2)', () => {
      const validPrev = {
        characters: [{ id: 'c1', name: 'Char 1' }, { id: 'c2', name: 'Char 2' }],
        weapons: [{ id: 'w1', name: 'Weap 1' }],
        bosses: [{ id: 'b1', name: 'Boss 1' }],
        echoes: [{ id: 'e1', name: 'Echo 1' }],
      }

      const validCandidate = {
        characters: [{ id: 'c1', name: 'Char 1', dataComplete: true, element: 'Aero', weaponType: 'Sword', rarity: 5 }, { id: 'c2', name: 'Char 2' }],
        weapons: [{ id: 'w1', name: 'Weap 1' }],
        bosses: [{ id: 'b1', name: 'Boss 1' }],
        echoes: [{ id: 'e1', name: 'Echo 1' }],
      }

      it('accepts a valid candidate', () => {
        expect(validateCandidate(validPrev, validCandidate).valid).toBe(true)
      })

      it('rejects invalid payloads, empty collections, >10% drops, missing ids/names, duplicates, and incomplete dataComplete chars', () => {
        expect(validateCandidate(validPrev, null as any).valid).toBe(false)
        expect(validateCandidate(validPrev, { ...validCandidate, characters: [] }).reason).toContain('characters collection is empty')

        const tenCharsPrev = {
          characters: Array.from({ length: 10 }, (_, i) => ({ id: `c${i}`, name: `C${i}` })),
          weapons: [],
          bosses: [],
          echoes: [],
        }
        const eightCharsNext = {
          characters: Array.from({ length: 8 }, (_, i) => ({ id: `c${i}`, name: `C${i}` })),
          weapons: [],
          bosses: [],
          echoes: [],
        }
        expect(validateCandidate(tenCharsPrev, eightCharsNext).reason).toContain('>10% drop')

        const badId = { ...validCandidate, characters: [{ id: '', name: 'No ID' }, { id: 'c2', name: 'Char 2' }] }
        expect(validateCandidate(validPrev, badId).reason).toContain('missing non-empty string id')

        const dupCandidate = {
          ...validCandidate,
          characters: [{ id: 'c1', name: 'First' }, { id: 'c1', name: 'Duplicate' }],
        }
        expect(validateCandidate(validPrev, dupCandidate).reason).toContain('duplicate id "c1"')

        const missingElement = {
          ...validCandidate,
          characters: [{ id: 'c1', name: 'C1', dataComplete: true, weaponType: 'Sword', rarity: 'S' }, { id: 'c2', name: 'Char 2' }],
        }
        expect(validateCandidate(validPrev, missingElement).reason).toContain('missing valid element')
      })
    })

    it('saveConflicts returns { success: true } or { success: false, error } (B4)', () => {
      expect(saveConflicts(tempDir, []).success).toBe(true)
      const failResult = saveConflicts(tempDir, 'invalid' as any)
      expect(failResult.success).toBe(false)
      expect(failResult.error).toBeDefined()
    })

    it('pipeline returns { success: false, error } if storage write fails (B4)', async () => {
      const invalidUserDataPath = path.join(tempDir, 'file-not-a-dir')
      fs.writeFileSync(invalidUserDataPath, 'blocking-file')

      const report = await runSyncPipeline({
        userDataPath: invalidUserDataPath,
        fixtures: { resonanceDataJson: JSON.stringify(SAMPLE_RESONANCE_DATA) },
        offlineOnly: true,
      })

      expect(report.success).toBe(false)
      expect(report.error).toBeDefined()
    })

    it('PoliteFetcher enforces minimum 2000ms per-origin delay and throttles requests (B5)', async () => {
      expect(new PoliteFetcher({ delayMs: 500 }).delayMs).toBe(2000)
      expect(new PoliteFetcher().delayMs).toBe(2000)
      expect(new PoliteFetcher({ delayMs: 3000 }).delayMs).toBe(3000)

      vi.useFakeTimers()
      const fetcher = new PoliteFetcher({ delayMs: 2000 })
      const origin = 'https://example.com'
      fetcher.lastRequestTimes.set(origin, 1000)
      vi.setSystemTime(1500)

      let resolved = false
      const delayPromise = fetcher._enforceOriginDelay(`${origin}/path`).then(() => {
        resolved = true
      })

      await vi.advanceTimersByTimeAsync(1400)
      expect(resolved).toBe(false)
      await vi.advanceTimersByTimeAsync(150)
      await delayPromise
      expect(resolved).toBe(true)
    })

    it('DEFAULT_USER_AGENT adheres strictly to format and contains no fabricated URL (B6)', () => {
      expect(DEFAULT_USER_AGENT).toMatch(/^ResonanceApp\/\d+\.\d+\.\d+ \(desktop fan tool\)$/)
      expect(DEFAULT_USER_AGENT).not.toContain('http')
      expect(DEFAULT_USER_AGENT).not.toContain('@')
      expect(DEFAULT_USER_AGENT).not.toContain('github.com')
    })

    it('writes schemaVersion: 1 and synced-<date> version; loadUnifiedDataset handles old payloads (B7)', async () => {
      const report = await runSyncPipeline({
        userDataPath: tempDir,
        fixtures: { resonanceDataJson: JSON.stringify(SAMPLE_RESONANCE_DATA) },
        offlineOnly: true,
      })

      expect(report.success).toBe(true)
      const dataset = loadUnifiedDataset(tempDir)
      expect(dataset.data.schemaVersion).toBe(1)
      expect(dataset.data.version).toMatch(/^synced-\d{4}-\d{2}-\d{2}/)

      const legacyPayload = {
        version: '1.1.0-synced',
        characters: [{ id: 'jiyan', name: 'Jiyan' }],
        weapons: [],
        echoes: [],
        bosses: [],
      }
      fs.writeFileSync(path.join(tempDir, 'dataset.json'), JSON.stringify(legacyPayload), 'utf8')
      const legacyLoaded = loadUnifiedDataset(tempDir)
      expect(legacyLoaded.success).toBe(true)
      expect(legacyLoaded.data.schemaVersion).toBe(1)
      expect(legacyLoaded.data.version).toBe('1.1.0-synced')
    })

    it('syncs from resonance-data schema without fabricating missing boss or build fields', async () => {
      const fetcher = {
        downloadImage: async (_url: string, destination: string) => {
          fs.mkdirSync(path.dirname(destination), { recursive: true })
          fs.writeFileSync(destination, 'cached-icon')
          return { success: true, path: destination }
        },
      }

      const progressEvents: Array<{ stage: string; percent?: number }> = []
      const report = await runSyncPipeline({
        userDataPath: tempDir,
        fixtures: { resonanceDataJson: JSON.stringify(SAMPLE_RESONANCE_DATA) },
        offlineOnly: false,
        fetcher,
        onProgress: (progress: { stage: string; percent?: number }) => {
          progressEvents.push(progress)
        },
      })

      expect(report.success).toBe(true)
      const saved = loadUnifiedDataset(tempDir)
      expect(saved.data.characters[0].imageUrl).toBe('resonance-asset://characters/jiyan.png')
      expect(saved.data.weapons[0].imageUrl).toBe('resonance-asset://weapons/verdant-summit.png')
      expect(saved.data.bosses[0].imageUrl).toBe('resonance-asset://bosses/crownless.png')
      expect(saved.data.bosses[0].weaknesses).toEqual([])
      expect(saved.data.bosses[0].tactics).toBeUndefined()
      expect(saved.data.bosses[0].description).toBeUndefined()
      expect(saved.data.echoes[0].imageUrl).toBe('resonance-asset://echoes/havoc-eclipse.png')
      expect(saved.data.elements?.find((el: any) => el.id === 'aero')?.imageUrl).toBe('resonance-asset://elements/aero.png')
      expect(saved.data.builds.jiyan.bestWeapons[0].name).toBe('Verdant Summit')
      expect(saved.data.builds.jiyan.skillPriority).toEqual([])
      expect(saved.data.builds.jiyan.rotationGuide).toBeUndefined()
      expect(saved.data.builds.jiyan.evidenceTier).toBe('owner')
      expect(progressEvents.some((p) => p.stage === 'assets')).toBe(true)
      expect(progressEvents[progressEvents.length - 1]).toMatchObject({ stage: 'complete', percent: 100 })
    })

    it('enforces strict raw.githubusercontent.com/Sjnn/resonance-data allowlist in PoliteFetcher', async () => {
      expect(isAllowedResonanceDataUrl('https://raw.githubusercontent.com/Sjnn/resonance-data/main/manifest.json')).toBe(true)
      expect(isAllowedResonanceDataUrl('http://raw.githubusercontent.com/Sjnn/resonance-data/main/manifest.json')).toBe(false)
      expect(isAllowedResonanceDataUrl('https://raw.githubusercontent.com/other/repo/main/dataset.json')).toBe(false)
      expect(isAllowedResonanceDataUrl('https://game8.co/games/Wuthering-Waves')).toBe(false)
      expect(isAllowedResonanceDataUrl('https://raw.githubusercontent.com/Sjnn/resonance-data/main/../secret')).toBe(false)

      const fetcher = new PoliteFetcher()
      const blockedFetch = await fetcher.fetch('https://example.com/evil.json')
      expect(blockedFetch.success).toBe(false)
      expect(blockedFetch.error).toContain('allowlist')

      const blockedImg = await fetcher.downloadImage('https://cdn.example.com/icon.png', path.join(tempDir, 'icon.png'))
      expect(blockedImg.success).toBe(false)
      expect(blockedImg.error).toContain('allowlist')
    })

    it('rejects HTTP redirects in PoliteFetcher so allowlist cannot be bypassed', async () => {
      const getSpy = vi.spyOn(cjsAxios, 'get').mockResolvedValue({
        status: 302,
        headers: { location: 'https://evil.example.com/payload.json' },
        data: '',
      })

      try {
        const fetcher = new PoliteFetcher({ enableCache: false })
        const res = await fetcher.fetch('https://raw.githubusercontent.com/Sjnn/resonance-data/main/manifest.json')
        expect(res.success).toBe(false)
        expect(res.status).toBe(302)
        expect(res.error).toMatch(/redirect/i)
        expect(getSpy).toHaveBeenCalledWith(
          expect.any(String),
          expect.objectContaining({ maxRedirects: 0 })
        )

        getSpy.mockRejectedValue(new Error('Request failed with status code 302'))
        const imgRes = await fetcher.downloadImage(
          'https://raw.githubusercontent.com/Sjnn/resonance-data/main/wuwa/characters/jiyan/icon.png',
          path.join(tempDir, 'jiyan.png')
        )
        expect(imgRes.success).toBe(false)
        expect(getSpy).toHaveBeenLastCalledWith(
          expect.any(String),
          expect.objectContaining({ maxRedirects: 0 })
        )
      } finally {
        getSpy.mockRestore()
      }
    })

    it('verifies dataset sha256 against manifest and throws before touching disk on mismatch', async () => {
      const datasetStr = JSON.stringify(SAMPLE_RESONANCE_DATA)
      const validSha = crypto.createHash('sha256').update(Buffer.from(datasetStr, 'utf8')).digest('hex')
      const badManifestStr = JSON.stringify({
        schemaVersion: 1,
        games: { wuwa: { path: 'wuwa/dataset.json', sha256: '0'.repeat(64) } },
      })
      const validManifestStr = JSON.stringify({
        schemaVersion: 1,
        games: { wuwa: { path: 'wuwa/dataset.json', sha256: validSha } },
      })

      const mismatchFetcher = {
        fetch: vi.fn(async (url: string) => {
          if (url === RESONANCE_DATA_MANIFEST_URL) return { success: true, data: badManifestStr }
          if (url === RESONANCE_DATA_DATASET_URL) return { success: true, data: datasetStr }
          return { success: false, error: 'Unexpected URL' }
        }),
      }

      await expect(
        runSyncPipeline({
          userDataPath: tempDir,
          offlineOnly: false,
          fetcher: mismatchFetcher,
        })
      ).rejects.toThrow(/sha256 mismatch/i)

      expect(fs.existsSync(path.join(tempDir, 'dataset.json'))).toBe(false)
      expect(fs.existsSync(path.join(tempDir, 'sources', 'resonance-data-dataset-raw.json'))).toBe(false)

      const validFetcher = {
        fetch: vi.fn(async (url: string) => {
          if (url === RESONANCE_DATA_MANIFEST_URL) return { success: true, data: validManifestStr }
          if (url === RESONANCE_DATA_DATASET_URL) return { success: true, data: datasetStr }
          return { success: false, error: 'Unexpected URL' }
        }),
      }

      const okReport = await runSyncPipeline({
        userDataPath: tempDir,
        offlineOnly: false,
        fetcher: validFetcher,
      })
      expect(okReport.success).toBe(true)
      expect(okReport.upToDate).toBeUndefined()
      expect(loadUnifiedDataset(tempDir).data.sourceSha256).toBe(validSha)
    })

    it('aborts without downloading dataset or writing to disk when manifest is missing or sha256 is invalid (P0-A1)', async () => {
      const missingManifestFetcher = {
        fetch: vi.fn(async () => ({ success: false, error: 'Manifest 404' })),
      }

      const missingReport = await runSyncPipeline({
        userDataPath: tempDir,
        offlineOnly: false,
        fetcher: missingManifestFetcher,
      })

      expect(missingReport.success).toBe(false)
      expect(missingReport.reason).toBe('No source reachable; dataset unchanged')
      expect(missingReport.sources[0]?.error).toContain('Manifest 404')
      expect(missingManifestFetcher.fetch).toHaveBeenCalledTimes(1)
      expect(fs.existsSync(path.join(tempDir, 'dataset.json'))).toBe(false)

      const invalidShaFetcher = {
        fetch: vi.fn(async (url: string) => {
          if (url === RESONANCE_DATA_MANIFEST_URL) {
            return {
              success: true,
              data: JSON.stringify({
                schemaVersion: 1,
                games: { wuwa: { path: 'wuwa/dataset.json', sha256: 'not-a-valid-sha256' } },
              }),
            }
          }
          throw new Error(`Should not fetch ${url} when manifest sha256 is malformed`)
        }),
      }

      const invalidShaReport = await runSyncPipeline({
        userDataPath: tempDir,
        offlineOnly: false,
        fetcher: invalidShaFetcher,
      })

      expect(invalidShaReport.success).toBe(false)
      expect(invalidShaReport.reason).toContain('valid 64-char sha256')
      expect(invalidShaFetcher.fetch).toHaveBeenCalledTimes(1)
      expect(fs.existsSync(path.join(tempDir, 'dataset.json'))).toBe(false)
    })

    it('short-circuits with upToDate: true without downloading dataset or rewriting disk when sha256 matches', async () => {
      const datasetStr = JSON.stringify(SAMPLE_RESONANCE_DATA)
      const sha256 = crypto.createHash('sha256').update(Buffer.from(datasetStr, 'utf8')).digest('hex')
      const manifestStr = JSON.stringify({
        schemaVersion: 1,
        games: { wuwa: { path: 'wuwa/dataset.json', sha256 } },
      })

      const initialFetcher = {
        fetch: vi.fn(async (url: string) => {
          if (url === RESONANCE_DATA_MANIFEST_URL) return { success: true, data: manifestStr }
          if (url === RESONANCE_DATA_DATASET_URL) return { success: true, data: datasetStr }
          return { success: false, error: 'Unexpected URL' }
        }),
      }

      const firstRun = await runSyncPipeline({
        userDataPath: tempDir,
        offlineOnly: false,
        fetcher: initialFetcher,
      })
      expect(firstRun.success).toBe(true)

      const datasetPath = path.join(tempDir, 'dataset.json')
      const beforeContent = fs.readFileSync(datasetPath, 'utf8')

      const secondFetcher = {
        fetch: vi.fn(async (url: string) => {
          if (url === RESONANCE_DATA_MANIFEST_URL) return { success: true, data: manifestStr }
          throw new Error(`Should not fetch ${url} when upToDate`)
        }),
      }

      const secondRun = await runSyncPipeline({
        userDataPath: tempDir,
        offlineOnly: false,
        fetcher: secondFetcher,
      })

      expect(secondRun.success).toBe(true)
      expect(secondRun.upToDate).toBe(true)
      expect(secondFetcher.fetch).toHaveBeenCalledTimes(1)
      expect(secondFetcher.fetch).toHaveBeenCalledWith(RESONANCE_DATA_MANIFEST_URL)
      expect(fs.readFileSync(datasetPath, 'utf8')).toBe(beforeContent)
    })

    it('maps successfully cached remote assets to resonance-asset URLs', async () => {
      const records = [{
        name: 'Jiyan',
        imageUrl: 'https://raw.githubusercontent.com/Sjnn/resonance-data/main/wuwa/characters/jiyan/icon.webp',
      }]
      const normalized = [{ id: 'jiyan', name: 'Jiyan', imageUrl: '/images/wuwa/characters/jiyan.png' }]
      const fetcher = {
        downloadImage: async (_url: string, destination: string) => {
          fs.mkdirSync(path.dirname(destination), { recursive: true })
          fs.writeFileSync(destination, 'cached')
          return { success: true, path: destination }
        },
      }

      await cacheRemoteAssets(fetcher, tempDir, records, normalized, 'characters')
      expect(normalized[0].imageUrl).toBe('resonance-asset://characters/jiyan.webp')
    })

    it('caches assets with bounded concurrency and skips files already on disk', async () => {
      const records = Array.from({ length: 14 }, (_, index) => ({
        name: `Character ${index}`,
        imageUrl: `https://raw.githubusercontent.com/Sjnn/resonance-data/main/wuwa/characters/character-${index}/icon.webp`,
      }))
      const normalized: Array<{ id: string; name: string; imageUrl?: string }> = records.map((record, index) => ({
        id: `character-${index}`,
        name: record.name,
      }))
      const existingPath = path.join(tempDir, 'assets', 'characters', 'character-0.webp')
      fs.mkdirSync(path.dirname(existingPath), { recursive: true })
      fs.writeFileSync(existingPath, 'cached')

      let active = 0
      let peak = 0
      const fetcher = {
        downloadImage: async (_url: string, destination: string) => {
          active += 1
          peak = Math.max(peak, active)
          await new Promise((resolve) => setTimeout(resolve, 1))
          active -= 1
          fs.mkdirSync(path.dirname(destination), { recursive: true })
          fs.writeFileSync(destination, 'cached')
          return { success: true, path: destination }
        },
      }

      await cacheRemoteAssets(fetcher, tempDir, records, normalized, 'characters', 6)
      expect(peak).toBeLessThanOrEqual(6)
      expect(normalized.every((record) => record.imageUrl?.startsWith('resonance-asset://'))).toBe(true)
    })

    it('returns promptly when an image downloader stalls', async () => {
      const records = [{
        name: 'Jiyan',
        imageUrl: 'https://raw.githubusercontent.com/Sjnn/resonance-data/main/wuwa/characters/jiyan/icon.webp',
      }]
      const normalized: Array<{ id: string; name: string; imageUrl?: string }> = [{ id: 'jiyan', name: 'Jiyan' }]
      const fetcher = {
        downloadImage: () => new Promise(() => undefined),
      }
      const startedAt = Date.now()

      await cacheRemoteAssets(fetcher, tempDir, records, normalized, 'characters', 1, 10)
      expect(Date.now() - startedAt).toBeLessThan(500)
      expect(normalized[0].imageUrl).toBeUndefined()
    })

    it('restores seed weapons, echoes, and bosses when an active dataset has empty collections', () => {
      const seedSnapshot = {
        version: '1.0.0-seed',
        data: {
          characters: [{ id: 'jiyan', name: 'Jiyan' }],
          weapons: [{ id: 'verdant-summit', name: 'Verdant Summit' }],
          echoes: [{ id: 'sierra-gale', name: 'Sierra Gale' }],
          bosses: [{ id: 'impermanence-heron', name: 'Impermanence Heron' }],
        },
      }
      saveUnifiedDataset(tempDir, {
        version: '1.1.0-synced',
        characters: [{ id: 'jiyan', name: 'Jiyan' }],
        weapons: [],
        echoes: [],
        bosses: [],
      })

      const loaded = loadUnifiedDataset(tempDir, seedSnapshot)
      expect(loaded.data.weapons).toHaveLength(1)
      expect(loaded.data.echoes).toHaveLength(1)
      expect(loaded.data.bosses).toHaveLength(1)
    })

    it('sanitizes stray trailing backslashes and extra whitespace in ascensionMaterials', () => {
      const transformed = transformResonanceDataset({
        characters: [
          {
            id: 'lynae',
            name: 'Lynae',
            element: 'Spectro',
            weaponType: 'Pistols',
            rarity: 5,
            roles: ['sub-dps'],
            ascensionMaterials: {
              bossMaterial: 'Suncoveter\\ ',
              specialty: ' Rimewisp ',
              forgeryMaterial: 'Incomplete   Combustor\\',
              weeklyBossMaterial: 'Dreamless Feather\\',
            },
          },
        ],
        weapons: [],
        bosses: [],
        echoes: [],
        builds: [
          {
            characterId: 'lynae',
            role: 'sub-dps',
            weapons: [],
            echoSets: [],
            substats: [],
          },
        ],
      })

      expect(transformed.builds.lynae.ascensionMaterials).toEqual({
        bossMaterial: 'Suncoveter',
        specialty: 'Rimewisp',
        forgeryMaterial: 'Incomplete Combustor',
        weeklyBossMaterial: 'Dreamless Feather',
      })
    })

    it('formats desktop sync notification payloads for success and failure outcomes', () => {
      const okPayload = buildSyncNotificationPayload({
        success: true,
        summary: { totalCharacters: 61, totalWeapons: 87, totalConflicts: 0 },
        diff: { newCharacters: ['Lynae'], updatedCharacters: [], newWeapons: [], removedCharacters: [] },
      })
      expect(okPayload.isError).toBe(false)
      expect(okPayload.title).toContain('Sync Complete')
      expect(okPayload.body).toContain('61 characters and 87 weapons')
      expect(okPayload.body).toContain('+1 new character')

      const upToDatePayload = buildSyncNotificationPayload({
        success: true,
        upToDate: true,
        summary: { totalCharacters: 61, totalWeapons: 87, totalConflicts: 0 },
      })
      expect(upToDatePayload.isError).toBe(false)
      expect(upToDatePayload.title).toContain('Up to Date')
      expect(upToDatePayload.body).toContain('already up to date')

      const errPayload = buildSyncNotificationPayload({ success: false, reason: 'No source reachable' })
      expect(errPayload.isError).toBe(true)
      expect(errPayload.title).toContain('Sync Failed')
      expect(errPayload.body).toContain('No source reachable')
    })
  })
})
