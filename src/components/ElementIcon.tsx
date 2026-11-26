import { useState } from 'react'
import type { Element } from '@/engine/types'
import { getElementStyle } from './elementUtils'

interface ElementIconProps {
  element: Element | string
  size?: number
  className?: string
}

export function ElementIcon({ element, size = 14, className = '' }: ElementIconProps) {
  const style = getElementStyle(element as Element)
  const [failed, setFailed] = useState(false)

  if (!style.iconUrl || failed) {
    return (
      <span aria-hidden="true" className={className}>
        {style.iconSymbol}
      </span>
    )
  }

  return (
    <img
      src={style.iconUrl}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      onError={() => setFailed(true)}
      className={`inline-block object-contain shrink-0 ${className}`}
      style={{ width: size, height: size }}
    />
  )
}
