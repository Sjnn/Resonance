/**
 * Canonical helper for slugifying character and weapon names into stable IDs.
 * Emits hyphens to match seed snapshot identifiers.
 * @param {string} name
 * @returns {string}
 */
function toSlug(name) {
  if (!name) return ''
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function toNameKey(name) {
  return String(name || '')
    .trim()
    .replace(/^\+/, '')
    .replace(/\s+/g, ' ')
    .toLowerCase()
}

function canonicalCharacterName(name) {
  return String(name || '').split(':')[0].trim()
}

function getRemoteImageUrl(record, existing) {
  const candidate = record?.remoteImageUrl || record?.imageUrl || existing?.remoteImageUrl
  return typeof candidate === 'string' && /^https:\/\//i.test(candidate) ? candidate : undefined
}

function createFallbackBuild(characterName, characterId) {
  return {
    characterId,
    characterName,
    roleSummary: 'Template guide pending verified community data.',
    bestWeapons: [{
      name: 'Pending verification',
      rarity: 'A',
      notes: 'No verified weapon recommendation is available yet.',
    }],
    bestEchoSets: [{
      setName: 'Pending verification',
      description: 'No verified Echo Sonata recommendation is available yet.',
    }],
    statPriorities: {
      cost4: ['Pending verification'],
      cost3: ['Pending verification'],
      cost1: ['Pending verification'],
      substats: ['Pending verification'],
    },
    skillPriority: ['Pending verification'],
    rotationGuide: {
      overview: 'Rotation guidance will be added after the character data is verified.',
      steps: ['Use this template as a placeholder until a sourced guide is available.'],
    },
    evidenceTier: 'placeholder',
    dataSource: 'Awaiting verified community data',
    lastUpdated: new Date().toISOString().slice(0, 10),
  }
}

const VALID_ELEMENTS = new Set(['Aero', 'Glacio', 'Electro', 'Fusion', 'Havoc', 'Spectro'])
const VALID_WEAPON_TYPES = new Set(['Sword', 'Broadblade', 'Pistols', 'Gauntlets', 'Rectifier'])
const DIRECT_CHARACTER_IMAGE_URLS = Object.freeze({
  lily: 'https://static.nanoka.cc/assets/ww/UIResources/Common/Image/IconRoleHead256/T_IconRoleHead256_77_UI.webp',
  suoming: 'https://static.nanoka.cc/assets/ww/UIResources/Common/Image/IconRoleHead256/T_IconRoleHead256_76_UI.webp',
  souming: 'https://static.nanoka.cc/assets/ww/UIResources/Common/Image/IconRoleHead256/T_IconRoleHead256_76_UI.webp',
  'rover-spectro': 'https://static.nanoka.cc/assets/ww/UIResources/Common/Image/IconRoleHead256/T_IconRoleHead256_5_UI.webp',
  'rover-havoc': 'https://static.nanoka.cc/assets/ww/UIResources/Common/Image/IconRoleHead256/T_IconRoleHead256_5_UI.webp',
})
const DIRECT_BOSS_IMAGE_URLS = Object.freeze({
  'desolate-apparition': 'https://wuwa.akademiya.app/UIResources/Common/Image/IconMonsterHead/T_IconMonsterHead_34026_UI.webp',
})
const NON_CHARACTER_NAME_PATTERNS = [
  /\bhachikun\b/i,
  /\b(?:camera|banner|logo|promo(?:tional)?|advert(?:isement)?|screenshot)\b/i,
  /\bapp(?:lication)?\s+(?:icon|banner|asset)\b/i,
  /\bevent\s+(?:asset|banner|icon)\b/i,
]

function getDirectCharacterImageUrl(record, existing) {
  const keys = [existing?.id, record?.slug, record?.name, canonicalCharacterName(record?.name)]
    .filter(Boolean)
    .map((value) => toSlug(value))
  return keys.map((key) => DIRECT_CHARACTER_IMAGE_URLS[key]).find(Boolean)
}

function getDirectBossImageUrl(name) {
  return DIRECT_BOSS_IMAGE_URLS[toSlug(name)]
}

/**
 * Normalizes rarity number (5, 4) into canonical Rarity ('S', 'A').
 * @param {number|string} rarity
 * @returns {'S'|'A'|undefined}
 */
function normalizeRarity(rarity) {
  const num = Number(rarity)
  if (num === 5) return 'S'
  if (num === 4) return 'A'
  if (rarity === 'S' || rarity === 'A') return rarity
  return undefined
}

/**
 * Normalizes an element string to canonical WuWa Element without inventing defaults.
 * @param {string} element
 * @returns {string|undefined}
 */
function normalizeElement(element) {
  if (!element) return undefined
  const clean = element.charAt(0).toUpperCase() + element.slice(1).toLowerCase()
  return VALID_ELEMENTS.has(clean) ? clean : undefined
}

/**
 * Normalizes a weapon type string to canonical WuWa WeaponType without inventing defaults.
 * @param {string} weaponType
 * @returns {string|undefined}
 */
function normalizeWeaponType(weaponType) {
  if (!weaponType) return undefined
  const clean = weaponType.charAt(0).toUpperCase() + weaponType.slice(1).toLowerCase()
  return VALID_WEAPON_TYPES.has(clean) ? clean : undefined
}

/**
 * Validates and normalizes raw character records into canonical Character objects.
 * Integrates known seed roles for established characters; isolates new characters with dataComplete: false.
 * @param {Array<object>} rawCharacters
 * @param {Record<string, object>} [seedMap] Existing verified characters by ID
 * @param {string} [sourceName]
 * @param {string} [sourceUrl]
 * @param {Record<number|string, string>} [aliasMap] Kuro rawId -> seed ID mapping
 * @returns {Array<import('../../src/engine/types').Character & { _provenance: object }>}
 */
function normalizeCharacters(rawCharacters, seedMap = {}, sourceName = 'Akademiya', sourceUrl = '', aliasMap = {}) {
  if (!Array.isArray(rawCharacters)) return []

  const fetchedAt = new Date().toISOString()

  return rawCharacters
    .filter((c) => c && c.name)
    .map((c) => {
      const canonicalName = canonicalCharacterName(c.name)
      const nameKey = toNameKey(canonicalName)
      const slug = toSlug(canonicalName)
      const sourceSlug = c.slug ? toSlug(c.slug) : slug
      const aliasSeedId =
        (c.rawId && aliasMap[c.rawId]) ||
        aliasMap[sourceSlug] ||
        aliasMap[slug] ||
        aliasMap[nameKey]
      const existing = (aliasSeedId && seedMap[aliasSeedId]) || seedMap[slug] || seedMap[sourceSlug]

      const element = normalizeElement(c.element || existing?.element)
      const weaponType = normalizeWeaponType(c.weaponType || c.weapon || existing?.weaponType)
      const rarity = normalizeRarity(c.rarity || c.stars || existing?.rarity)

      const elementTag = element ? element.toLowerCase() : 'unknown'
      const isComplete = Boolean(existing?.dataComplete && element && weaponType && rarity)

      if (existing && existing.dataComplete) {
        // Established character: maintain verified combat roles & synergy tags
        const directImageUrl = getDirectCharacterImageUrl(c, existing)
        return {
          id: existing.id || slug,
          name: existing.name || canonicalName,
          imageUrl: directImageUrl || existing.imageUrl || c.imageUrl || c.iconUrl || `/images/wuwa/characters/${existing.id || slug}.svg`,
          remoteImageUrl: directImageUrl || getRemoteImageUrl(c, existing),
          build: existing.build || createFallbackBuild(existing.name || canonicalName, existing.id || slug),
          game: 'wuwa',
          element,
          weaponType,
          rarity: rarity || existing.rarity,
          roles: existing.roles || ['flex'],
          synergyTags: existing.synergyTags || [],
          elementTags: existing.elementTags?.length ? existing.elementTags : [elementTag],
          rotationType: existing.rotationType,
          dataComplete: isComplete,
          dataSource: `${sourceName} + Seed Verified (${fetchedAt.slice(0, 10)})`,
          notes: existing.notes,
          _provenance: {
            source: sourceName,
            url: sourceUrl,
            rawId: c.rawId,
            fetchedAt,
          },
        }

      }

      // New or unverified character: dataComplete: false, empty roles & synergy tags
      const directImageUrl = getDirectCharacterImageUrl(c)
      return {
        id: slug,
        name: canonicalName,
        imageUrl: directImageUrl || c.imageUrl || c.iconUrl || `/images/wuwa/characters/${slug}.svg`,
        remoteImageUrl: directImageUrl || getRemoteImageUrl(c),
        build: createFallbackBuild(canonicalName, slug),
        game: 'wuwa',
        element,
        weaponType,
        rarity,
        roles: [],
        synergyTags: [],
        elementTags: [elementTag],
        dataComplete: false,
        dataSource: `${sourceName} (${fetchedAt.slice(0, 10)})`,
        notes: 'Newly synchronized resonator; combat roles and rotation pending community verification.',
        _provenance: {
          source: sourceName,
          url: sourceUrl,
          rawId: c.rawId,
          fetchedAt,
        },
      }
    })
    .filter((character) => (
      !NON_CHARACTER_NAME_PATTERNS.some((pattern) => pattern.test(character.name)) &&
      Boolean(character.dataComplete || (character.element && character.weaponType && character.rarity))
    ))
    .filter((character, index, characters) => characters.findIndex((item) => item.id === character.id) === index)
}

/**
 * Normalizes boss records without assigning unsupported combat data.
 * @param {Array<object>} rawBosses
 * @param {string} [sourceName]
 * @param {string} [sourceUrl]
 * @returns {Array<object>}
 */
function normalizeBosses(rawBosses, sourceName = 'Akademiya', sourceUrl = '') {
  if (!Array.isArray(rawBosses)) return []

  const fetchedAt = new Date().toISOString()
  const seen = new Set()
  return rawBosses
    .filter((boss) => boss && boss.name)
    .map((boss) => {
      const name = String(boss.name).trim()
      const id = toSlug(name)
      return {
        id,
        name,
        element: normalizeElement(boss.element),
        category: String(boss.category || boss.type || 'Unknown'),
        type: String(boss.type || boss.category || 'Unknown'),
        endgameModes: Array.isArray(boss.endgameModes) ? boss.endgameModes : [],
        weaknesses: Array.isArray(boss.weaknesses) ? boss.weaknesses : [],
        resistances: Array.isArray(boss.resistances) ? boss.resistances : [],
        drops: Array.isArray(boss.drops) ? boss.drops : [],
        description: typeof boss.description === 'string' ? boss.description : undefined,
        tactics: Array.isArray(boss.tactics) ? boss.tactics : [],
        imageUrl: boss.imageUrl || getDirectBossImageUrl(name) || `/images/wuwa/bosses/${id}.svg`,
        remoteImageUrl: getRemoteImageUrl(boss) || getDirectBossImageUrl(name),
        game: 'wuwa',
        dataSource: `${sourceName} (${fetchedAt.slice(0, 10)})`,
        _provenance: { source: sourceName, url: sourceUrl, rawId: boss.rawId, fetchedAt },
      }
    })
    .filter((boss) => {
      if (seen.has(boss.id)) return false
      seen.add(boss.id)
      return true
    })
}

/**
 * Validates and normalizes raw weapons, dropping test/training weapons.
 * @param {Array<object>} rawWeapons
 * @param {string} [sourceName]
 * @param {string} [sourceUrl]
 * @returns {Array<import('../../src/engine/types').Weapon & { _provenance: object }>}
 */
function normalizeWeapons(rawWeapons, sourceName = 'Akademiya', sourceUrl = '') {
  if (!Array.isArray(rawWeapons)) return []

  const fetchedAt = new Date().toISOString()
  const validWeapons = []
  const seenIds = new Set()

  for (const w of rawWeapons) {
    if (!w || !w.name) continue

    const name = String(w.name).trim()
    const lowerName = name.toLowerCase()

    // Filter out internal tests / training / tyro weapons
    if (
      lowerName.startsWith('test') ||
      lowerName.startsWith('training ') ||
      lowerName.startsWith('tyro ') ||
      lowerName.includes('placeholder')
    ) {
      continue
    }

    const slug = w.slug ? toSlug(w.slug) : toSlug(name)
    if (seenIds.has(slug)) continue
    seenIds.add(slug)

    const weaponType = normalizeWeaponType(w.weaponType || w.type)
    const rarity = normalizeRarity(w.rarity || w.stars)

    validWeapons.push({
      id: slug,
      name,
      imageUrl: w.imageUrl || w.iconUrl || `/images/wuwa/weapons/${slug}.svg`,
      remoteImageUrl: getRemoteImageUrl(w),
      game: 'wuwa',
      type: weaponType,
      rarity,
      dataSource: `${sourceName} (${fetchedAt.slice(0, 10)})`,
      _provenance: {
        source: sourceName,
        url: sourceUrl,
        rawId: w.rawId,
        fetchedAt,
      },
    })
  }

  return validWeapons
}

module.exports = {
  toSlug,
  normalizeRarity,
  normalizeElement,
  normalizeWeaponType,
  canonicalCharacterName,
  createFallbackBuild,
  normalizeCharacters,
  normalizeWeapons,
  normalizeBosses,
}
