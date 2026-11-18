export function resolveImageUrl(imageUrl?: string): string | undefined {
  if (!imageUrl) return undefined

  if (/^https?:\/\//i.test(imageUrl)) {
    return undefined
  }

  if (imageUrl.startsWith('resonance-asset://') || imageUrl.startsWith('data:')) {
    return imageUrl
  }

  if (imageUrl.startsWith('/images/') || imageUrl.startsWith('./images/')) {
    const configuredBaseUrl = import.meta.env.BASE_URL === '/' ? './' : import.meta.env.BASE_URL
    const baseUrl = configuredBaseUrl.endsWith('/') ? configuredBaseUrl : `${configuredBaseUrl}/`
    const relativePath = imageUrl.startsWith('./') ? imageUrl.slice(2) : imageUrl.slice(1)
    return `${baseUrl}${relativePath}`
  }

  return undefined
}

export function getImageCandidates(
  imageUrl: string | undefined,
  _remoteImageUrl: string | undefined,
  fallbackImageUrl: string | undefined,
  _entityIdOrSlug?: string
): string[] {
  const rawCandidates = [imageUrl, fallbackImageUrl]

  return rawCandidates
    .map((candidate) => resolveImageUrl(candidate))
    .filter((candidate, index, candidates): candidate is string =>
      Boolean(candidate) && candidates.indexOf(candidate) === index
    )
}
