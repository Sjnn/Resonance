const { normalizeElement, normalizeWeaponType } = require('../normalizer.cjs')
const { extractImageUrl } = require('./imageUtils.cjs')

const ARABWUWA_ORIGIN = 'https://arabwuwa.com'

/**
 * Parses characters from ArabWuWa JSON array.
 * @param {any[]|string} input
 * @returns {Array<{ slug: string, name: string, rarity?: number, element?: string, weaponType?: string, imageUrl?: string, beneficialSubstats: string[] }>}
 */
function parseCharacters(input) {
  const list = typeof input === 'string' ? JSON.parse(input) : input
  if (!Array.isArray(list)) return []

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
  const list = typeof input === 'string' ? JSON.parse(input) : input
  if (!Array.isArray(list)) return []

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
