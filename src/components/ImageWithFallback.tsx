import { useMemo, useState, type ReactNode } from 'react'
import { getImageCandidates } from '@/utils/imageUrl'

interface ImageWithFallbackProps {
  imageUrl?: string
  remoteImageUrl?: string
  fallbackImageUrl?: string
  entityIdOrSlug?: string
  alt: string
  className?: string
  loading?: 'eager' | 'lazy'
  fallback: ReactNode
}

export function ImageWithFallback({
  imageUrl,
  fallbackImageUrl,
  entityIdOrSlug,
  alt,
  className,
  loading,
  fallback,
}: ImageWithFallbackProps) {
  const candidates = useMemo(
    () =>
      getImageCandidates(imageUrl, undefined, fallbackImageUrl, entityIdOrSlug).filter(
        (url) => !/^https?:\/\//i.test(url)
      ),
    [imageUrl, fallbackImageUrl, entityIdOrSlug]
  )
  const candidateKey = candidates.join('|')
  const [failedState, setFailedState] = useState({ key: '', index: 0 })
  const candidateIndex = failedState.key === candidateKey ? failedState.index : 0

  const currentUrl = candidates[candidateIndex]
  if (!currentUrl || /^https?:\/\//i.test(currentUrl)) return <>{fallback}</>

  return (
    <img
      src={currentUrl}
      alt={alt}
      className={className}
      loading={loading}
      onError={() => {
        setFailedState((state) => ({
          key: candidateKey,
          index: Math.min((state.key === candidateKey ? state.index : 0) + 1, candidates.length),
        }))
      }}
    />
  )
}
