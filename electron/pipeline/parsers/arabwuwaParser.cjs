/**
 * Capitalizes string nicely (e.g. "aero" -> "Aero", "broadblade" -> "Broadblade").
 * @param {string} str
 * @returns {string}
 */
function titleCase(str) {
  if (!str) return ''
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase()
}

/**
 * Standardizes element name from ArabWuWa string.
 * @param {string} el
 * @returns {string}
 */
function normalizeElement(el) {
  const map = {
    aero: 'Aero',
    glacio: 'Glacio',
    electro: 'Electro',
    fusion: 'Fusion',
    havoc: 'Havoc',
    spectro: 'Spectro',
  }
  return map[String(el).toLowerCase()] || titleCase(el)
}

/**
 * Standardizes weapon type from ArabWuWa string.
 * @param {string} w
 * @returns {string}
 */
function normalizeWeaponType(w) {
  const map = {
    sword: 'Sword',
    broadblade: 'Broadblade',
    pistols: 'Pistols',
    gauntlets: 'Gauntlets',
    rectifier: 'Rectifier',
  }
  return map[String(w).toLowerCase()] || titleCase(w)
}

/**
 * Parses characters from ArabWuWa JSON array.
 * @param {any[]|string} input
 * @returns {Array<{ slug: string, name: string, rarity: number, element: string, weaponType: string, imageUrl?: string, beneficialSubstats: string[] }>}
 */
function parseCharacters(input) {
  const list = typeof input === 'string' ? JSON.parse(input) : input
  if (!Array.isArray(list)) return []

  return list
    .filter((item) => item && !item.__meta && item.id && item.name)
    .map((item) => ({
      slug: String(item.id).trim(),
      name: String(item.name).trim(),
      rarity: Number(item.stars) || 4,
      element: normalizeElement(item.element),
      weaponType: normalizeWeaponType(item.weapon),
      imageUrl: item.images?.small || item.images?.mid || undefined,
      beneficialSubstats: Array.isArray(item.beneficialEchoSubstats) ? item.beneficialEchoSubstats : [],
    }))
}

/**
 * Parses weapons from ArabWuWa JSON array.
 * @param {any[]|string} input
 * @returns {Array<{ slug: string, name: string, rarity: number, weaponType: string, buffs: string[], stats: Record<string, any> }>}
 */
function parseWeapons(input) {
  const list = typeof input === 'string' ? JSON.parse(input) : input
  if (!Array.isArray(list)) return []

  return list
    .filter((item) => item && item.id && item.name)
    .map((item) => ({
      slug: String(item.id).trim(),
      name: String(item.name).trim(),
      rarity: Number(item.rarity) || 4,
      weaponType: normalizeWeaponType(item.type),
      buffs: Array.isArray(item.buffs) ? item.buffs : [],
      stats: item.stats || {},
      imageUrl: item.image || undefined,
    }))
}

module.exports = {
  parseCharacters,
  parseWeapons,
  normalizeElement,
  normalizeWeaponType,
}
