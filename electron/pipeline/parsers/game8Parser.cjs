const { extractImageUrl, extractHtmlImageUrls } = require('./imageUtils.cjs')
const { normalizeElement, normalizeWeaponType } = require('../normalizer.cjs')
const cheerio = require('cheerio')

const GAME8_ORIGIN = 'https://game8.co'
const ELEMENTS = ['Aero', 'Glacio', 'Electro', 'Fusion', 'Havoc', 'Spectro']
const WEAPON_TYPES = ['Sword', 'Broadblade', 'Pistols', 'Gauntlets', 'Rectifier']

function decodeHtml(value) {
  return String(value || '')
    .replace(/&amp;/g, '&')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, ' ')
}

function textContent(value) {
  return decodeHtml(String(value || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')).trim()
}

function parseRarity(value) {
  const match = String(value || '').match(/[45]/)
  return match ? Number(match[0]) : undefined
}

function parseRecord(fragment, kind, fallbackName) {
  const nameMatch = fragment.match(new RegExp(`data-${kind}-name=["']([^"']+)["']`, 'i'))
  const name = textContent(nameMatch?.[1] || fallbackName)
    .replace(/\s+(?:Icon|Portrait)$/i, '')
    .replace(/^Wuthering Waves\s*-\s*/i, '')
  if (!name) return undefined

  const visibleText = textContent(fragment)
  const element = ELEMENTS.find((candidate) => new RegExp(`\\b${candidate}\\b`, 'i').test(visibleText))
  const weaponType = WEAPON_TYPES.find((candidate) => new RegExp(`\\b${candidate}\\b`, 'i').test(visibleText))
  const imageUrl = extractImageUrl({
    src: fragment.match(/\bsrc=["']([^"']+)["']/i)?.[1],
    'data-src': fragment.match(/\bdata-src=["']([^"']+)["']/i)?.[1],
    'data-original': fragment.match(/\bdata-original=["']([^"']+)["']/i)?.[1],
    srcset: fragment.match(/\bsrcset=["']([^"']+)["']/i)?.[1],
  }, GAME8_ORIGIN)

  return {
    rawId: fragment.match(/data-(?:character|weapon|boss)-id=["']([^"']+)["']/i)?.[1] || name,
    name,
    rarity: parseRarity(visibleText),
    element: normalizeElement(element),
    weaponType: normalizeWeaponType(weaponType),
    type: normalizeWeaponType(weaponType),
    category: kind === 'boss' ? (visibleText.match(/\b(Weekly|Overlord|Nightmare)\b/i)?.[1]) : undefined,
    drops: [],
    imageUrl,
  }
}

function isNavigationRecord(name) {
  return /(?:Characters|Searching for Best Games|News and Updates|Tips and Tricks|Echoes|Convenes|Events|Bosses|Maps and Locations|Skins|Cosmetics|Tower of Adversity|Endstate Matrix)$/i.test(name)
}

function parseCards(html, kind) {
  if (!html || typeof html !== 'string') return []
  const records = []
  const cardPattern = /<(?:article|div|tr)[^>]*(?:data-(?:character|weapon|boss)-name)=["'][^"']+["'][\s\S]*?<\/(?:article|div|tr)>/gi
  let match
  while ((match = cardPattern.exec(html))) {
    const record = parseRecord(match[0], kind)
    if (record) records.push(record)
  }

  if (records.length === 0) {
    const $ = cheerio.load(html)
    $('tr').each((_index, element) => {
      const fragment = $.html(element)
      const image = $(element).find('img').first()
      const fallbackName =
        image.attr('alt') ||
        image.attr('title') ||
        $(element).find('td').first().text()
      const record = parseRecord(fragment, kind, textContent(fallbackName))
      if (
        record &&
        record.imageUrl &&
        !/^(?:Final Fantasy|Phantom Blade Zero|Monster Hunter|Wuthering Waves|Spectro|Glacio|Aero|Electro|Fusion|Havoc|Pistol|Sword|Broadblade|Gauntlets|Rectifier)$/i.test(record.name) &&
        !isNavigationRecord(record.name)
      ) {
        records.push(record)
      }
    })
  }

  const seen = new Set()
  return records.filter((record) => {
    const key = record.name.toLowerCase()
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

function parseCharacters(html) {
  return parseCards(html, 'character')
}

function parseWeapons(html) {
  return parseCards(html, 'weapon')
}

function parseBosses(html) {
  return parseCards(html, 'boss')
}

module.exports = {
  parseCharacters,
  parseWeapons,
  parseBosses,
  extractHtmlImageUrls,
}
