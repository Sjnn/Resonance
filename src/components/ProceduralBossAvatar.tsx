import { useId } from 'react'
import type { Element } from '@/engine/types'
import { getElementStyle } from './elementUtils'

interface ProceduralBossAvatarProps {
  name: string
  element?: Element
  size?: 'sm' | 'md' | 'lg'
  className?: string
  showLabel?: boolean
}

export function ProceduralBossAvatar({
  name,
  element,
  size = 'md',
  className = '',
  showLabel = false,
}: ProceduralBossAvatarProps) {
  const elementStyle = element ? getElementStyle(element) : undefined
  const initial = name ? name.trim().charAt(0).toUpperCase() : 'B'
  const uniqueId = useId().replace(/:/g, '')

  const glowColor = elementStyle ? elementStyle.color : '#ef4444'
  const frameColor = elementStyle ? elementStyle.border : 'rgba(239, 68, 68, 0.4)'

  if (size === 'sm') {
    return (
      <div
        className={`relative w-full h-full flex items-center justify-center overflow-hidden rounded-xl select-none bg-surface-950 border ${className}`}
        style={{ borderColor: frameColor }}
        aria-label={`${name} boss avatar`}
      >
        <div
          className="absolute inset-0 opacity-40 pointer-events-none"
          style={{
            background: `radial-gradient(circle at 50% 50%, ${glowColor}44, transparent 70%)`,
          }}
        />
        <svg viewBox="0 0 48 48" className="w-full h-full absolute inset-0 pointer-events-none" aria-hidden="true">
          <circle cx="24" cy="24" r="20" fill="none" stroke={glowColor} strokeWidth="1" strokeDasharray="3 3" opacity="0.6" />
          <polygon points="24,6 42,24 24,42 6,24" fill="none" stroke={glowColor} strokeWidth="1" opacity="0.4" />
        </svg>
        <span
          className="relative z-10 font-black text-xs tracking-wider"
          style={{
            color: '#ffffff',
            textShadow: `0 0 8px ${glowColor}`,
          }}
        >
          {initial}
        </span>
      </div>
    )
  }

  return (
    <div
      className={`relative w-full h-full flex flex-col items-center justify-center p-3 rounded-2xl select-none overflow-hidden bg-surface-950 border ${className}`}
      style={{
        borderColor: frameColor,
        background: `radial-gradient(ellipse at 50% 40%, rgba(220, 38, 38, 0.18), rgba(8, 9, 16, 0.98))`,
      }}
      aria-label={`${name} boss avatar`}
    >
      <svg
        viewBox="0 0 120 120"
        className="w-full h-full max-w-[110px] max-h-[110px] absolute inset-0 m-auto pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`bossGlow-${uniqueId}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={glowColor} stopOpacity="0.35" />
            <stop offset="100%" stopColor="#0a0a10" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Ambient Glow */}
        <circle cx="60" cy="60" r="54" fill={`url(#bossGlow-${uniqueId})`} />

        {/* Tactical Calamity Crosshairs */}
        <circle cx="60" cy="60" r="48" fill="none" stroke={glowColor} strokeWidth="1.5" strokeDasharray="6 4" opacity="0.6" />
        <polygon points="60,14 104,60 60,106 16,60" fill="#0f111a" fillOpacity="0.75" stroke={glowColor} strokeWidth="1.5" opacity="0.7" />

        {/* Calamity Corner Brackets */}
        <path d="M 22 36 L 22 22 L 36 22" fill="none" stroke={glowColor} strokeWidth="2" opacity="0.9" />
        <path d="M 98 36 L 98 22 L 84 22" fill="none" stroke={glowColor} strokeWidth="2" opacity="0.9" />
        <path d="M 22 84 L 22 98 L 36 98" fill="none" stroke={glowColor} strokeWidth="2" opacity="0.9" />
        <path d="M 98 84 L 98 98 L 84 98" fill="none" stroke={glowColor} strokeWidth="2" opacity="0.9" />
      </svg>

      {/* Foreground Monogram */}
      <div className="relative z-10 flex flex-col items-center justify-center">
        <div
          className="w-12 h-12 rounded-xl flex items-center justify-center shadow-xl border backdrop-blur-md"
          style={{
            backgroundColor: 'rgba(16, 18, 28, 0.85)',
            borderColor: frameColor,
            boxShadow: `0 0 20px rgba(239, 68, 68, 0.25)`,
          }}
        >
          <span
            className="text-2xl font-black tracking-wider"
            style={{
              color: '#ffffff',
              textShadow: `0 0 14px ${glowColor}`,
            }}
          >
            {initial}
          </span>
        </div>

        {showLabel && (
          <span className="text-[10px] font-black uppercase tracking-widest text-red-400 mt-2">
            CALAMITY
          </span>
        )}
      </div>
    </div>
  )
}
