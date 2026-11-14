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
