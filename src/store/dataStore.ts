import { create } from 'zustand'
import { wuwaAdapter } from '@/engine/adapters/wuwa'
import type { Boss, Character, CharacterBuild, EquipmentSet, Weapon } from '@/engine/types'
import type { DataStatus, SyncProgress, SyncResult, UnifiedDataset } from '@/types/electron'

export const SYNC_TIMEOUT_MS = 90000

interface DataState {
  dataset: UnifiedDataset
  isLoading: boolean
  error: string | null
  isSyncing: boolean
  syncProgress: SyncProgress | null
  syncStatus: DataStatus | null
  syncResult: SyncResult | null
  syncError: string | null
  hasUnreadSyncReport: boolean
  isSyncModalOpen: boolean
  loadData: () => Promise<void>
  refreshData: () => Promise<void>
  restoreSeed: () => Promise<void>
  refreshDataStatus: () => Promise<void>
  startSync: () => Promise<SyncResult | null>
  openSyncModal: () => void
  closeSyncModal: () => void
  clearSyncReport: () => void
}

const fallbackDataset: UnifiedDataset = {
  characters: [...wuwaAdapter.characters],
  weapons: [...wuwaAdapter.weapons],
  echoes: [...wuwaAdapter.equipment],
  bosses: [...wuwaAdapter.bosses],
  builds: wuwaAdapter.builds ? { ...wuwaAdapter.builds } : undefined,
  version: wuwaAdapter.meta.dataVersion,
  updatedAt: wuwaAdapter.meta.dataUpdated,
  isSeed: true,
  conflicts: 0,
}

export function getBrowserFallbackStatus(): DataStatus {
  return {
    isReady: true,
    lastSync: null,
    version: '1.0.0-seed (Browser fallback)',
    isSeed: true,
    conflicts: 0,
    entities: {
      characters: wuwaAdapter.characters.length,
      weapons: wuwaAdapter.weapons.length,
      echoes: wuwaAdapter.equipment.length,
      bosses: wuwaAdapter.bosses.length,
    },
  }
}

const DATA_LOAD_TIMEOUT_MS = 3000
let activeSyncPromise: Promise<SyncResult | null> | null = null

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number, message: string): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error(message)), timeoutMs)
  })

  try {
    return await Promise.race([promise, timeout])
  } finally {
    if (timeoutId) clearTimeout(timeoutId)
  }
}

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

function isPlayableCharacter(c: Character): boolean {
  if (!c || !c.name || typeof c.name !== 'string') return false
  return Boolean(c.dataComplete || (c.element && c.rarity && c.weaponType))
}

function isValidBoss(b: Boss): boolean {
  return Boolean(b && b.name && typeof b.name === 'string')
}

function requestBrowserNotificationPermission() {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') return
  if (window.api?.onOpenSyncReport) return
  try {
    if (Notification.permission === 'default' && typeof Notification.requestPermission === 'function') {
      void Promise.resolve(Notification.requestPermission()).catch(() => undefined)
    }
  } catch {
    // Notification permission request unsupported or blocked
  }
}

function triggerBrowserSyncNotification(result: SyncResult | null, errorMessage?: string | null) {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') return
  // In Electron, native main-process notifications handle OS integration & focus.
  if (window.api?.onOpenSyncReport) return
  try {
    if (Notification.permission !== 'granted') return
    const isSuccess = Boolean(result?.success)
    const title = isSuccess ? 'Resonance — Data Sync Complete' : 'Resonance — Data Sync Failed'
    let body: string
    if (isSuccess && result) {
      const totalChars = result.summary?.totalCharacters ?? 0
      const totalWeapons = result.summary?.totalWeapons ?? 0
      body = `Synced ${totalChars} characters and ${totalWeapons} weapons. Click to open the sync report.`
    } else {
      const reason = errorMessage || result?.reason || result?.error || 'Synchronization failed.'
      body = `${reason} Click to view sync details.`
    }
    const notification = new Notification(title, { body })
    notification.onclick = () => {
      try {
        window.focus()
      } catch {
        // Focus unsupported in headless test environments
      }
      useDataStore.getState().openSyncModal()
    }
  } catch {
    // Web Notification API unavailable
  }
}

export function applyDataset(dataset: UnifiedDataset) {
  const cleanCharacters = dataset.characters.filter(isPlayableCharacter)
  const cleanBosses = dataset.bosses.filter(isValidBoss)
  const cleanBuilds: Record<string, CharacterBuild> | undefined =
    dataset.builds && typeof dataset.builds === 'object'
      ? dataset.builds
      : fallbackDataset.builds
  const cleaned: UnifiedDataset = {
    ...dataset,
    characters: cleanCharacters,
    weapons: dataset.weapons,
    echoes: dataset.echoes,
    bosses: cleanBosses,
    ...(Array.isArray(dataset.elements) ? { elements: dataset.elements } : {}),
    ...(cleanBuilds ? { builds: cleanBuilds } : {}),
  }
  useDataStore.setState({ dataset: cleaned })
}

async function loadFromSource(): Promise<UnifiedDataset> {
  if (typeof window === 'undefined' || !window.api?.getData) {
    return fallbackDataset
  }

  const result = await withTimeout(window.api.getData(), DATA_LOAD_TIMEOUT_MS, 'Dataset IPC request timed out')
  if (!result.success || !result.data || !isDataset(result.data)) {
    throw new Error(result.error || 'The active dataset could not be loaded.')
  }
  return result.data
}

