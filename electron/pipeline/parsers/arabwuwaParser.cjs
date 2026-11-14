const { normalizeElement, normalizeWeaponType } = require('../normalizer.cjs')
const { extractImageUrl } = require('./imageUtils.cjs')

const ARABWUWA_ORIGIN = 'https://arabwuwa.com'

function asList(input, key) {
  const parsed = typeof input === 'string' ? JSON.parse(input) : input
  if (Array.isArray(parsed)) return parsed
  if (Array.isArray(parsed?.[key])) return parsed[key]
  if (Array.isArray(parsed?.data?.[key])) return parsed.data[key]
  if (Array.isArray(parsed?.results)) return parsed.results
  return []
}

/**
 * Parses characters from ArabWuWa JSON array.
 * @param {any[]|string} input
 * @returns {Array<{ slug: string, name: string, rarity?: number, element?: string, weaponType?: string, imageUrl?: string, beneficialSubstats: string[] }>}
 */
function parseCharacters(input) {
  let list
  try {
    list = asList(input, 'characters')
  } catch {
    return []
  }

  return list
    .filter((item) => item && !item.__meta && item.id && item.name)
    .map((item) => {
      const parsedRarity = Number(item.stars)
      return {
        slug: String(item.id).trim(),
        name: String(item.name).trim(),
        rarity: !isNaN(parsedRarity) && parsedRarity > 0 ? parsedRarity : undefined,
        element: normalizeElement(item.element),
        weaponType: normalizeWeaponType(item.weapon),
        imageUrl: extractImageUrl(item, ARABWUWA_ORIGIN),
        beneficialSubstats: Array.isArray(item.beneficialEchoSubstats) ? item.beneficialEchoSubstats : [],
      }
    })
}

/**
 * Parses weapons from ArabWuWa JSON array.
 * @param {any[]|string} input
 * @returns {Array<{ slug: string, name: string, rarity?: number, weaponType?: string, buffs: string[], stats: Record<string, any> }>}
 */
function parseWeapons(input) {
  let list
  try {
    list = asList(input, 'weapons')
  } catch {
    return []
  }

  return list
    .filter((item) => item && item.id && item.name)
    .map((item) => {
      const parsedRarity = Number(item.rarity)
      return {
        slug: String(item.id).trim(),
        name: String(item.name).trim(),
        rarity: !isNaN(parsedRarity) && parsedRarity > 0 ? parsedRarity : undefined,
        weaponType: normalizeWeaponType(item.type),
        buffs: Array.isArray(item.buffs) ? item.buffs : [],
        stats: item.stats || {},
        imageUrl: extractImageUrl(item, ARABWUWA_ORIGIN),
      }
    })
}

module.exports = {
  parseCharacters,
  parseWeapons,
  normalizeElement,
  normalizeWeaponType,
}
