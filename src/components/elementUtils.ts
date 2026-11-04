import type { Element, Rarity } from '@/engine/types'

export interface ElementStyle {
  name: Element
  color: string
  bg: string
  border: string
  glow: string
  iconSymbol: string
}

export const ELEMENT_STYLES: Record<string, ElementStyle> = {
  Aero: {
    name: 'Aero',
    color: '#34d399',
    bg: 'rgba(52, 211, 153, 0.12)',
    border: 'rgba(52, 211, 153, 0.35)',
    glow: 'rgba(52, 211, 153, 0.25)',
    iconSymbol: '▲',
  },
  Spectro: {
    name: 'Spectro',
    color: '#fde047',
    bg: 'rgba(253, 224, 71, 0.12)',
    border: 'rgba(253, 224, 71, 0.35)',
    glow: 'rgba(253, 224, 71, 0.25)',
    iconSymbol: '✦',
  },
  Fusion: {
    name: 'Fusion',
    color: '#fb923c',
    bg: 'rgba(251, 146, 60, 0.12)',
    border: 'rgba(251, 146, 60, 0.35)',
    glow: 'rgba(251, 146, 60, 0.25)',
    iconSymbol: '✹',
  },
  Glacio: {
    name: 'Glacio',
    color: '#7dd3fc',
    bg: 'rgba(125, 211, 252, 0.12)',
    border: 'rgba(125, 211, 252, 0.35)',
    glow: 'rgba(125, 211, 252, 0.25)',
    iconSymbol: '❄',
  },
  Electro: {
    name: 'Electro',
    color: '#c084fc',
    bg: 'rgba(192, 132, 252, 0.12)',
    border: 'rgba(192, 132, 252, 0.35)',
    glow: 'rgba(192, 132, 252, 0.25)',
    iconSymbol: '⚡',
  },
  Havoc: {
    name: 'Havoc',
    color: '#f472b6',
    bg: 'rgba(244, 114, 182, 0.12)',
    border: 'rgba(244, 114, 182, 0.35)',
    glow: 'rgba(244, 114, 182, 0.25)',
    iconSymbol: '❖',
  },
}

export function getElementStyle(element: Element): ElementStyle {
  return (
    ELEMENT_STYLES[element] ?? {
      name: element,
      color: '#94a3b8',
      bg: 'rgba(148, 163, 184, 0.12)',
      border: 'rgba(148, 163, 184, 0.35)',
      glow: 'rgba(148, 163, 184, 0.25)',
      iconSymbol: '•',
    }
  )
}

export function getRarityBorder(rarity?: Rarity): string {
  if (rarity === 'S') return 'border-amber-400/50 shadow-[0_0_12px_rgba(251,191,36,0.15)]'
  if (rarity === 'A') return 'border-purple-400/50 shadow-[0_0_12px_rgba(168,85,247,0.15)]'
  return 'border-zinc-700'
}
