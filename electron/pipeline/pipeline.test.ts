import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import fs from 'fs'
import path from 'path'
import os from 'os'

// @ts-expect-error CJS modules
import { PoliteFetcher, DEFAULT_USER_AGENT } from './fetcher.cjs'
// @ts-expect-error CJS modules
import akademiyaParser from './parsers/akademiyaParser.cjs'
// @ts-expect-error CJS modules
import arabwuwaParser from './parsers/arabwuwaParser.cjs'
// @ts-expect-error CJS modules
import bossParser from './parsers/bossParser.cjs'
// @ts-expect-error CJS modules
import game8Parser from './parsers/game8Parser.cjs'
// @ts-expect-error CJS modules
import wuwaIdsParser from './parsers/wuwaIdsParser.cjs'
// @ts-expect-error CJS modules
import { normalizeCharacters, normalizeWeapons, normalizeBosses, toSlug, normalizeElement, normalizeWeaponType } from './normalizer.cjs'
// @ts-expect-error CJS modules
import { mergeDatasets } from './mergeEngine.cjs'
// @ts-expect-error CJS modules
import { saveSourceCache, loadSourceCache, saveUnifiedDataset, loadUnifiedDataset, saveConflicts } from './atomicStorage.cjs'
// @ts-expect-error CJS modules
import { runSyncPipeline, keepOnlyExistingBundledImages, validateCandidate } from './pipeline.cjs'
// @ts-expect-error CJS modules
import { transformResonanceDataset } from './datasetTransform.cjs'
// @ts-expect-error CJS modules
import { buildSyncNotificationPayload } from '../dataService.cjs'
// @ts-expect-error CJS modules
import { extractImageUrl, extractHtmlImageUrls } from './parsers/imageUtils.cjs'
// @ts-expect-error CJS modules
import { cacheRemoteAssets } from './pipeline.cjs'

