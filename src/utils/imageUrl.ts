export const DIRECT_CHARACTER_IMAGE_URLS: Record<string, string> = Object.freeze({
  lily: 'https://static.nanoka.cc/assets/ww/UIResources/Common/Image/IconRoleHead256/T_IconRoleHead256_77_UI.webp',
  suoming: 'https://static.nanoka.cc/assets/ww/UIResources/Common/Image/IconRoleHead256/T_IconRoleHead256_76_UI.webp',
  souming: 'https://static.nanoka.cc/assets/ww/UIResources/Common/Image/IconRoleHead256/T_IconRoleHead256_76_UI.webp',
  'rover-spectro': 'https://static.nanoka.cc/assets/ww/UIResources/Common/Image/IconRoleHead256/T_IconRoleHead256_5_UI.webp',
  'rover-havoc': 'https://static.nanoka.cc/assets/ww/UIResources/Common/Image/IconRoleHead256/T_IconRoleHead256_5_UI.webp',
})

export const DIRECT_BOSS_IMAGE_URLS: Record<string, string> = Object.freeze({
  'desolate-apparition': 'https://wuwa.akademiya.app/UIResources/Common/Image/IconMonsterHead/T_IconMonsterHead_34026_UI.webp',
})

export function resolveImageUrl(imageUrl?: string): string | undefined {
  if (!imageUrl) return undefined

  if (/^(?:[a-z][a-z\d+\-.]*:|data:)/i.test(imageUrl)) {
    return imageUrl
  }

  if (imageUrl.startsWith('/images/')) {
    const configuredBaseUrl = import.meta.env.BASE_URL === '/'
      ? './'
      : import.meta.env.BASE_URL
    const baseUrl = configuredBaseUrl.endsWith('/')
      ? configuredBaseUrl
      : `${configuredBaseUrl}/`
    return `${baseUrl}${imageUrl.slice(1)}`
  }

  return imageUrl
}

function extractEntitySlug(pathOrUrl?: string): string | undefined {
  if (!pathOrUrl) return undefined
  const match = pathOrUrl.match(/(?:characters|bosses)\/([^./]+)\.[a-z0-9]+$/i)
  return match ? match[1].toLowerCase() : undefined
}

export function getImageCandidates(
  imageUrl: string | undefined,
  remoteImageUrl: string | undefined,
  fallbackImageUrl: string | undefined,
  entityIdOrSlug?: string
): string[] {
  const slug = (entityIdOrSlug || extractEntitySlug(fallbackImageUrl) || extractEntitySlug(imageUrl) || '').toLowerCase()
  const directCdn = DIRECT_CHARACTER_IMAGE_URLS[slug] || DIRECT_BOSS_IMAGE_URLS[slug]

  const rawCandidates = [imageUrl, remoteImageUrl, directCdn, fallbackImageUrl]

  return rawCandidates
    .map((candidate) => resolveImageUrl(candidate))
    .filter((candidate, index, candidates): candidate is string =>
      Boolean(candidate) && candidates.indexOf(candidate) === index
    )
}
