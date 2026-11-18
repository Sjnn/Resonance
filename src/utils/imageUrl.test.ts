import { describe, expect, it } from 'vitest'
import {
  resolveImageUrl,
  getImageCandidates,
} from './imageUrl'

describe('resolveImageUrl (Offline-First Policy)', () => {
  it('resolves bundled images relative to the Vite base URL for file-based Electron loads', () => {
    expect(resolveImageUrl('/images/wuwa/characters/Jiyan.png')).toBe('./images/wuwa/characters/Jiyan.png')
  })

  it.each([
    'resonance-asset://characters/jiyan.png',
    'data:image/svg+xml;base64,abc',
  ])('preserves %s local URLs', (url) => {
    expect(resolveImageUrl(url)).toBe(url)
  })

  it('rejects external http/https URLs at runtime', () => {
    expect(resolveImageUrl('https://example.test/jiyan.png')).toBeUndefined()
    expect(resolveImageUrl('http://example.test/jiyan.png')).toBeUndefined()
    expect(resolveImageUrl('https://static.nanoka.cc/image.webp')).toBeUndefined()
  })
})

describe('getImageCandidates (Offline-First Policy)', () => {
  it('returns bundled image candidates and ignores remoteImageUrl', () => {
    const candidates = getImageCandidates(
      '/images/wuwa/characters/Jiyan.png',
      'https://cdn.example.test/jiyan.webp',
      '/images/wuwa/characters/jiyan.svg',
      'jiyan'
    )
    expect(candidates).toEqual([
      './images/wuwa/characters/Jiyan.png',
      './images/wuwa/characters/jiyan.svg',
    ])
    expect(candidates.some((c) => c.startsWith('https://'))).toBe(false)
  })

  it('returns only bundled fallback when primary imageUrl is missing or external', () => {
    const candidates = getImageCandidates(
      'https://cdn.example.test/external.webp',
      undefined,
      '/images/wuwa/characters/jiyan.svg'
    )
    expect(candidates).toEqual(['./images/wuwa/characters/jiyan.svg'])
  })
})
