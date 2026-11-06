const fs = require('fs')
const path = require('path')

const DEFAULT_PLACEHOLDER_ICON = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="%234ECDC4"><rect width="100" height="100" rx="16" fill="%23121824"/><circle cx="50" cy="50" r="30" fill="%234ECDC4" opacity="0.3"/></svg>'

/**
 * Returns absolute path for an asset relative to userData/assets.
 * @param {string} userDataPath
 * @param {string} relativePath
 * @returns {string}
 */
function resolveAssetPath(userDataPath, relativePath) {
  if (!relativePath) return DEFAULT_PLACEHOLDER_ICON
  if (relativePath.startsWith('data:') || relativePath.startsWith('/images/')) {
    return relativePath // Bundled or data uri
  }
  return path.join(userDataPath, 'assets', relativePath)
}

/**
 * Downloads entity icon and returns relative asset path or fallback placeholder.
 * @param {object} params
 * @param {string} params.userDataPath
 * @param {string} params.url Remote image URL
 * @param {string} params.category 'characters' | 'weapons' | 'echoes'
 * @param {string} params.filename Base file name without directory
 * @param {object} params.fetcher Instance of PoliteFetcher
 * @returns {Promise<string>} Relative path or placeholder
 */
async function ensureEntityAsset({ userDataPath, url, category, filename, fetcher }) {
  if (!url) return DEFAULT_PLACEHOLDER_ICON

  const relativePath = path.join(category, filename).replace(/\\/g, '/')
  const absoluteDest = path.join(userDataPath, 'assets', relativePath)

  if (fs.existsSync(absoluteDest)) {
    return relativePath
  }

  if (!fetcher) return DEFAULT_PLACEHOLDER_ICON

  try {
    const res = await fetcher.downloadImage(url, absoluteDest)
    if (res.success) {
      return relativePath
    }
  } catch (err) {
    console.warn(`[AssetManager] Could not download asset from ${url}:`, err.message)
  }

  return DEFAULT_PLACEHOLDER_ICON
}

module.exports = {
  DEFAULT_PLACEHOLDER_ICON,
  resolveAssetPath,
  ensureEntityAsset,
}
