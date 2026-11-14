const axios = require('axios')
const fs = require('fs')
const path = require('path')

const DEFAULT_USER_AGENT = 'ResonanceApp/1.0.0 (Desktop Gacha Optimizer; https://github.com/resonance-app/resonance)'
const DEFAULT_ORIGIN_DELAY_MS = 2000
const DEFAULT_CACHE_TTL_MS = 24 * 60 * 60 * 1000 // 24 hours
const MAX_RETRIES = 3
const WUWA_IDS_RAW_URLS = {
  characters: 'https://raw.githubusercontent.com/yuhkix/wuwa-ids/main/characters.md',
  weapons: 'https://raw.githubusercontent.com/yuhkix/wuwa-ids/main/weapons.md',
}
const GAME8_URLS = {
  characters: 'https://game8.co/games/Wuthering-Waves/archives/452503',
  weapons: 'https://game8.co/games/Wuthering-Waves/archives/453478',
  bosses: 'https://game8.co/games/Wuthering-Waves/archives/454203',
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
    this.delayMs = options.delayMs !== undefined ? options.delayMs : DEFAULT_ORIGIN_DELAY_MS
    this.enableCache = options.enableCache !== false
    this.cacheTtlMs = options.cacheTtlMs || DEFAULT_CACHE_TTL_MS
    this.lastRequestTimes = new Map() // origin -> timestamp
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
      const now = Date.now()
      const lastTime = this.lastRequestTimes.get(origin) || 0
      const elapsed = now - lastTime
      if (elapsed < this.delayMs) {
        const waitTime = this.delayMs - elapsed
        await new Promise((resolve) => setTimeout(resolve, waitTime))
      }
      this.lastRequestTimes.set(origin, Date.now())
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
          timeout: config.timeout || 15000,
          responseType: config.responseType || 'text',
          validateStatus: (status) => status < 500, // handle 4xx without throwing immediately
        })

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
          const backoffWait = 2000 * Math.pow(2, attempt)
          console.warn(`[PoliteFetcher] Rate limited (429) on ${url}. Backing off for ${backoffWait}ms...`)
          await new Promise((resolve) => setTimeout(resolve, backoffWait))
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
          const backoffWait = 1500 * Math.pow(2, attempt)
          await new Promise((resolve) => setTimeout(resolve, backoffWait))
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
      const parsedUrl = new URL(imageUrl)
      if (parsedUrl.protocol !== 'https:') {
        return { success: false, error: 'Only HTTPS image URLs are permitted' }
      }

      await this._enforceOriginDelay(imageUrl)

      const dir = path.dirname(destinationFilePath)
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true })
      }

      const res = await axios.get(imageUrl, {
        headers: { 'User-Agent': this.userAgent },
        responseType: 'arraybuffer',
        timeout: 10000,
        validateStatus: (status) => status === 200,
      })

      fs.writeFileSync(destinationFilePath, Buffer.from(res.data))
      return { success: true, path: destinationFilePath }
    } catch (err) {
      return { success: false, error: err.message }
    }
  }

  async fetchWuWaIds() {
    const characters = await this.fetch(WUWA_IDS_RAW_URLS.characters)
    const weapons = await this.fetch(WUWA_IDS_RAW_URLS.weapons)
    return { characters, weapons }
  }

  async fetchGame8() {
    const characters = await this.fetch(GAME8_URLS.characters)
    const weapons = await this.fetch(GAME8_URLS.weapons)
    const bosses = await this.fetch(GAME8_URLS.bosses)
    return { characters, weapons, bosses }
  }

  clearCache() {
    this.cache.clear()
  }
}

module.exports = { PoliteFetcher, DEFAULT_USER_AGENT, WUWA_IDS_RAW_URLS, GAME8_URLS }
