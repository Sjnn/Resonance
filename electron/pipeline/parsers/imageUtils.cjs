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

  const candidates = [
    record.imageUrl,
    record.iconUrl,
    record.image,
    record.icon,
    record.src,
    record['data-src'],
    record['data-original'],
    record['data-lazy-src'],
    record.srcset,
    record.assets?.image,
    record.assets?.icon,
    record.images?.large,
    record.images?.mid,
    record.images?.small,
  ]

  for (const candidate of candidates) {
    const resolved = resolveImageUrl(candidate, baseUrl)
    if (resolved) return resolved
  }

  return undefined
}

function extractHtmlImageUrls(html, baseUrl) {
  if (!html || typeof html !== 'string') return []
  const urls = []
  const attributePattern = /(?:src|data-src|data-lazy-src|srcset)\s*=\s*["']([^"']+)["']/gi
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