describe('Data Pipeline — Parsers on Saved Fixtures', () => {
  const fixturesDir = path.join(__dirname, 'fixtures')

  it('parses Akademiya characters from HTML fixture', () => {
    const html = fs.readFileSync(path.join(fixturesDir, 'akademiya-characters-sample.html'), 'utf8')
    const characters = akademiyaParser.parseCharacters(html)

    expect(characters.length).toBe(3)
    expect(characters.every((character: any) => character.imageUrl?.startsWith('https://'))).toBe(true)
    const jiyan = characters.find((c: any) => c.name === 'Jiyan')
    expect(jiyan).toBeDefined()
    expect(jiyan.rawId).toBe(1404)
    expect(jiyan.element).toBe('Aero')
    expect(jiyan.weaponType).toBe('Broadblade')
    expect(jiyan.rarity).toBe(5)
  })

  it('parses character records across multiple Akademiya RSC initialData blocks', () => {
    const html = [
      '<script>self.__next_f.push([1,"initialData:[{\\"characterId\\":1,\\"name\\":\\"First\\"}]"])</script>',
      '<script>self.__next_f.push([1,"initialData:[{\\"characterId\\":2,\\"name\\":\\"Second\\"}]"])</script>',
    ].join('')
    expect(akademiyaParser.parseCharacters(html).map((character: any) => character.name)).toEqual(['First', 'Second'])
  })

  it('parses Akademiya weapons and echoes from HTML fixtures', () => {
    const weaponHtml = fs.readFileSync(path.join(fixturesDir, 'akademiya-weapons-sample.html'), 'utf8')
    const weapons = akademiyaParser.parseWeapons(weaponHtml)
    expect(weapons.length).toBe(3)
    expect(weapons.some((w: any) => w.name === 'Verdant Summit')).toBe(true)

    const echoHtml = fs.readFileSync(path.join(fixturesDir, 'akademiya-equipments-sample.html'), 'utf8')
    const echoes = akademiyaParser.parseEquipments(echoHtml)
    expect(echoes.length).toBe(2)
    expect(echoes.some((e: any) => e.name === 'Crownless')).toBe(true)
  })

  it('parses Akademiya enemy records using monsterId, icon, and echoClass fields', () => {
    const html = '<script>self.__next_f.push([1,"initialData:[{\\"monsterId\\":340000261,\\"name\\":\\"Desolate Apparition\\",\\"icon\\":\\"UIResources/Common/Image/IconMonsterHead/T_IconMonsterHead_34026_UI.webp\\",\\"echoClass\\":{\\"classId\\":3,\\"text\\":\\"Overlord Class\\"}}]"])</script>'
    const bosses = akademiyaParser.parseBosses(html)
    expect(bosses).toEqual([
      expect.objectContaining({
        rawId: 340000261,
        name: 'Desolate Apparition',
        category: 'Overlord Class',
        imageUrl: 'https://wuwa.akademiya.app/UIResources/Common/Image/IconMonsterHead/T_IconMonsterHead_34026_UI.webp',
      }),
    ])
  })

  it('parses ArabWuWa characters and weapons from JSON fixtures', () => {
    const charJson = fs.readFileSync(path.join(fixturesDir, 'arabwuwa-characters-sample.json'), 'utf8')
    const chars = arabwuwaParser.parseCharacters(charJson)
    expect(chars.length).toBe(2)
    expect(chars.every((character: any) => character.imageUrl?.startsWith('https://'))).toBe(true)
    expect(chars[0].name).toBe('Jiyan')
    expect(chars[0].element).toBe('Aero')
    expect(chars[0].weaponType).toBe('Broadblade')

    const weaponJson = fs.readFileSync(path.join(fixturesDir, 'arabwuwa-weapons-sample.json'), 'utf8')
    const weapons = arabwuwaParser.parseWeapons(weaponJson)
    expect(weapons.length).toBe(2)
    expect(weapons[0].name).toBe('Verdant Summit')
    expect(weapons[0].weaponType).toBe('Broadblade')
  })

  it('parses ArabWuWa nested image fields from the live schema shape', () => {
    const characters = arabwuwaParser.parseCharacters([{
      id: 'suoming',
      name: 'Souming',
      element: 'electro',
      weapon: 'sword',
      stars: 5,
      images: {
        small: '/images/characters-profile/suoming.webp',
        mid: '/images/characters-profile/suoming.webp',
        filter_image: '/images/characters-profile/suoming-filter.webp',
      },
    }])
    const weapons = arabwuwaParser.parseWeapons([{
      id: 'unspoken-rue',
      name: 'Unspoken Rue',
      rarity: 5,
      type: 'sword',
      image: '/images/weapons/unspoken-rue.webp',
      imagebig: '/images/weapons/unspoken-rue-big.webp',
    }])
    expect(characters[0].imageUrl).toBe('https://arabwuwa.com/images/characters-profile/suoming.webp')
    expect(weapons[0].imageUrl).toBe('https://arabwuwa.com/images/weapons/unspoken-rue.webp')
  })

  it('normalizes boss defaults and filters common Akademiya enemies', () => {
    const raw = akademiyaParser.parseBosses('<script>self.__next_f.push([1,"initialData:[{\\"monsterId\\":1,\\"name\\":\\"Common Mob\\",\\"icon\\":\\"mob.webp\\",\\"echoClass\\":{\\"text\\":\\"Standard Class\\"}},{\\"monsterId\\":2,\\"name\\":\\"Overlord Boss\\",\\"icon\\":\\"boss.webp\\",\\"echoClass\\":{\\"text\\":\\"Overlord Class\\"}}]"])</script>')
    expect(raw.map((boss: any) => boss.name)).toEqual(['Overlord Boss'])

    const normalized = normalizeBosses([{ id: 'partial', name: 'Partial Boss' }])
    expect(normalized[0]).toMatchObject({
      category: 'Unknown',
      type: 'Unknown',
      endgameModes: [],
      weaknesses: [],
      resistances: [],
      drops: [],
      tactics: [],
    })
  })

  it('deduplicates colon variant reference names against the canonical character', () => {
    const merged = mergeDatasets({
      akademiyaCharacters: [{
        id: 'yangyang',
        name: 'Yangyang',
        imageUrl: 'https://example.test/yangyang.webp',
      }],
      wuwaIdsCharacters: [{ name: 'Yangyang: Xuanling' }],
    })
    expect(merged.characters.map((character: any) => character.name)).toEqual(['Yangyang'])
  })

  it('parses Game8 table rows and boss HTML fixtures without data attributes', () => {
    const html = `
      <table>
        <tr><th>Name</th><th>Image</th></tr>
        <tr><td><a href="/games/Wuthering-Waves/characters/jiyan">Jiyan</a></td><td><img data-src="/images/jiyan.webp" alt="Jiyan"></td></tr>
        <tr><td><a href="/games/Wuthering-Waves/bosses/dreamless">Dreamless</a> Overlord</td><td><img src="/images/dreamless.webp" alt="Dreamless"></td></tr>
      </table>
    `
    expect(game8Parser.parseCharacters(html)).toMatchObject([
      { name: 'Jiyan', imageUrl: 'https://game8.co/images/jiyan.webp' },
      { name: 'Dreamless', imageUrl: 'https://game8.co/images/dreamless.webp' },
    ])
    expect(bossParser.parseBossesHtml(html)).toMatchObject([
      { name: 'Jiyan', imageUrl: 'https://wuwa.akademiya.app/images/jiyan.webp' },
      { name: 'Dreamless', imageUrl: 'https://wuwa.akademiya.app/images/dreamless.webp' },
    ])
  })

  it('parses boss categories, elements, drops, and images from JSON fixtures', () => {
    const bosses = bossParser.parseBosses({
      bosses: [
        {
          id: 'weekly-1',
          name: 'Example Weekly Boss',
          element: 'Aero',
          category: 'Weekly',
          drops: [{ name: 'Weekly Material' }],
          images: { large: 'https://example.test/weekly.png' },
        },
      ],
    })

    expect(bosses).toEqual([
      expect.objectContaining({
        rawId: 'weekly-1',
        name: 'Example Weekly Boss',
        element: 'Aero',
        category: 'Weekly',
        drops: ['Weekly Material'],
        imageUrl: 'https://example.test/weekly.png',
      }),
    ])
  })

  it('parses Game8 character, weapon, and boss cards with high-resolution images', () => {
    const html = `
      <article data-character-name="Aalto" data-character-id="aalto">
        <img data-src="/_next/image?url=https%3A%2F%2Fcdn.game8.co%2Faalto.png&w=640&q=75">
        <span>4 Star Aero Pistols</span>
      </article>
      <article data-weapon-name="Static Mist" data-weapon-id="static-mist">
        <img srcset="https://cdn.game8.co/static-mist.webp 2x">
        <span>5 Star Pistols</span>
      </article>
      <article data-boss-name="Dreamless" data-boss-id="dreamless">
        <img data-original="https://cdn.game8.co/dreamless.jpg">
        <span>Overlord</span>
      </article>
    `
    expect(game8Parser.parseCharacters(html)[0]).toMatchObject({
      name: 'Aalto',
      rarity: 4,
      element: 'Aero',
      weaponType: 'Pistols',
      imageUrl: 'https://cdn.game8.co/aalto.png',
    })
    expect(game8Parser.parseWeapons(html)[0].imageUrl).toBe('https://cdn.game8.co/static-mist.webp')
    expect(game8Parser.parseBosses(html)[0]).toMatchObject({
      name: 'Dreamless',
      category: 'Overlord',
      imageUrl: 'https://cdn.game8.co/dreamless.jpg',
    })
  })

  it('resolves RSC, JSON, and HTML image fields against verified source origins', () => {
    expect(extractImageUrl({ assets: { image: '/icons/jiyan.webp' } }, 'https://wuwa.akademiya.app/en/characters'))
      .toBe('https://wuwa.akademiya.app/icons/jiyan.webp')
    expect(extractImageUrl({ images: { small: 'icons/jiyan.webp' } }, 'https://arabwuwa.com/data/characters.json'))
      .toBe('https://arabwuwa.com/data/icons/jiyan.webp')
    expect(extractHtmlImageUrls(
      '<img data-src="/icons/jiyan.webp"><img srcset="icons/jiyan@2x.webp 2x">',
      'https://wuwa.akademiya.app/en/characters'
    )).toEqual([
      'https://wuwa.akademiya.app/icons/jiyan.webp',
      'https://wuwa.akademiya.app/en/icons/jiyan@2x.webp',
    ])
    expect(extractImageUrl({
      src: '/_next/image?url=https%3A%2F%2Fcdn.game8.co%2Fjiyan.png&w=640&q=75',
    }, 'https://game8.co/games/Wuthering-Waves')).toBe('https://cdn.game8.co/jiyan.png')
  })

  it('maps successfully cached remote assets to resonance-asset URLs', async () => {
    const records = [{ name: 'Jiyan', imageUrl: 'https://cdn.example.test/jiyan.webp' }]
    const normalized = [{ id: 'jiyan', name: 'Jiyan', imageUrl: '/images/wuwa/characters/jiyan.svg' }]
    const fetcher = {
      downloadImage: async (_url: string, destination: string) => {
        fs.mkdirSync(path.dirname(destination), { recursive: true })
        fs.writeFileSync(destination, 'cached')
        return { success: true, path: destination }
      },
    }

    await cacheRemoteAssets(fetcher, 'C:\\resonance-user-data', records, normalized, 'characters')

    expect(normalized[0].imageUrl).toBe('resonance-asset://characters/jiyan.webp')
  })

  it('caches assets with bounded concurrency and skips files already on disk', async () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'resonance-assets-test-'))
    const records = Array.from({ length: 14 }, (_, index) => ({
      name: `Character ${index}`,
      imageUrl: `https://cdn.example.test/character-${index}.webp`,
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
    fs.rmSync(tempDir, { recursive: true, force: true })
  })

  it('returns promptly when an image downloader stalls', async () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'resonance-stall-test-'))
    const records = [{ name: 'Jiyan', imageUrl: 'https://cdn.example.test/jiyan.webp' }]
    const normalized: Array<{ id: string; name: string; imageUrl?: string }> = [{ id: 'jiyan', name: 'Jiyan' }]
    const fetcher = {
      downloadImage: () => new Promise(() => undefined),
    }
    const startedAt = Date.now()

    await cacheRemoteAssets(fetcher, tempDir, records, normalized, 'characters', 1, 10)

    expect(Date.now() - startedAt).toBeLessThan(500)
    expect(normalized[0].imageUrl).toBeUndefined()
    fs.rmSync(tempDir, { recursive: true, force: true })
  })

  it('parses wuwa-ids markdown tables and identifies test weapons', () => {
    const markdown = '| ID | Name |\n|----|------|\n| `1102` | Sanhua |\n| `1103` | Baizhi |'
    const parsed = wuwaIdsParser.parseMarkdownTable(markdown)
    expect(parsed.length).toBe(2)
    expect(parsed[0].rawId).toBe(1102)
    expect(parsed[0].name).toBe('Sanhua')

    expect(wuwaIdsParser.isTestOrTrainingWeapon('Training Sword')).toBe(true)
    expect(wuwaIdsParser.isTestOrTrainingWeapon('Tyro Broadblade')).toBe(true)
    expect(wuwaIdsParser.isTestOrTrainingWeapon('Test1-Short Sword')).toBe(true)
    expect(wuwaIdsParser.isTestOrTrainingWeapon('Verdant Summit')).toBe(false)
  })
})

