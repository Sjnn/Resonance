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

const VALID_ELEMENTS = new Set(['Aero', 'Glacio', 'Electro', 'Fusion', 'Havoc', 'Spectro'])
const VALID_WEAPON_TYPES = new Set(['Sword', 'Broadblade', 'Pistols', 'Gauntlets', 'Rectifier'])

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
      const slug = c.slug ? toSlug(c.slug) : toSlug(c.name)
      const aliasSeedId = (c.rawId && aliasMap[c.rawId]) || (aliasMap[slug])
      const existing = (aliasSeedId && seedMap[aliasSeedId]) || seedMap[slug] || seedMap[toSlug(c.name)]

      const element = normalizeElement(c.element || existing?.element)
      const weaponType = normalizeWeaponType(c.weaponType || c.weapon || existing?.weaponType)
      const rarity = normalizeRarity(c.rarity || c.stars || existing?.rarity)

      const elementTag = element ? element.toLowerCase() : 'unknown'
      const isComplete = Boolean(existing?.dataComplete && element && weaponType && rarity)

      if (existing && existing.dataComplete) {
        // Established character: maintain verified combat roles & synergy tags
        return {
          id: existing.id || slug,
          name: existing.name || c.name,
          imageUrl: existing.imageUrl || `/images/wuwa/characters/${existing.id || slug}.svg`,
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
      return {
        id: slug,
        name: c.name,
        imageUrl: `/images/wuwa/characters/${slug}.svg`,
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
      imageUrl: `/images/wuwa/weapons/${slug}.svg`,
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
  normalizeCharacters,
  normalizeWeapons,
}
