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

export function getImageCandidates(
  imageUrl: string | undefined,
  remoteImageUrl: string | undefined,
  fallbackImageUrl: string | undefined
): string[] {
  return [imageUrl, remoteImageUrl, fallbackImageUrl]
    .map((candidate) => resolveImageUrl(candidate))
    .filter((candidate, index, candidates): candidate is string =>
      Boolean(candidate) && candidates.indexOf(candidate) === index
    )
}
