/**
 * Extracts and unescapes the JSON array inside React Server Components self.__next_f pushes
 * using bracket matching for 100% parsing reliability.
 * @param {string} html
 * @returns {any[]}
 */
function extractRscInitialData(html) {
  if (!html || typeof html !== 'string') return []

  const keyIdx = html.indexOf('initialData')
  if (keyIdx === -1) return []

  const bracketStart = html.indexOf('[', keyIdx)
  if (bracketStart === -1) return []

  let depth = 0
  let bracketEnd = -1
  for (let i = bracketStart; i < html.length; i++) {
    if (html[i] === '[') {
      depth++
    } else if (html[i] === ']') {
      depth--
      if (depth === 0) {
        bracketEnd = i
        break
      }
    }
  }

  if (bracketEnd === -1) return []

  const slice = html.slice(bracketStart, bracketEnd + 1)

  // 1. Try unescaped JSON
  try {
    const unescaped = slice
      .replace(/\\"/g, '"')
      .replace(/\\\\/g, '\\')
      .replace(/\\n/g, '')
    const parsed = JSON.parse(unescaped)
    if (Array.isArray(parsed)) return parsed
  } catch {
    // Continue to fallback
  }

  // 2. Try direct JSON
  try {
    const parsed = JSON.parse(slice)
    if (Array.isArray(parsed)) return parsed
  } catch {
    // Continue
  }

  return []
}

/**
 * Parses WuWa Akademiya characters from HTML.
 * @param {string} html
 * @returns {Array<{ rawId: number, name: string, rarity: number, element: string, weaponType: string, iconUrl?: string, imageUrl?: string }>}
 */
function parseCharacters(html) {
  const rawList = extractRscInitialData(html)
  return rawList
    .filter((item) => item && item.characterId && item.name)
    .map((item) => {
      const elementText = item.element?.text || (typeof item.element === 'string' ? item.element : 'Unknown')
      const weaponText = item.weapon?.text || (typeof item.weapon === 'string' ? item.weapon : 'Unknown')

      return {
        rawId: Number(item.characterId),
        name: String(item.name).trim(),
        rarity: Number(item.rarity) || 4,
        element: elementText,
        weaponType: weaponText,
        iconUrl: item.assets?.icon || undefined,
        imageUrl: item.assets?.image || undefined,
      }
    })
}

/**
 * Parses WuWa Akademiya weapons from HTML.
 * @param {string} html
 * @returns {Array<{ rawId: number, name: string, rarity: number, weaponType: string, iconUrl?: string }>}
 */
function parseWeapons(html) {
  const rawList = extractRscInitialData(html)
  return rawList
    .filter((item) => item && item.weaponId && item.name)
    .map((item) => {
      const weaponText = item.weapon?.text || (typeof item.weapon === 'string' ? item.weapon : 'Unknown')

      return {
        rawId: Number(item.weaponId),
        name: String(item.name).trim(),
        rarity: Number(item.rarity) || 4,
        weaponType: weaponText,
        iconUrl: item.icon || undefined,
      }
    })
}

/**
 * Parses WuWa Akademiya equipments (Echoes) from HTML.
 * @param {string} html
 * @returns {Array<{ rawId: string, name: string, cost: number, possibleSets: number[], iconUrl?: string }>}
 */
function parseEquipments(html) {
  const rawList = extractRscInitialData(html)
  return rawList
    .filter((item) => item && (item.echoId || item.id) && item.name)
    .map((item) => ({
      rawId: String(item.echoId || item.id),
      name: String(item.name).trim(),
      cost: Number(item.cost) || 1,
      possibleSets: Array.isArray(item.possibleSets) ? item.possibleSets : [],
      iconUrl: item.icon || undefined,
    }))
}

module.exports = {
  extractRscInitialData,
  parseCharacters,
  parseWeapons,
  parseEquipments,
}
