function resolveImageUrl(value, baseUrl) {
  if (!value || typeof value !== 'string') return undefined
  const candidate = value.trim().split(/\s+/)[0]
  if (!candidate) return undefined
  try {
    const resolved = new URL(candidate, baseUrl)
    if (resolved.pathname === '/_next/image') {
      const proxiedUrl = resolved.searchParams.get('url')
      if (proxiedUrl) return resolveImageUrl(decodeURIComponent(proxiedUrl), baseUrl)
    }
    return resolved.toString()
  } catch {
    return undefined
  }
}

function extractImageUrl(record, baseUrl) {
  if (!record || typeof record !== 'object') return undefined

  const preferredKeys = /^(image|imageUrl|icon|iconUrl|avatar|portrait|img|src|data-src|data-original|data-lazy-src|srcset|small|mid|medium|large|thumbnail|thumb)$/i
  const visited = new Set()
  const values = []

  function collect(value, key = '') {
    if (!value || visited.has(value)) return
    if (typeof value === 'string') {
      if (!key || preferredKeys.test(key)) values.push(value)
      return
    }
    if (typeof value !== 'object') return
    visited.add(value)
    for (const [childKey, childValue] of Object.entries(value)) {
      collect(childValue, childKey)
    }
  }

  collect(record)
  for (const candidate of values) {
    const resolved = resolveImageUrl(candidate, baseUrl)
    if (resolved && /\.(?:png|jpe?g|webp|gif|svg)(?:[?#].*)?$/i.test(new URL(resolved).pathname)) {
      return resolved
    }
  }

  return undefined
}

function extractHtmlImageUrls(html, baseUrl) {
  if (!html || typeof html !== 'string') return []
  const urls = []
  const attributePattern = /(?:src|data-src|data-original|data-lazy-src|srcset)\s*=\s*["']([^"']+)["']/gi
  let match
  while ((match = attributePattern.exec(html))) {
    const resolved = resolveImageUrl(match[1], baseUrl)
    if (resolved && !urls.includes(resolved)) urls.push(resolved)
  }
  return urls
}

module.exports = {
  resolveImageUrl,
  extractImageUrl,
  extractHtmlImageUrls,
}
