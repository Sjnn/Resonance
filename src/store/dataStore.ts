import { create } from 'zustand'
import { wuwaAdapter } from '@/engine/adapters/wuwa'
import type { Boss, Character, EquipmentSet, Weapon } from '@/engine/types'
import type { UnifiedDataset } from '@/types/electron'

interface DataState {
  dataset: UnifiedDataset
  isLoading: boolean
  error: string | null
  loadData: () => Promise<void>
  refreshData: () => Promise<void>
  restoreSeed: () => Promise<void>
}

const fallbackDataset: UnifiedDataset = {
  characters: [...wuwaAdapter.characters],
  weapons: [...wuwaAdapter.weapons],
  echoes: [...wuwaAdapter.equipment],
  bosses: [...wuwaAdapter.bosses],
  version: wuwaAdapter.meta.dataVersion,
  updatedAt: wuwaAdapter.meta.dataUpdated,
  isSeed: true,
  conflicts: 0,
}
const DATA_LOAD_TIMEOUT_MS = 3000

function isArrayOf<T>(value: unknown): value is T[] {
  return Array.isArray(value)
}

function isDataset(value: unknown): value is UnifiedDataset {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Partial<UnifiedDataset>
  return (
    isArrayOf<Character>(candidate.characters) &&
    isArrayOf<Weapon>(candidate.weapons) &&
    isArrayOf<EquipmentSet>(candidate.echoes) &&
    isArrayOf<Boss>(candidate.bosses) &&
    typeof candidate.version === 'string' &&
    (candidate.updatedAt === null || typeof candidate.updatedAt === 'string') &&
    typeof candidate.isSeed === 'boolean'
  )
}

const NON_CHARACTER_NAME_PATTERNS = [
  /\bhachikun\b/i,
  /\b(?:camera|banner|logo|promo(?:tional)?|advert(?:isement)?|screenshot)\b/i,
  /\bapp(?:lication)?\s+(?:icon|banner|asset)\b/i,
  /\bevent\s+(?:asset|banner|icon)\b/i,
]

function isPlayableCharacter(c: Character): boolean {
  if (!c || !c.name || typeof c.name !== 'string') return false
  if (NON_CHARACTER_NAME_PATTERNS.some((pattern) => pattern.test(c.name))) return false
  return Boolean(c.dataComplete || (c.element && c.rarity && c.weaponType))
}

function isValidBoss(b: Boss): boolean {
  if (!b || !b.name || typeof b.name !== 'string') return false
  if (NON_CHARACTER_NAME_PATTERNS.some((pattern) => pattern.test(b.name))) return false
  return true
}

function applyDataset(dataset: UnifiedDataset) {
  const cleanCharacters = dataset.characters.filter(isPlayableCharacter)
  const cleanBosses = dataset.bosses.filter(isValidBoss)
  wuwaAdapter.characters.splice(0, wuwaAdapter.characters.length, ...cleanCharacters)
  wuwaAdapter.weapons.splice(0, wuwaAdapter.weapons.length, ...dataset.weapons)
  wuwaAdapter.equipment.splice(0, wuwaAdapter.equipment.length, ...dataset.echoes)
  wuwaAdapter.bosses.splice(0, wuwaAdapter.bosses.length, ...cleanBosses)
  wuwaAdapter.meta.dataVersion = dataset.version
  wuwaAdapter.meta.dataUpdated = dataset.updatedAt?.slice(0, 10) ?? 'Unknown'
}

async function loadFromSource(): Promise<UnifiedDataset> {
  if (typeof window === 'undefined' || !window.api?.getData) {
    return fallbackDataset
  }

  let timeoutId: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error('Dataset IPC request timed out')), DATA_LOAD_TIMEOUT_MS)
  })

  let result
  try {
    result = await Promise.race([window.api.getData(), timeout])
  } finally {
    if (timeoutId) clearTimeout(timeoutId)
  }
  if (!result.success || !result.data || !isDataset(result.data)) {
    throw new Error(result.error || 'The active dataset could not be loaded.')
  }
  return result.data
}

export const useDataStore = create<DataState>((set) => ({
  dataset: fallbackDataset,
  isLoading: false,
  error: null,

  loadData: async () => {
    set({ isLoading: true, error: null })
    try {
      const dataset = await loadFromSource()
      applyDataset(dataset)
      set({ dataset, isLoading: false })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'The dataset could not be loaded.'
      set({ isLoading: false, error: message })
    }
  },

  refreshData: async () => {
    await useDataStore.getState().loadData()
  },

  restoreSeed: async () => {
    set({ isLoading: true, error: null })
    try {
      if (typeof window !== 'undefined' && window.api?.restoreSeed) {
        const result = await window.api.restoreSeed()
        if (!result.success || !result.data || !isDataset(result.data)) {
          throw new Error(result.error || 'Bundled data could not be restored.')
        }
        applyDataset(result.data)
        set({ dataset: result.data, isLoading: false })
        return
      }

      applyDataset(fallbackDataset)
      set({ dataset: fallbackDataset, isLoading: false })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Bundled data could not be restored.'
      set({ isLoading: false, error: message })
    }
  },
}))

export function subscribeToDataUpdates(): () => void {
  if (typeof window !== 'undefined' && window.api?.onDataUpdated) {
    return window.api.onDataUpdated(() => {
      void useDataStore.getState().refreshData()
    })
  }
  return () => undefined
}
