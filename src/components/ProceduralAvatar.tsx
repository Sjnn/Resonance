import { useId } from 'react'
import type { Element, Rarity } from '@/engine/types'
import { getElementStyle } from './elementUtils'
import { ElementIcon } from './ElementIcon'

interface ProceduralAvatarProps {
  name: string
  element?: Element
  rarity?: Rarity
  size?: 'sm' | 'md' | 'lg' | 'full'
  className?: string
  showLabel?: boolean
}

export function ProceduralAvatar({
  name,
  element = 'Spectro',
  rarity = 'S',
  size = 'md',
  className = '',
  showLabel = true,
}: ProceduralAvatarProps) {
  const elementStyle = getElementStyle(element)
  const isS = rarity === 'S'
  const initial = name ? name.trim().charAt(0).toUpperCase() : '?'
  const uniqueId = useId().replace(/:/g, '')

  const glowId = `avatar-glow-${uniqueId}`
  const ringId = `avatar-ring-${uniqueId}`

  if (size === 'sm') {
    return (
      <div
        className={`relative w-full h-full flex items-center justify-center overflow-hidden select-none ${className}`}
        style={{
          background: `radial-gradient(circle at 50% 45%, ${elementStyle.bg}, rgba(10, 10, 16, 0.95))`,
        }}
        aria-label={`${name} procedural avatar`}
      >
        <svg
          viewBox="0 0 64 64"
          className="w-full h-full absolute inset-0 pointer-events-none"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={elementStyle.color} stopOpacity="0.35" />
              <stop offset="100%" stopColor="#0a0a10" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="32" cy="32" r="30" fill={`url(#${glowId})`} />
          <circle
            cx="32"
            cy="32"
            r="26"
            fill="none"
            stroke={elementStyle.color}
            strokeWidth="1.5"
            strokeOpacity="0.5"
            strokeDasharray="4 3"
          />
        </svg>
        <div className="relative z-10 flex flex-col items-center justify-center leading-none">
          <span
            className="font-black text-sm drop-shadow-md"
            style={{ color: '#ffffff' }}
          >
            {initial}
          </span>
          <span
            className="mt-0.5 flex items-center justify-center opacity-90"
            style={{ color: elementStyle.color }}
          >
            <ElementIcon element={element} size={10} />
          </span>
        </div>
      </div>
    )
  }

  return (
    <div
      className={`relative w-full h-full flex flex-col items-center justify-center p-3 select-none overflow-hidden ${className}`}
      style={{
        background: `radial-gradient(circle at 50% 35%, ${elementStyle.bg}, rgba(8, 8, 14, 0.98))`,
      }}
      aria-label={`${name} procedural avatar`}
    >
      {/* Background Holographic Geometric Canvas */}
      <svg
        viewBox="0 0 160 160"
        className="w-full h-full max-w-[150px] max-h-[150px] absolute inset-0 m-auto pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={glowId} cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor={elementStyle.color} stopOpacity="0.45" />
            <stop offset="60%" stopColor={elementStyle.color} stopOpacity="0.12" />
            <stop offset="100%" stopColor="#060810" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={ringId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={elementStyle.color} stopOpacity="0.8" />
            <stop offset="100%" stopColor={isS ? '#fbbf24' : '#a855f7'} stopOpacity="0.4" />
          </linearGradient>
        </defs>

        {/* Ambient Glow */}
        <circle cx="80" cy="80" r="72" fill={`url(#${glowId})`} />

        {/* Outer Orbit Ring */}
        <circle
          cx="80"
          cy="80"
          r="66"
          fill="none"
          stroke={`url(#${ringId})`}
          strokeWidth="1.5"
          strokeDasharray="6 4"
          className="opacity-70"
        />

        {/* Inner Tactical Sigil Frame */}
        <polygon
          points="80,24 130,52 130,108 80,136 30,108 30,52"
          fill="#0c0e18"
          fillOpacity="0.65"
          stroke={elementStyle.color}
          strokeWidth="1.5"
          strokeOpacity="0.4"
        />

        {/* Diagonal Crosshair Accents */}
        <line x1="80" y1="18" x2="80" y2="28" stroke={elementStyle.color} strokeWidth="2" strokeOpacity="0.8" />
        <line x1="80" y1="132" x2="80" y2="142" stroke={elementStyle.color} strokeWidth="2" strokeOpacity="0.8" />
        <line x1="24" y1="80" x2="34" y2="80" stroke={elementStyle.color} strokeWidth="2" strokeOpacity="0.8" />
        <line x1="126" y1="80" x2="136" y2="80" stroke={elementStyle.color} strokeWidth="2" strokeOpacity="0.8" />
      </svg>

      {/* Foreground Monogram & Element Info */}
      <div className="relative z-10 flex flex-col items-center justify-center gap-1.5 text-center">
        <div
          className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center shadow-2xl border backdrop-blur-md transition-transform duration-300"
          style={{
            backgroundColor: 'rgba(12, 14, 24, 0.75)',
            borderColor: elementStyle.border,
            boxShadow: `0 0 24px ${elementStyle.glow}, inset 0 0 14px ${elementStyle.bg}`,
          }}
        >
          <span
            className="text-2xl sm:text-3xl font-black tracking-wider"
            style={{
              color: '#ffffff',
              textShadow: `0 0 18px ${elementStyle.color}`,
            }}
          >
            {initial}
          </span>
        </div>

        {showLabel && (
          <div className="flex flex-col items-center">
            <span
              className="text-[11px] font-extrabold uppercase tracking-widest flex items-center gap-1"
              style={{ color: elementStyle.color }}
            >
              <ElementIcon element={element} size={12} />
              <span>{element}</span>
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