describe('Data Pipeline — Normalization & Incomplete Character Handling', () => {
  it('preserves established roles for seed characters and isolates new characters', () => {
    const seedMap = {
      jiyan: {
        id: 'jiyan',
        name: 'Jiyan',
        element: 'Aero',
        weaponType: 'Broadblade',
        rarity: 'S',
        roles: ['main-dps'],
        synergyTags: ['aero-dmg', 'broadblade-atk'],
        dataComplete: true,
      },
    }

    const rawList = [
      { rawId: 1404, name: 'Jiyan', element: 'Aero', weaponType: 'Broadblade', rarity: 5 },
      { rawId: 9999, name: 'Future Unreleased', element: 'Glacio', weaponType: 'Sword', rarity: 5 },
    ]

    const normalized = normalizeCharacters(rawList, seedMap, 'Akademiya Test')
    expect(normalized.length).toBe(2)

    // Jiyan (established)
    const jiyan = normalized.find((c: any) => c.id === 'jiyan')
    expect(jiyan.dataComplete).toBe(true)
    expect(jiyan.roles).toEqual(['main-dps'])
    expect(jiyan.synergyTags).toContain('aero-dmg')

    // Future Unreleased (new resonator)
    const newChar = normalized.find((c: any) => c.name === 'Future Unreleased')
    expect(newChar.dataComplete).toBe(false)
    expect(newChar.roles).toEqual([])
    expect(newChar.synergyTags).toEqual([])
    expect(newChar.notes).toMatch(/combat roles and rotation pending community verification/i)
    // F-04 reversed: no fake placeholder build objects
    expect(newChar.build).toBeUndefined()
  })

  it('deduplicates source-specific aliases by canonical character name', () => {
    const normalized = normalizeCharacters([
      { rawId: 1, slug: 'luuk-herssen-plus', name: '+Luuk Herssen', element: 'Aero', weaponType: 'Sword', rarity: 5 },
      { rawId: 2, slug: 'luuk-herssen', name: 'Luuk Herssen', element: 'Aero', weaponType: 'Sword', rarity: 5 },
    ])
    expect(normalized).toHaveLength(1)
    expect(normalized[0].id).toBe('luuk-herssen')
  })

  it('filters non-character assets from the normalized roster', () => {
    const normalized = normalizeCharacters([
      { rawId: 1, name: 'Jiyan', element: 'Aero', weaponType: 'Broadblade', rarity: 5 },
      { rawId: 2, name: 'Hachikun Banner', element: 'Aero', weaponType: 'Sword', rarity: 5 },
      { rawId: 3, name: 'Camera App Icon', element: 'Spectro', weaponType: 'Rectifier', rarity: 4 },
      { rawId: 4, name: 'Incomplete Asset', rarity: 5 },
    ])

    expect(normalized.map((character: { name: string }) => character.name)).toEqual(['Jiyan'])
  })

  it('does not use external CDN hotlinks and defaults to local SVG path', () => {
    const characters = normalizeCharacters([
      { rawId: 1, name: 'Lily', element: 'Spectro', weaponType: 'Pistols', rarity: 5 },
      { rawId: 2, name: 'Rover: Spectro', element: 'Spectro', weaponType: 'Sword', rarity: 5 },
    ])
    const bosses = normalizeBosses([{ rawId: 340000261, name: 'Desolate Apparition', category: 'Overlord' }])

    expect(characters.find((character: any) => character.name === 'Lily').imageUrl).toBe('/images/wuwa/characters/lily.svg')
    expect(bosses[0].imageUrl).toBe('/images/wuwa/bosses/desolate-apparition.svg')
  })

  it('normalizes bosses to stable IDs and removes duplicate names', () => {
    const normalized = normalizeBosses([
      { rawId: 'a', name: 'Dreamless', category: 'Overlord' },
      { rawId: 'b', name: 'Dreamless', category: 'Overlord' },
    ])
    expect(normalized).toHaveLength(1)
    expect(normalized[0].id).toBe('dreamless')
  })

  it('drops training, tyro, and test weapons during normalization', () => {
    const rawWeapons = [
      { name: 'Training Sword', weaponType: 'Sword', rarity: 1 },
      { name: 'Tyro Broadblade', weaponType: 'Broadblade', rarity: 2 },
      { name: 'Verdant Summit', weaponType: 'Broadblade', rarity: 5 },
    ]

    const normalized = normalizeWeapons(rawWeapons, 'Akademiya')
    expect(normalized.length).toBe(1)
    expect(normalized[0].name).toBe('Verdant Summit')
    expect(normalized[0].rarity).toBe('S')
  })
})

