import { describe, expect, it } from 'vitest'
import {
  resolveImageUrl,
  getImageCandidates,
  DIRECT_CHARACTER_IMAGE_URLS,
  DIRECT_BOSS_IMAGE_URLS,
} from './imageUrl'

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

describe('getImageCandidates & Direct Verified CDNs', () => {
  it('maps direct verified CDN URLs for characters with missing initial assets', () => {
    expect(DIRECT_CHARACTER_IMAGE_URLS.lily).toContain('T_IconRoleHead256_77_UI.webp')
    expect(DIRECT_CHARACTER_IMAGE_URLS.suoming).toContain('T_IconRoleHead256_76_UI.webp')
    expect(DIRECT_CHARACTER_IMAGE_URLS['rover-spectro']).toContain('T_IconRoleHead256_5_UI.webp')
    expect(DIRECT_CHARACTER_IMAGE_URLS['rover-havoc']).toContain('T_IconRoleHead256_5_UI.webp')
  })

  it('maps direct verified CDN URLs for calamity boss encounters', () => {
    expect(DIRECT_BOSS_IMAGE_URLS['desolate-apparition']).toContain('T_IconMonsterHead_34026_UI.webp')
  })

  it('injects verified CDN candidate when resolving Lily or Desolate Apparition', () => {
    const lilyCandidates = getImageCandidates(
      undefined,
      undefined,
      '/images/wuwa/characters/lily.svg'
    )
    expect(lilyCandidates).toContain(DIRECT_CHARACTER_IMAGE_URLS.lily)
    expect(lilyCandidates).toContain('./images/wuwa/characters/lily.svg')

    const bossCandidates = getImageCandidates(
      undefined,
      undefined,
      '/images/wuwa/bosses/desolate-apparition.svg'
    )
    expect(bossCandidates).toContain(DIRECT_BOSS_IMAGE_URLS['desolate-apparition'])
    expect(bossCandidates).toContain('./images/wuwa/bosses/desolate-apparition.svg')
  })
})
