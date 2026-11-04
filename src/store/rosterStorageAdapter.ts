import type { StateStorage } from 'zustand/middleware'

const memoryStore = new Map<string, string>()

/**
 * Storage adapter bridging Zustand persist to Electron's IPC API (`window.api`).
 * If running in a web browser or tests without Electron (`window.api` undefined),
 * it seamlessly falls back to `localStorage` (or memory storage if unavailable).
 */
export const rosterStorageAdapter: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    // 1. Electron IPC Environment
    if (typeof window !== 'undefined' && window.api?.loadRoster) {
      try {
        const result = await window.api.loadRoster()
        if (result.success && result.data) {
          if (result.recoveredFromBackup) {
            console.warn('[Resonance] Roster recovered from backup copy:', result.error)
          }
          // Zustand expects a wrapped structure: { state, version }
          return JSON.stringify({ state: result.data, version: 0 })
        }
        return null
      } catch (err) {
        console.error('[Resonance] Failed to load roster via Electron IPC:', err)
        return null
      }
    }

    // 2. Browser LocalStorage Environment
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        return window.localStorage.getItem(name)
      } catch {
        return memoryStore.get(name) ?? null
      }
    }

    // 3. Fallback in-memory
    return memoryStore.get(name) ?? null
  },

  setItem: async (name: string, value: string): Promise<void> => {
    // 1. Electron IPC Environment
    if (typeof window !== 'undefined' && window.api?.saveRoster) {
      try {
        const parsed = JSON.parse(value)
        const stateToPersist = parsed?.state ?? parsed
        await window.api.saveRoster(stateToPersist)
        return
      } catch (err) {
        console.error('[Resonance] Failed to save roster via Electron IPC:', err)
        return
      }
    }

    // 2. Browser LocalStorage Environment
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem(name, value)
        return
      } catch {
        memoryStore.set(name, value)
        return
      }
    }

    // 3. Fallback in-memory
    memoryStore.set(name, value)
  },

  removeItem: async (name: string): Promise<void> => {
    // 1. Electron IPC Environment
    if (typeof window !== 'undefined' && window.api?.saveRoster) {
      try {
        await window.api.saveRoster({
          owned: { wuwa: {}, zzz: {}, endfield: {}, nte: {} },
          activeGame: 'wuwa',
        })
        return
      } catch (err) {
        console.error('[Resonance] Failed to clear roster via Electron IPC:', err)
        return
      }
    }

    // 2. Browser LocalStorage Environment
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.removeItem(name)
        return
      } catch {
        memoryStore.delete(name)
        return
      }
    }

    // 3. Fallback in-memory
    memoryStore.delete(name)
  },
}
