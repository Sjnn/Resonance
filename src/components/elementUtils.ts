import type { Element } from '@/engine/types'

export interface ElementStyle {
  name: Element
  color: string
  bg: string
  border: string
  glow: string
  iconUrl: string
  iconSymbol: string
}

export const ELEMENT_STYLES: Record<string, ElementStyle> = {
  Aero: {
    name: 'Aero',
    color: '#34d399',
    bg: 'rgba(52, 211, 153, 0.12)',
    border: 'rgba(52, 211, 153, 0.35)',
    glow: 'rgba(52, 211, 153, 0.25)',
    iconUrl: '/images/wuwa/elements/aero.png',
    iconSymbol: '▲',
  },
  Spectro: {
    name: 'Spectro',
    color: '#fde047',
    bg: 'rgba(253, 224, 71, 0.12)',
    border: 'rgba(253, 224, 71, 0.35)',
    glow: 'rgba(253, 224, 71, 0.25)',
    iconUrl: '/images/wuwa/elements/spectro.png',
    iconSymbol: '✦',
  },
  Fusion: {
    name: 'Fusion',
    color: '#fb923c',
    bg: 'rgba(251, 146, 60, 0.12)',
    border: 'rgba(251, 146, 60, 0.35)',
    glow: 'rgba(251, 146, 60, 0.25)',
    iconUrl: '/images/wuwa/elements/fusion.png',
    iconSymbol: '✹',
  },
  Glacio: {
    name: 'Glacio',
    color: '#7dd3fc',
    bg: 'rgba(125, 211, 252, 0.12)',
    border: 'rgba(125, 211, 252, 0.35)',
    glow: 'rgba(125, 211, 252, 0.25)',
    iconUrl: '/images/wuwa/elements/glacio.png',
    iconSymbol: '❄',
  },
  Electro: {
    name: 'Electro',
    color: '#c084fc',
    bg: 'rgba(192, 132, 252, 0.12)',
    border: 'rgba(192, 132, 252, 0.35)',
    glow: 'rgba(192, 132, 252, 0.25)',
    iconUrl: '/images/wuwa/elements/electro.png',
    iconSymbol: '⚡',
  },
  Havoc: {
    name: 'Havoc',
    color: '#f472b6',
    bg: 'rgba(244, 114, 182, 0.12)',
    border: 'rgba(244, 114, 182, 0.35)',
    glow: 'rgba(244, 114, 182, 0.25)',
    iconUrl: '/images/wuwa/elements/havoc.png',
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
      iconUrl: '',
      iconSymbol: '•',
    }
  )
}