describe('Data Pipeline — Merge Engine & Conflicts', () => {
  it('logs conflicts and applies explicit priority rules when sources disagree', () => {
    const akademiyaChars = [
      { id: 'jiyan', name: 'Jiyan', element: 'Aero', weaponType: 'Broadblade', rarity: 'S' },
    ]
    const arabwuwaChars = [
      // Disagreement: ArabWuWa lists Glacio instead of Aero
      { id: 'jiyan', name: 'Jiyan', element: 'Glacio', weaponType: 'Broadblade', rarity: 'S' },
    ]

    const result = mergeDatasets({
      akademiyaCharacters: akademiyaChars,
      arabwuwaCharacters: arabwuwaChars,
    })

    expect(result.characters.length).toBe(1)
    expect(result.characters[0].element).toBe('Aero') // Primary wins
    expect(result.conflicts.length).toBe(1)
    expect(result.conflicts[0].field).toBe('element')
    expect(result.conflicts[0].source1.value).toBe('Aero')
    expect(result.conflicts[0].source2.value).toBe('Glacio')
    expect(result.conflicts[0].rule).toBe('PRIORITY_PRIMARY_WINS')
  })

  it('merges fetched bosses before falling back to previous or seed bosses', () => {
    const result = mergeDatasets({
      akademiyaBosses: [{ id: 'dreamless', name: 'Dreamless' }],
      previousBosses: [{ id: 'heron', name: 'Impermanence Heron' }],
      seedBosses: [{ id: 'crownless', name: 'Crownless' }],
    })

    expect(result.bosses).toEqual([{ id: 'dreamless', name: 'Dreamless' }])
  })

  it('preserves a valid bundled portrait when incoming sources have no usable image', () => {
    const result = mergeDatasets({
      akademiyaCharacters: [{
        id: 'yinlin',
        name: 'Yinlin',
        imageUrl: '/images/wuwa/characters/yinlin.svg',
      }],
      arabwuwaCharacters: [{ id: 'yinlin', name: 'Yinlin', imageUrl: '' }],
      game8Characters: [{ id: 'yinlin', name: 'Yinlin', imageUrl: 'not-an-image' }],
    })

    expect(result.characters[0].imageUrl).toBe('/images/wuwa/characters/yinlin.svg')
  })

  it('uses Game8 portraits when a primary record has no usable image', () => {
    const result = mergeDatasets({
      akademiyaCharacters: [{ id: 'aalto', name: 'Aalto' }],
      game8Characters: [{ id: 'aalto', name: 'Aalto', imageUrl: 'resonance-asset://characters/aalto.png' }],
      akademiyaWeapons: [{ id: 'static-mist', name: 'Static Mist' }],
      game8Weapons: [{ id: 'static-mist', name: 'Static Mist', imageUrl: 'resonance-asset://weapons/static-mist.webp' }],
    })
    expect(result.characters[0].imageUrl).toBe('resonance-asset://characters/aalto.png')
    expect(result.weapons[0].imageUrl).toBe('resonance-asset://weapons/static-mist.webp')
  })

  it('adds missing resonators from the live ID reference without duplicating seed aliases', () => {
    const result = mergeDatasets({
      seedMap: { jiyan: { id: 'jiyan', name: 'Jiyan' } },
      akademiyaCharacters: [{ id: 'jiyan', name: 'Jiyan' }],
      wuwaIdsCharacters: [
        { rawId: 1404, name: 'Jiyan' },
        { rawId: 1901, name: '+Luuk Herssen', imageUrl: 'https://example.test/luuk-herssen.webp' },
      ],
    })
    expect(result.characters.map((character: any) => character.id)).toEqual(['jiyan', 'luuk-herssen'])
  })
})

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

    // Save update -> should create .bak
    const dataset2 = { version: '1.1.0', characters: [{ id: 'jiyan' }, { id: 'yinlin' }] }
    saveUnifiedDataset(tempDir, dataset2)

    expect(fs.existsSync(path.join(tempDir, 'dataset.bak.json'))).toBe(true)

    // Corrupt active dataset
    fs.writeFileSync(path.join(tempDir, 'dataset.json'), '{corrupt...', 'utf8')

    // Load should roll back to dataset.bak.json
    const recovered = loadUnifiedDataset(tempDir)
    expect(recovered.rolledBack).toBe(true)
    expect(recovered.data.version).toBe('1.0.0')
  })
})

