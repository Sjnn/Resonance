const axiosModule = require('axios')
const axios = axiosModule.default || axiosModule
const fs = require('fs')
const path = require('path')

let packageVersion = '1.0.0'
try {
  packageVersion = require('../../package.json').version || '1.0.0'
} catch {
  // Fallback if package.json cannot be read directly
}
// TODO(owner): add a real contact URL
const DEFAULT_USER_AGENT = `ResonanceApp/${packageVersion} (desktop fan tool)`
const DEFAULT_ORIGIN_DELAY_MS = 2000
const DEFAULT_CACHE_TTL_MS = 24 * 60 * 60 * 1000 // 24 hours
const MAX_RETRIES = 2
const DEFAULT_REQUEST_TIMEOUT_MS = 8000
const IMAGE_REQUEST_TIMEOUT_MS = 5000
const RETRY_BACKOFF_MS = 300
const ALLOWED_RAW_HOST = 'raw.githubusercontent.com'
const ALLOWED_REPO_PREFIX = '/Sjnn/resonance-data/'

function isAllowedResonanceDataUrl(urlStr) {
  if (typeof urlStr !== 'string' || !urlStr || urlStr.includes('..')) return false
  try {
    const parsed = new URL(urlStr)
    if (parsed.protocol !== 'https:') return false
    if (parsed.hostname.toLowerCase() !== ALLOWED_RAW_HOST) return false
    if (decodeURIComponent(parsed.pathname).includes('..')) return false
    return parsed.pathname.startsWith(ALLOWED_REPO_PREFIX)
  } catch {
    return false
  }
}

class PoliteFetcher {
  /**
   * @param {object} [options]
   * @param {string} [options.userAgent]
   * @param {number} [options.delayMs] Minimum delay between requests to the same origin
   * @param {boolean} [options.enableCache]
   * @param {number} [options.cacheTtlMs]
   */
  constructor(options = {}) {
    this.userAgent = options.userAgent || DEFAULT_USER_AGENT
    this.delayMs = Math.max(DEFAULT_ORIGIN_DELAY_MS, options.delayMs ?? DEFAULT_ORIGIN_DELAY_MS)
    this.enableCache = options.enableCache !== false
    this.cacheTtlMs = options.cacheTtlMs || DEFAULT_CACHE_TTL_MS
    this.lastRequestTimes = new Map() // origin -> timestamp
    this.originQueues = new Map() // origin -> promise chain
    this.cache = new Map() // url -> { data, timestamp }
  }

  /**
   * Enforces polite rate limiting per origin (>= 2s).
   * @private
   * @param {string} urlStr
   */
  async _enforceOriginDelay(urlStr) {
    if (this.delayMs <= 0) return
    try {
      const origin = new URL(urlStr).origin
      const previous = this.originQueues.get(origin) || Promise.resolve()
      const slot = previous.then(async () => {
        const now = Date.now()
        const lastTime = this.lastRequestTimes.get(origin) || 0
        const elapsed = now - lastTime
        if (elapsed < this.delayMs) {
          await new Promise((resolve) => setTimeout(resolve, this.delayMs - elapsed))
        }
        this.lastRequestTimes.set(origin, Date.now())
      })
      this.originQueues.set(origin, slot.catch(() => undefined))
      await slot
    } catch {
      // Invalid URL or origin, skip delay
    }
  }