export const useDataStore = create<DataState>((set, get) => ({
  dataset: fallbackDataset,
  isLoading: false,
  error: null,
  isSyncing: false,
  syncProgress: null,
  syncStatus: null,
  syncResult: null,
  syncError: null,
  hasUnreadSyncReport: false,
  isSyncModalOpen: false,

  openSyncModal: () => set({ isSyncModalOpen: true, hasUnreadSyncReport: false }),
  closeSyncModal: () => set({ isSyncModalOpen: false }),
  clearSyncReport: () => set({ syncResult: null, syncError: null, syncProgress: null, hasUnreadSyncReport: false }),

  refreshDataStatus: async () => {
    if (typeof window !== 'undefined' && window.api?.getDataStatus) {
      const status = await window.api.getDataStatus()
      set({ syncStatus: status })
      return
    }
    set({ syncStatus: getBrowserFallbackStatus() })
  },

  loadData: async () => {
    set({ isLoading: true, error: null })
    try {
      const dataset = await loadFromSource()
      applyDataset(dataset)
      set({ isLoading: false })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'The dataset could not be loaded.'
      set({ isLoading: false, error: message })
    }
  },

  refreshData: async () => {
    await get().loadData()
  },

  startSync: async () => {
    if (activeSyncPromise) {
      return activeSyncPromise
    }

    if (typeof window === 'undefined' || !window.api?.syncData) {
      set({
        syncError: 'Live synchronization is unavailable in browser mode. Use the Electron app to sync data.',
        isSyncing: false,
        syncProgress: null,
      })
      return null
    }

    requestBrowserNotificationPermission()

    set({
      isSyncing: true,
      syncError: null,
      hasUnreadSyncReport: false,
      syncProgress: {
        stage: 'starting',
        message: 'Starting background sync...',
        percent: 5,
      },
    })

    const runPromise = (async (): Promise<SyncResult | null> => {
      try {
        const result = await withTimeout(
          window.api!.syncData(),
          SYNC_TIMEOUT_MS,
          'Synchronization timed out. The previous dataset remains active.'
        )

        if (!result || !result.success) {
          const failureMsg = result?.reason || result?.error || 'Synchronization failed'
          set({
            syncResult: result ?? null,
            syncError: failureMsg,
            isSyncing: false,
            syncProgress: { stage: 'error', message: failureMsg, percent: 100 },
            hasUnreadSyncReport: !get().isSyncModalOpen,
          })
          triggerBrowserSyncNotification(result ?? null, failureMsg)
          return result ?? null
        }

        try {
          await get().refreshDataStatus()
        } catch {
          // Status refresh failed silently; report still succeeded
        }
        try {
          await get().loadData()
        } catch {
          // Reload will also happen via data:updated IPC event
        }

        set({
          syncResult: result,
          syncError: null,
          isSyncing: false,
          syncProgress: { stage: 'complete', message: 'Sync complete', percent: 100 },
          hasUnreadSyncReport: !get().isSyncModalOpen,
        })
        triggerBrowserSyncNotification(result)
        return result
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Synchronization failed'
        set({
          syncError: message,
          isSyncing: false,
          syncProgress: { stage: 'error', message, percent: 100 },
          hasUnreadSyncReport: !get().isSyncModalOpen,
        })
        triggerBrowserSyncNotification(null, message)
        return null
      } finally {
        activeSyncPromise = null
      }
    })()

    activeSyncPromise = runPromise
    return runPromise
  },

  restoreSeed: async () => {
    set({ isLoading: true, error: null, syncError: null })
    try {
      if (typeof window !== 'undefined' && window.api?.restoreSeed) {
        const result = await window.api.restoreSeed()
        if (!result.success || !result.data || !isDataset(result.data)) {
          throw new Error(result.error || 'Bundled data could not be restored.')
        }
        applyDataset(result.data)
        set({
          isLoading: false,
          syncResult: null,
          syncProgress: null,
          hasUnreadSyncReport: false,
        })
        try {
          await get().refreshDataStatus()
        } catch {
          // Ignore non-fatal status refresh errors
        }
        return
      }

      applyDataset(fallbackDataset)
      set({
        isLoading: false,
        syncResult: null,
        syncProgress: null,
        hasUnreadSyncReport: false,
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Bundled data could not be restored.'
      set({ isLoading: false, error: message, syncError: message })
    }
  },
}))

export function subscribeToDataUpdates(): () => void {
  if (typeof window === 'undefined' || !window.api) {
    return () => undefined
  }
  const cleanups: Array<() => void> = []

  if (window.api.onDataUpdated) {
    cleanups.push(
      window.api.onDataUpdated(() => {
        void useDataStore.getState().refreshData()
      })
    )
  }

  if (window.api.onSyncProgress) {
    cleanups.push(
      window.api.onSyncProgress((progress) => {
        if (useDataStore.getState().isSyncing) {
          useDataStore.setState({ syncProgress: progress })
        }
      })
    )
  }

  if (window.api.onOpenSyncReport) {
    cleanups.push(
      window.api.onOpenSyncReport(() => {
        useDataStore.getState().openSyncModal()
      })
    )
  }

  return () => {
    cleanups.forEach((cleanup) => cleanup())
  }
}