describe('Data Pipeline — End-to-End runSyncPipeline with Fixtures', () => {
  let tempDir: string
  const fixturesDir = path.join(__dirname, 'fixtures')

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'resonance-pipeline-e2e-'))
  })

  afterEach(() => {
    try {
      fs.rmSync(tempDir, { recursive: true, force: true })
    } catch {
      // Ignore cleanup error
    }
  })

  it('runs sync pipeline offline using fixtures and does not touch roster.json', async () => {
    // Create an initial user roster to verify isolation
    const initialRoster = { owned: { wuwa: { jiyan: { sequences: 2 } } }, activeGame: 'wuwa' }
    fs.writeFileSync(path.join(tempDir, 'roster.json'), JSON.stringify(initialRoster), 'utf8')

    const fixtures = {
      akademiyaCharactersHtml: fs.readFileSync(path.join(fixturesDir, 'akademiya-characters-sample.html'), 'utf8'),
      akademiyaWeaponsHtml: fs.readFileSync(path.join(fixturesDir, 'akademiya-weapons-sample.html'), 'utf8'),
      akademiyaEquipmentsHtml: fs.readFileSync(path.join(fixturesDir, 'akademiya-equipments-sample.html'), 'utf8'),
      arabwuwaCharactersJson: fs.readFileSync(path.join(fixturesDir, 'arabwuwa-characters-sample.json'), 'utf8'),
      arabwuwaWeaponsJson: fs.readFileSync(path.join(fixturesDir, 'arabwuwa-weapons-sample.json'), 'utf8'),
    }

    const seedSnapshot = {
      data: {
        characters: [
          { id: 'jiyan', name: 'Jiyan', roles: ['main-dps'], synergyTags: ['aero-dmg'], dataComplete: true },
        ],
      },
    }

    const report = await runSyncPipeline({
      userDataPath: tempDir,
      fixtures,
      seedSnapshot,
      offlineOnly: true,
    })

    expect(report.success).toBe(true)
    expect(report.sources.length).toBeGreaterThanOrEqual(2)
    expect(report.summary.totalCharacters).toBeGreaterThan(0)
    expect(report.summary.totalWeapons).toBeGreaterThan(0)

    // Verify dataset.json and conflicts.json were created
    expect(fs.existsSync(path.join(tempDir, 'dataset.json'))).toBe(true)
    expect(fs.existsSync(path.join(tempDir, 'conflicts.json'))).toBe(true)

    // CRITICAL REQUIREMENT: roster.json must NOT be modified or corrupted
    const rosterAfterSync = JSON.parse(fs.readFileSync(path.join(tempDir, 'roster.json'), 'utf8'))
    expect(rosterAfterSync).toEqual(initialRoster)
  })

  it('resolves and caches images into candidate before single atomic write (B3)', async () => {
    const fixtures = {
      akademiyaCharactersHtml: fs.readFileSync(path.join(fixturesDir, 'akademiya-characters-sample.html'), 'utf8'),
      akademiyaWeaponsHtml: fs.readFileSync(path.join(fixturesDir, 'akademiya-weapons-sample.html'), 'utf8'),
    }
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
      fixtures,
      offlineOnly: false,
      fetcher,
      onAssetsUpdated: () => {
        assetsUpdatedCalled = true
      },
    })

    expect(report.success).toBe(true)
    expect(assetsUpdatedCalled).toBe(true)
    expect(report.summary.totalCharacters).toBeGreaterThan(0)
    expect(report.summary.totalWeapons).toBeGreaterThan(0)

    const saved = loadUnifiedDataset(tempDir)
    const cachedImages = [...saved.data.characters, ...saved.data.weapons]
      .filter((record) => record.imageUrl?.startsWith('resonance-asset://'))
    expect(cachedImages.length).toBeGreaterThan(0)
  })

  it('correctly slugs multi-word names with hyphens matching seed IDs (B-04)', () => {
    expect(toSlug('Xiangli Yao')).toBe('xiangli-yao')
    expect(toSlug('Rover (Spectro)')).toBe('rover-spectro')
    expect(toSlug('Abyss Surges')).toBe('abyss-surges')
    expect(toSlug('Broadblade#41')).toBe('broadblade-41')
  })

  it('parses RSC initialData with brackets embedded inside JSON strings (B-11)', () => {
    const htmlWithEmbeddedBrackets = `
      self.__next_f.push([1, "1:{\\"initialData\\":[{\\"characterId\\":999,\\"name\\":\\"Special [Beta] Resonator\\",\\"element\\":{\\"text\\":\\"Havoc\\"},\\"weapon\\":{\\"text\\":\\"Sword\\"},\\"rarity\\":5}]}"]);
    `
    const parsed = akademiyaParser.parseCharacters(htmlWithEmbeddedBrackets)
    expect(parsed.length).toBe(1)
    expect(parsed[0].name).toBe('Special [Beta] Resonator')
    expect(parsed[0].element).toBe('Havoc')
  })

  it('does not invent data defaults for unknown element or weapon types (B-07)', () => {
    expect(normalizeElement('NonExistentElement')).toBeUndefined()
    expect(normalizeElement('')).toBeUndefined()
    expect(normalizeWeaponType('UnknownWeapon')).toBeUndefined()
    expect(normalizeWeaponType('')).toBeUndefined()
  })

  it('carries forward previous echoes and bosses when sync does not scrape them (B-05)', async () => {
    const initialDataset = {
      version: '1.0.0',
      characters: [{ id: 'jiyan', name: 'Jiyan' }],
      weapons: [{ id: 'verdant-summit', name: 'Verdant Summit' }],
      echoes: [{ id: 'sierra-gale', name: 'Sierra Gale' }],
      bosses: [{ id: 'impermanence-heron', name: 'Impermanence Heron' }],
    }
    saveUnifiedDataset(tempDir, initialDataset)

    const fixtures = {
      akademiyaCharactersHtml: fs.readFileSync(path.join(fixturesDir, 'akademiya-characters-sample.html'), 'utf8'),
      akademiyaWeaponsHtml: fs.readFileSync(path.join(fixturesDir, 'akademiya-weapons-sample.html'), 'utf8'),
    }

    const report = await runSyncPipeline({
      userDataPath: tempDir,
      fixtures,
      offlineOnly: true,
    })

    expect(report.success).toBe(true)
    const saved = loadUnifiedDataset(tempDir)
    expect(saved.data.echoes.length).toBe(1)
    expect(saved.data.echoes[0].name).toBe('Sierra Gale')
    expect(saved.data.bosses.length).toBe(1)
    expect(saved.data.bosses[0].name).toBe('Impermanence Heron')
  })

  it('restores seed weapons, echoes, and bosses when an active dataset has empty collections', async () => {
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

    const report = await runSyncPipeline({
      userDataPath: tempDir,
      fixtures: {},
      seedSnapshot,
      offlineOnly: true,
    })

    expect(report.success).toBe(true)
    const saved = loadUnifiedDataset(tempDir, seedSnapshot)
    expect(saved.data.weapons).toHaveLength(1)
    expect(saved.data.bosses).toHaveLength(1)
  })

  it('keeps existing bundled images and removes truly missing ones with bundledRoots option (A5)', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'resonance-bundled-roots-'))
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

    fs.rmSync(tempDir, { recursive: true, force: true })
  })

  it('filters out junk entities matching NON_CHARACTER_NAME_PATTERNS during character normalization (A7)', () => {
    const raw = [
      { name: 'Jiyan', element: 'Aero', weaponType: 'Broadblade', rarity: 5 },
      { name: 'Hachikun Promo', element: 'Aero', weaponType: 'Broadblade', rarity: 5 },
      { name: 'Event Banner Announcement', element: 'Aero', weaponType: 'Broadblade', rarity: 5 },
      { name: 'Game Camera Asset', element: 'Aero', weaponType: 'Broadblade', rarity: 5 },
    ]
    const normalized = normalizeCharacters(raw)
    expect(normalized.length).toBe(1)
    expect(normalized[0].name).toBe('Jiyan')
  })

  describe('Phase B — Pipeline Safety, Mutex, Validation, Politeness', () => {
    // B1: Total-failure rule
    it('total-failure rule: returns failure and writes nothing if all sources fail (B1)', async () => {
      const initialDataset = {
        schemaVersion: 1,
        version: '1.0.0-seed',
        updatedAt: '2026-01-01T00:00:00.000Z',
        characters: [{ id: 'jiyan', name: 'Jiyan' }],
        weapons: [],
        echoes: [],
        bosses: [],
      }
      const initialConflicts = [{ recordId: 'test', field: 'element' }]
      saveUnifiedDataset(tempDir, initialDataset)
      saveConflicts(tempDir, initialConflicts)

      const datasetPath = path.join(tempDir, 'dataset.json')
      const conflictsPath = path.join(tempDir, 'conflicts.json')
      const datasetBefore = fs.readFileSync(datasetPath, 'utf8')
      const conflictsBefore = fs.readFileSync(conflictsPath, 'utf8')

      // Mock fetcher that fails every request
      const failingFetcher = {
        fetch: vi.fn().mockResolvedValue({ success: false, error: 'Network error', status: 500 }),
        fetchGame8: vi.fn().mockResolvedValue({
          characters: { success: false, error: 'Game8 network error' },
          weapons: { success: false, error: 'Game8 network error' },
          bosses: { success: false, error: 'Game8 network error' },
        }),
        fetchWuWaIds: vi.fn().mockResolvedValue({
          characters: { success: false, error: 'WuWa IDs network error' },
          weapons: { success: false, error: 'WuWa IDs network error' },
        }),
      }

      const report = await runSyncPipeline({
        userDataPath: tempDir,
        offlineOnly: false,
        fetcher: failingFetcher,
        bundledRoots: [tempDir],
      })

      expect(report.success).toBe(false)
      expect(report.reason).toBe('No source reachable; dataset unchanged')

      // Assert files are byte-identical before and after
      const datasetAfter = fs.readFileSync(datasetPath, 'utf8')
      const conflictsAfter = fs.readFileSync(conflictsPath, 'utf8')
      expect(datasetAfter).toBe(datasetBefore)
      expect(conflictsAfter).toBe(conflictsBefore)
    })

    // B2: validateCandidate tests (reject + accept cases)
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
        const result = validateCandidate(validPrev, validCandidate)
        expect(result.valid).toBe(true)
      })

      it('rejects when payload is not an object', () => {
        expect(validateCandidate(validPrev, null as any).valid).toBe(false)
        expect(validateCandidate(validPrev, undefined as any).valid).toBe(false)
      })

      it('rejects when any collection is not an array', () => {
        expect(validateCandidate(validPrev, { ...validCandidate, characters: null as any }).valid).toBe(false)
        expect(validateCandidate(validPrev, { ...validCandidate, weapons: {} as any }).valid).toBe(false)
        expect(validateCandidate(validPrev, { ...validCandidate, bosses: 'bad' as any }).valid).toBe(false)
        expect(validateCandidate(validPrev, { ...validCandidate, echoes: undefined as any }).valid).toBe(false)
      })

      it('rejects when a non-empty prev collection becomes empty in candidate', () => {
        expect(validateCandidate(validPrev, { ...validCandidate, characters: [] }).reason)
          .toContain('characters collection is empty')
        expect(validateCandidate(validPrev, { ...validCandidate, weapons: [] }).reason)
          .toContain('weapons collection is empty')
        expect(validateCandidate(validPrev, { ...validCandidate, bosses: [] }).reason)
          .toContain('bosses collection is empty')
        expect(validateCandidate(validPrev, { ...validCandidate, echoes: [] }).reason)
          .toContain('echoes collection is empty')
      })

      it('rejects when a collection count drops > 10%', () => {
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
        const result = validateCandidate(tenCharsPrev, eightCharsNext)
        expect(result.valid).toBe(false)
        expect(result.reason).toContain('>10% drop')
      })

      it('rejects when any record is missing string id or name', () => {
        const badId = {
          ...validCandidate,
          characters: [{ id: '', name: 'No ID' }, { id: 'c2', name: 'Char 2' }],
        }
        expect(validateCandidate(validPrev, badId).reason).toContain('missing non-empty string id')

        const badName = {
          ...validCandidate,
          weapons: [{ id: 'w1', name: '   ' }],
        }
        expect(validateCandidate(validPrev, badName).reason).toContain('missing non-empty string name')
      })

      it('rejects duplicate ids within a collection', () => {
        const dupCandidate = {
          ...validCandidate,
          characters: [
            { id: 'c1', name: 'First' },
            { id: 'c1', name: 'Duplicate' },
          ],
        }
        const result = validateCandidate(validPrev, dupCandidate)
        expect(result.valid).toBe(false)
        expect(result.reason).toContain('duplicate id "c1"')
      })

      it('rejects dataComplete: true characters missing element, weaponType, or rarity', () => {
        const missingElement = {
          ...validCandidate,
          characters: [
            { id: 'c1', name: 'C1', dataComplete: true, weaponType: 'Sword', rarity: 'S' },
            { id: 'c2', name: 'Char 2' },
          ],
        }
        expect(validateCandidate(validPrev, missingElement).reason).toContain('missing valid element')

        const missingWeapon = {
          ...validCandidate,
          characters: [
            { id: 'c1', name: 'C1', dataComplete: true, element: 'Aero', rarity: 'S' },
            { id: 'c2', name: 'Char 2' },
          ],
        }
        expect(validateCandidate(validPrev, missingWeapon).reason).toContain('missing valid weaponType')

        const missingRarity = {
          ...validCandidate,
          characters: [
            { id: 'c1', name: 'C1', dataComplete: true, element: 'Aero', weaponType: 'Sword' },
            { id: 'c2', name: 'Char 2' },
          ],
        }
        expect(validateCandidate(validPrev, missingRarity).reason).toContain('missing valid rarity')
      })
    })

    // B4: Check return values
    it('saveConflicts returns { success: true } or { success: false, error } (B4)', () => {
      expect(saveConflicts(tempDir, []).success).toBe(true)
      const failResult = saveConflicts(tempDir, 'invalid' as any)
      expect(failResult.success).toBe(false)
      expect(failResult.error).toBeDefined()
    })

    it('pipeline returns { success: false, error } if storage write fails (B4)', async () => {
      const fixturesDir = path.join(__dirname, 'fixtures')
      const fixtures = {
        akademiyaCharactersHtml: fs.readFileSync(path.join(fixturesDir, 'akademiya-characters-sample.html'), 'utf8'),
      }

      // Pass a path that is a file, causing atomic write to fail
      const invalidUserDataPath = path.join(tempDir, 'file-not-a-dir')
      fs.writeFileSync(invalidUserDataPath, 'blocking-file')

      const report = await runSyncPipeline({
        userDataPath: invalidUserDataPath,
        fixtures,
        offlineOnly: true,
      })

      expect(report.success).toBe(false)
      expect(report.error).toBeDefined()
    })

    // B5: Politeness
    it('PoliteFetcher enforces minimum 2000ms per-origin delay (B5)', () => {
      const fetcherLow = new PoliteFetcher({ delayMs: 500 })
      expect(fetcherLow.delayMs).toBe(2000)

      const fetcherDefault = new PoliteFetcher()
      expect(fetcherDefault.delayMs).toBe(2000)

      const fetcherHigher = new PoliteFetcher({ delayMs: 3000 })
      expect(fetcherHigher.delayMs).toBe(3000)
    })

    it('PoliteFetcher throttles consecutive requests to same origin by >= 2000ms using timers (B5)', async () => {
      vi.useFakeTimers()
      const fetcher = new PoliteFetcher({ delayMs: 2000 })
      const origin = 'https://example.com'
      fetcher.lastRequestTimes.set(origin, 1000)
      vi.setSystemTime(1500) // 500ms elapsed, 1500ms remaining

      let resolved = false
      const delayPromise = fetcher._enforceOriginDelay(`${origin}/path`).then(() => {
        resolved = true
      })

      // Fast-forward by 1400ms -> should not be resolved yet
      await vi.advanceTimersByTimeAsync(1400)
      expect(resolved).toBe(false)

      // Fast-forward remaining 150ms -> should resolve
      await vi.advanceTimersByTimeAsync(150)
      await delayPromise
      expect(resolved).toBe(true)
    })

    // B6: User-Agent format
    it('DEFAULT_USER_AGENT adheres strictly to format and contains no fabricated URL (B6)', () => {
      expect(DEFAULT_USER_AGENT).toMatch(/^ResonanceApp\/\d+\.\d+\.\d+ \(desktop fan tool\)$/)
      expect(DEFAULT_USER_AGENT).not.toContain('http')
      expect(DEFAULT_USER_AGENT).not.toContain('@')
      expect(DEFAULT_USER_AGENT).not.toContain('github.com')
    })

    // B7: schemaVersion and synced version format
    it('writes schemaVersion: 1 and synced-<date> version; loadUnifiedDataset handles old payloads (B7)', async () => {
      const fixturesDir = path.join(__dirname, 'fixtures')
      const fixtures = {
        akademiyaCharactersHtml: fs.readFileSync(path.join(fixturesDir, 'akademiya-characters-sample.html'), 'utf8'),
      }

      const report = await runSyncPipeline({
        userDataPath: tempDir,
        fixtures,
        offlineOnly: true,
      })

      expect(report.success).toBe(true)
      const dataset = loadUnifiedDataset(tempDir)
      expect(dataset.data.schemaVersion).toBe(1)
      expect(dataset.data.version).toMatch(/^synced-\d{4}-\d{2}-\d{2}/)

      // Legacy payload test: old payload without schemaVersion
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
      expect(legacyLoaded.data.characters.length).toBe(1)
    })

    it('syncs from resonance-data schema, builds all guides, and caches icons for all 4 categories', async () => {
      const sampleResonanceData = {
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
        fixtures: { resonanceDataJson: JSON.stringify(sampleResonanceData) },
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
      expect(saved.data.echoes[0].imageUrl).toBe('resonance-asset://echoes/havoc-eclipse.png')
      expect(saved.data.elements?.find((el: any) => el.id === 'aero')?.imageUrl).toBe('resonance-asset://elements/aero.png')
      expect(saved.data.echoes[0].twoPieceBonus).toBe('Havoc DMG +10%')
      expect(saved.data.builds.jiyan.bestWeapons[0].name).toBe('Verdant Summit')
      expect(progressEvents.some((p) => p.stage === 'assets')).toBe(true)
      expect(progressEvents[progressEvents.length - 1]).toMatchObject({ stage: 'complete', percent: 100 })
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

      const errPayload = buildSyncNotificationPayload({ success: false, reason: 'No source reachable' })
      expect(errPayload.isError).toBe(true)
      expect(errPayload.title).toContain('Sync Failed')
      expect(errPayload.body).toContain('No source reachable')
    })
  })
})
