import { describe, expect, it } from 'vitest'
import { resolveImageUrl } from './imageUrl'

describe('resolveImageUrl', () => {
  it('resolves bundled images relative to the Vite base URL for file-based Electron loads', () => {
    expect(resolveImageUrl('/images/wuwa/characters/Jiyan.png')).toBe('./images/wuwa/characters/Jiyan.png')
  })

  it.each([
    'resonance-asset://characters/jiyan.png',
    'https://example.test/jiyan.png',
    'data:image/svg+xml;base64,abc',
  ])('preserves %s URLs', (url) => {
    expect(resolveImageUrl(url)).toBe(url)
  })
})
