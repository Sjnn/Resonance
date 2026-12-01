import { useMemo, useState } from 'react'
import type { Element } from '@/engine/types'
import { useDataStore } from '@/store/dataStore'
import { getImageCandidates } from '@/utils/imageUrl'
import { getElementStyle } from './elementUtils'

interface ElementIconProps {
  element: Element | string
  size?: number
  className?: string
}

export function ElementIcon({ element, size = 18, className = '' }: ElementIconProps) {
  const style = getElementStyle(element as Element)
  const syncedElements = useDataStore((state) => state.dataset.elements)
  const syncedUrl = useMemo(() => {
    if (!syncedElements || syncedElements.length === 0) return undefined
    const normalizedId = String(element).trim().toLowerCase()
    return syncedElements.find(
      (entry) => entry.id.toLowerCase() === normalizedId || entry.name.toLowerCase() === normalizedId
    )?.imageUrl
  }, [syncedElements, element])

  const candidates = useMemo(
    () => getImageCandidates(syncedUrl, undefined, style.iconUrl),
    [syncedUrl, style.iconUrl]
  )
  const candidateKey = candidates.join('|')
  const [failedState, setFailedState] = useState({ key: '', index: 0 })
  const candidateIndex = failedState.key === candidateKey ? failedState.index : 0

  const resolvedUrl = candidates[candidateIndex]
  if (!resolvedUrl) {
    return (
      <span aria-hidden="true" className={className}>
        {style.iconSymbol}
      </span>
    )
  }

  return (
    <img
      src={resolvedUrl}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      onError={() => {
        setFailedState((state) => ({
          key: candidateKey,
          index: Math.min((state.key === candidateKey ? state.index : 0) + 1, candidates.length),
        }))
      }}
      className={`inline-block object-contain shrink-0 ${className}`}
      style={{ width: size, height: size }}
    />
  )
}
