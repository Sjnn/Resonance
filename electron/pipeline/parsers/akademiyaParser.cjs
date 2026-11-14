/**
 * Extracts and unescapes the JSON array inside React Server Components self.__next_f pushes
 * using a string-aware bracket scanner for 100% parsing reliability.
 * @param {string} html
 * @returns {any[]}
 */
function parseRscArray(html, bracketStart) {
  let depth = 0
  let bracketEnd = -1
  let inString = false
  let isEscaped = false

  for (let i = bracketStart; i < html.length; i++) {
    const char = html[i]

    if (isEscaped) {
      isEscaped = false
      continue
    }

    if (char === '\\') {
      isEscaped = true
      continue
    }

    if (char === '"') {
      inString = !inString
      continue
    }

    if (!inString) {
      if (char === '[') {
        depth++
      } else if (char === ']') {
        depth--
        if (depth === 0) {
          bracketEnd = i
          break
        }
      }
    }
  }

  if (bracketEnd === -1) return []

  const slice = html.slice(bracketStart, bracketEnd + 1)

  // 1. Try direct JSON
  try {
    const parsed = JSON.parse(slice)
    if (Array.isArray(parsed)) return parsed
  } catch {
    // Continue
  }

  // 2. Try unescaping standard escaped JSON
  try {
    const unescaped = slice
      .replace(/\\"/g, '"')
      .replace(/\\\\/g, '\\')
      .replace(/\\n/g, '')
    const parsed = JSON.parse(unescaped)
    if (Array.isArray(parsed)) return parsed
  } catch {
    // Continue
  }

  return []
}

function extractRscInitialData(html) {
  if (!html || typeof html !== 'string') return []

  const results = []
  let searchFrom = 0
  while (searchFrom < html.length) {
    const keyIdx = html.indexOf('initialData', searchFrom)
    if (keyIdx === -1) break
    const bracketStart = html.indexOf('[', keyIdx)
    if (bracketStart === -1) break
    const parsed = parseRscArray(html, bracketStart)
    results.push(...parsed)
    searchFrom = bracketStart + 1
  }

  const seen = new Set()
  return results.filter((item) => {
    const key = item?.characterId || item?.weaponId || item?.echoId || item?.bossId || item?.enemyId || JSON.stringify(item)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

/**
 * Parses WuWa Akademiya characters from HTML without inventing data defaults.
 * @param {string} html
 * @returns {Array<{ rawId: number, name: string, rarity?: number, element?: string, weaponType?: string, iconUrl?: string, imageUrl?: string }>}
 */
function parseCharacters(html) {
  const rawList = extractRscInitialData(html)
  return rawList
    .filter((item) => item && item.characterId && item.name)
    .map((item) => {
      const elementText = item.element?.text || (typeof item.element === 'string' ? item.element : undefined)
      const weaponText = item.weapon?.text || (typeof item.weapon === 'string' ? item.weapon : undefined)
      const parsedRarity = Number(item.rarity)

      return {
        rawId: Number(item.characterId),
        name: String(item.name).trim(),
        rarity: !isNaN(parsedRarity) && parsedRarity > 0 ? parsedRarity : undefined,
        element: elementText,
        weaponType: weaponText,
        iconUrl: extractImageUrl({ ...item, icon: item.assets?.icon || item.icon }, AKADEMIYA_ORIGIN),
        imageUrl: extractImageUrl({ ...item, image: item.assets?.image || item.image }, AKADEMIYA_ORIGIN),
      }
    })
}

/**
 * Parses WuWa Akademiya weapons from HTML without inventing data defaults.
 * @param {string} html
 * @returns {Array<{ rawId: number, name: string, rarity?: number, weaponType?: string, iconUrl?: string }>}
 */
function parseWeapons(html) {
  const rawList = extractRscInitialData(html)
  return rawList
    .filter((item) => item && item.weaponId && item.name)
    .map((item) => {
      const weaponText = item.weapon?.text || (typeof item.weapon === 'string' ? item.weapon : undefined)
      const parsedRarity = Number(item.rarity)

      return {
        rawId: Number(item.weaponId),
        name: String(item.name).trim(),
        rarity: !isNaN(parsedRarity) && parsedRarity > 0 ? parsedRarity : undefined,
        weaponType: weaponText,
        iconUrl: extractImageUrl(item, AKADEMIYA_ORIGIN),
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
      iconUrl: extractImageUrl(item, AKADEMIYA_ORIGIN),
    }))
}

/**
 * Parses boss/enemy records from Akademiya RSC page data.
 * @param {string} html
 * @returns {Array<{ rawId: string|number, name: string, element?: string, category?: string, type?: string, drops?: string[], imageUrl?: string, iconUrl?: string }>}
 */
function parseBosses(html) {
  const rawList = extractRscInitialData(html)
  return rawList
    .filter((item) => item && (item.bossId || item.enemyId || item.monsterId || item.id) && item.name)
    .map((item) => {
      const category = item.category?.text || item.category || item.echoClass?.text || item.type?.text || item.type
      return {
        rawId: item.bossId || item.enemyId || item.monsterId || item.id,
        name: String(item.name).trim(),
        element: item.element?.text || item.element,
        category,
        type: item.type?.text || item.type || category,
        drops: Array.isArray(item.drops)
          ? item.drops.map((drop) => (typeof drop === 'string' ? drop : drop?.name)).filter(Boolean)
          : [],
        description: typeof item.description === 'string' ? item.description : undefined,
        imageUrl: extractImageUrl({ ...item, image: item.assets?.image || item.image, icon: item.assets?.icon || item.icon }, AKADEMIYA_ORIGIN),
        iconUrl: extractImageUrl({ ...item, icon: item.assets?.icon || item.icon }, AKADEMIYA_ORIGIN),
      }
    })
    .filter((boss) => /(?:Overlord|Calamity|Weekly|Nightmare)/i.test(String(boss.category || boss.type || '')))
}

module.exports = {
  extractRscInitialData,
  parseCharacters,
  parseWeapons,
  parseEquipments,
  parseBosses,
}
const { extractImageUrl } = require('./imageUtils.cjs')

const AKADEMIYA_ORIGIN = 'https://wuwa.akademiya.app'
