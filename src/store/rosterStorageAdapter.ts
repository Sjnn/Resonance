import type { StateStorage } from 'zustand/middleware'

const memoryStore = new Map<string, string>()
const IPC_TIMEOUT_MS = 3000

async function withTimeout<T>(promise: Promise<T>, message: string): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error(message)), IPC_TIMEOUT_MS)
  })

  try {
    return await Promise.race([promise, timeout])
  } finally {
    if (timeoutId) clearTimeout(timeoutId)
  }
}

/**
 * Storage adapter bridging Zustand persist to Electron's IPC API (`window.api`).
 * If running in a web browser or tests without Electron (`window.api` undefined),
 * it seamlessly falls back to `localStorage` (or memory storage if unavailable).
 */
export const rosterStorageAdapter: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    // 1. Electron IPC Environment
    if (typeof window !== 'undefined' && window.api?.loadRoster) {
      let result
      try {
        result = await withTimeout(window.api.loadRoster(), 'Roster IPC request timed out')
      } catch (err) {
        console.error('[Resonance] Failed to load roster via Electron IPC:', err)
        return null
      }

      if (result.success) {
        if (result.data) {
          if (result.recoveredFromBackup) {
            console.warn('[Resonance] Roster recovered from backup copy:', result.error)
          }
          // Return { version, state } unchanged if present
          if (typeof result.data.version === 'number' && result.data.state !== undefined) {
            return JSON.stringify({ version: result.data.version, state: result.data.state })
          }
          // Legacy format ({ owned, activeGame } without version) -> signal v0 to trigger migration
          const state = result.data.state ?? result.data
          return JSON.stringify({ state, version: 0 })
        }
        return null
      }

      // Roster file was corrupted and could not be recovered
      console.error('[Resonance] Failed to load roster via Electron IPC:', result.error)
      throw new Error(result.error || 'Failed to load roster from disk')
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
        // Preserve { version, state } rather than stripping version
        const payloadToPersist =
          parsed && typeof parsed === 'object' && 'state' in parsed
            ? { version: typeof parsed.version === 'number' ? parsed.version : 1, state: parsed.state }
            : { version: 1, state: parsed }
        const result = await window.api.saveRoster(payloadToPersist)
        if (result && !result.success) {
          console.error('[Resonance] Failed to save roster via Electron IPC:', result.error)
          throw new Error(result.error || 'Failed to save roster')
        }
        return
      } catch (err) {
        console.error('[Resonance] Failed to save roster via Electron IPC:', err)
        throw err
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
          version: 1,
          state: {
            owned: { wuwa: {}, zzz: {}, endfield: {}, nte: {} },
            activeGame: 'wuwa',
          },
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