  /**
   * Fetches a URL with rate limiting, caching, backoff on 429/5xx, and graceful skip on 403.
   * @param {string} url
   * @param {object} [config]
   * @returns {Promise<{ success: boolean, data?: any, status?: number, fromCache?: boolean, blocked?: boolean, error?: string }>}
   */
  async fetch(url, config = {}) {
    if (!isAllowedResonanceDataUrl(url)) {
      return {
        success: false,
        error: 'URL rejected by Resonance Data host allowlist',
      }
    }

    if (this.enableCache && this.cache.has(url)) {
      const entry = this.cache.get(url)
      if (Date.now() - entry.timestamp < this.cacheTtlMs) {
        return {
          success: true,
          data: entry.data,
          status: 200,
          fromCache: true,
        }
      }
      this.cache.delete(url)
    }

    let attempt = 0
    let lastError = null

    while (attempt < MAX_RETRIES) {
      attempt++
      await this._enforceOriginDelay(url)

      try {
        const response = await axios.get(url, {
          headers: {
            'User-Agent': this.userAgent,
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,application/json,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.9',
            ...(config.headers || {}),
          },
          timeout: config.timeout || DEFAULT_REQUEST_TIMEOUT_MS,
          signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout
            ? AbortSignal.timeout(config.timeout || DEFAULT_REQUEST_TIMEOUT_MS)
            : undefined,
          maxRedirects: 0,
          responseType: config.responseType || 'text',
          validateStatus: (status) => status < 500, // handle 4xx/3xx without throwing immediately
        })

        // Reject HTTP redirects so they cannot escape the host allowlist
        if (response.status >= 300 && response.status < 400) {
          return {
            success: false,
            status: response.status,
            error: `HTTP redirect (${response.status}) rejected by Resonance Data host allowlist`,
          }
        }

        // Check for Cloudflare bot challenge or 403
        const isCfChallenge = response.headers['cf-mitigated'] === 'challenge' ||
          (typeof response.data === 'string' && response.data.includes('<title>Just a moment...</title>'))

        if (response.status === 403 || isCfChallenge) {
          return {
            success: false,
            status: 403,
            blocked: true,
            error: 'Access blocked by Cloudflare or server 403 (skipping polite scrape)',
          }
        }

        // Handle 429 (rate limited) with backoff
        if (response.status === 429) {
          console.warn(`[PoliteFetcher] Rate limited (429) on ${url}. Retrying once...`)
          await new Promise((resolve) => setTimeout(resolve, RETRY_BACKOFF_MS))
          continue
        }

        if (response.status >= 400) {
          return {
            success: false,
            status: response.status,
            error: `HTTP error ${response.status}`,
          }
        }

        if (this.enableCache) {
          this.cache.set(url, { data: response.data, timestamp: Date.now() })
        }

        return {
          success: true,
          status: response.status,
          data: response.data,
          fromCache: false,
        }
      } catch (err) {
        lastError = err
        const isNetworkOr5xx = !err.response || err.response.status >= 500
        if (isNetworkOr5xx && attempt < MAX_RETRIES) {
          await new Promise((resolve) => setTimeout(resolve, RETRY_BACKOFF_MS))
          continue
        }
        break
      }
    }

    return {
      success: false,
      error: lastError ? lastError.message : 'Max retry attempts exceeded',
    }
  }

  /**
   * Downloads an image file and saves it locally.
   * @param {string} imageUrl
   * @param {string} destinationFilePath
   * @returns {Promise<{ success: boolean, path?: string, error?: string }>}
   */
  async downloadImage(imageUrl, destinationFilePath) {
    try {
      if (!isAllowedResonanceDataUrl(imageUrl)) {
        return { success: false, error: 'Image URL rejected by Resonance Data host allowlist' }
      }
      const parsedUrl = new URL(imageUrl)
      if (parsedUrl.protocol !== 'https:') {
        return { success: false, error: 'Only HTTPS image URLs are permitted' }
      }

      const dir = path.dirname(destinationFilePath)
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true })
      }

      let lastError = null
      for (let attempt = 0; attempt < MAX_RETRIES; attempt += 1) {
        try {
          await this._enforceOriginDelay(imageUrl)
          const res = await axios.get(imageUrl, {
            headers: {
              'User-Agent': this.userAgent,
              'Accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
            },
            responseType: 'arraybuffer',
            timeout: IMAGE_REQUEST_TIMEOUT_MS,
            signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout
              ? AbortSignal.timeout(IMAGE_REQUEST_TIMEOUT_MS)
              : undefined,
            maxRedirects: 0,
            maxContentLength: 10 * 1024 * 1024,
            maxBodyLength: 10 * 1024 * 1024,
            validateStatus: (status) => status === 200,
          })

          const buffer = Buffer.from(res.data)
          if (buffer.length === 0) throw new Error('Image response was empty')
          fs.writeFileSync(destinationFilePath, buffer)
          return {
            success: true,
            path: destinationFilePath,
            contentType: res.headers['content-type'],
          }
        } catch (error) {
          lastError = error
          if (attempt + 1 < MAX_RETRIES) {
            await new Promise((resolve) => setTimeout(resolve, RETRY_BACKOFF_MS))
          }
        }
      }
      return { success: false, error: lastError?.message || 'Image download failed' }
    } catch (err) {
      return { success: false, error: err.message }
    }
  }

  clearCache() {
    this.cache.clear()
  }
}

module.exports = { PoliteFetcher, DEFAULT_USER_AGENT, isAllowedResonanceDataUrl }
