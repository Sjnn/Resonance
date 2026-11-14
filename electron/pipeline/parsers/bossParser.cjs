const { normalizeElement } = require('../normalizer.cjs')
const { extractImageUrl } = require('./imageUtils.cjs')
const cheerio = require('cheerio')

const BOSS_ORIGIN = 'https://wuwa.akademiya.app'

function asList(input) {
  const parsed = typeof input === 'string' ? JSON.parse(input) : input
  if (Array.isArray(parsed)) return parsed
  if (Array.isArray(parsed?.bosses)) return parsed.bosses
  if (Array.isArray(parsed?.enemies)) return parsed.enemies
  if (Array.isArray(parsed?.data?.bosses)) return parsed.data.bosses
  if (Array.isArray(parsed?.data?.enemies)) return parsed.data.enemies
  return []
}

/**
 * Parses boss/enemy JSON records from a verified community source.
 * @param {any[]|string} input
 * @returns {Array<{ rawId: string|number, name: string, element?: string, category?: string, type?: string, drops: string[], imageUrl?: string }>}
 */
function parseBosses(input) {
  let list
  try {
    list = asList(input)
  } catch {
    return []
  }

  return list
    .filter((item) => item && (item.id || item.bossId || item.enemyId) && item.name)
    .map((item) => ({
      rawId: item.bossId || item.enemyId || item.id,
      name: String(item.name).trim(),
      element: normalizeElement(item.element?.name || item.element),
      category: item.category || item.bossType || item.type,
      type: item.type || item.bossType || item.category,
      drops: Array.isArray(item.drops)
        ? item.drops.map((drop) => (typeof drop === 'string' ? drop : drop?.name)).filter(Boolean)
        : [],
      imageUrl: extractImageUrl(item, BOSS_ORIGIN),
    }))
}

function parseBossesHtml(html, origin = BOSS_ORIGIN) {
  if (typeof html !== 'string' || !html.trim()) return []
  const $ = cheerio.load(html)
  const records = []
  $('tr, article, li').each((_index, element) => {
    const image = $(element).find('img').first()
    const name = String(
      image.attr('alt') ||
      image.attr('title') ||
      $(element).find('a').first().text() ||
      $(element).find('td, th').first().text() ||
      ''
    ).replace(/\s+/g, ' ').trim()
    if (!name || /^(boss|name|image)$/i.test(name)) return

    const text = $(element).text().replace(/\s+/g, ' ')
    const imageUrl = extractImageUrl({
      src: image.attr('src'),
      'data-src': image.attr('data-src'),
      'data-original': image.attr('data-original'),
      srcset: image.attr('srcset'),
    }, origin)
    records.push({
      rawId: $(element).attr('data-boss-id') || name,
      name,
      category: text.match(/\b(Weekly|Overlord|Nightmare)\b/i)?.[1],
      type: text.match(/\b(Weekly|Overlord|Nightmare)\b/i)?.[1],
      imageUrl,
      drops: [],
    })
  })
  return records.filter((record, index, list) =>
    list.findIndex((candidate) => candidate.name.toLowerCase() === record.name.toLowerCase()) === index
  )
}

module.exports = {
  parseBosses,
  parseBossesHtml,
}
