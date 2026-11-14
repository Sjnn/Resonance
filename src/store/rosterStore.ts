import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { GameId } from '@/engine/types'
import { rosterStorageAdapter } from './rosterStorageAdapter'

export interface OwnedEntry {
  characterId: string
  /** 0 = owned but no sequences; 1–6 = constellation/sequence level */
  sequences: number
  planningOnly: boolean
  /** Equipped weapon ID */
  weaponId?: string
}

export interface RosterSnapshot {
  version: 1
  activeGame: GameId
  owned: Record<GameId, Record<string, OwnedEntry>>
}

const gameIds: GameId[] = ['wuwa', 'zzz', 'endfield', 'nte']

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value))
}

export function isRosterSnapshot(value: unknown): value is RosterSnapshot {
  if (!isRecord(value) || value.version !== 1 || !gameIds.includes(value.activeGame as GameId)) {
    return false
  }

  if (!isRecord(value.owned)) return false
  const owned = value.owned

  return gameIds.every((game) => {
    const gameRoster = owned[game]
    if (!isRecord(gameRoster)) return false

    return Object.values(gameRoster).every((rawEntry) => {
      if (!isRecord(rawEntry)) return false
      const sequences = rawEntry.sequences
      if (typeof sequences !== 'number' || !Number.isInteger(sequences) || sequences < 0 || sequences > 6) {
        return false
      }
      return (
        typeof rawEntry.characterId === 'string' &&
        typeof rawEntry.planningOnly === 'boolean' &&
        (rawEntry.weaponId === undefined || typeof rawEntry.weaponId === 'string')
      )
    })
  })
}

interface RosterState {
  /** Per-game ownership map: gameId → characterId → OwnedEntry */
  owned: Record<GameId, Record<string, OwnedEntry>>
  activeGame: GameId

  setActiveGame: (game: GameId) => void
  setOwned: (game: GameId, characterId: string, sequences?: number, weaponId?: string) => void
  setUnowned: (game: GameId, characterId: string) => void
  toggleOwned: (game: GameId, characterId: string) => void
  setSequences: (game: GameId, characterId: string, sequences: number) => void
  setEquippedWeapon: (game: GameId, characterId: string, weaponId: string | undefined) => void
  getEquippedWeapon: (game: GameId, characterId: string) => string | undefined
  isOwned: (game: GameId, characterId: string) => boolean
  getOwnedIds: (game: GameId) => Set<string>
  clearRoster: (game: GameId) => void
  exportSnapshot: () => RosterSnapshot
  importSnapshot: (snapshot: unknown) => void
}

const emptyGameRoster = (): Record<GameId, Record<string, OwnedEntry>> => ({
  wuwa: {},
  zzz: {},
  endfield: {},
  nte: {},
})

export const useRosterStore = create<RosterState>()(
  persist(
    (set, get) => ({
      owned: emptyGameRoster(),
      activeGame: 'wuwa',

      setActiveGame: (game) => set({ activeGame: game }),

      setOwned: (game, characterId, sequences, weaponId) =>
        set((state) => {
          const existing = state.owned[game]?.[characterId]
          const finalSequences =
            typeof sequences === 'number'
              ? Math.max(0, Math.min(6, Math.floor(sequences)))
              : (existing?.sequences ?? 0)
          const finalWeaponId =
            weaponId !== undefined ? (weaponId || undefined) : existing?.weaponId

          return {
            owned: {
              ...state.owned,
              [game]: {
                ...state.owned[game],
                [characterId]: {
                  characterId,
                  sequences: finalSequences,
                  planningOnly: false,
                  weaponId: finalWeaponId,
                },
              },
            },
          }
        }),

      setUnowned: (game, characterId) =>
        set((state) => {
          const next = { ...state.owned[game] }
          delete next[characterId]
          return { owned: { ...state.owned, [game]: next } }
        }),

      toggleOwned: (game, characterId) => {
        const { isOwned, setOwned, setUnowned } = get()
        if (isOwned(game, characterId)) setUnowned(game, characterId)
        else setOwned(game, characterId)
      },

      setSequences: (game, characterId, sequences) =>
        set((state) => {
          const entry = state.owned[game]?.[characterId]
          if (!entry) return state
          const clamped = Math.max(0, Math.min(6, Math.floor(sequences)))
          return {
            owned: {
              ...state.owned,
              [game]: {
                ...state.owned[game],
                [characterId]: {
                  ...entry,
                  sequences: clamped,
                },
              },
            },
          }
        }),

      setEquippedWeapon: (game, characterId, weaponId) =>
        set((state) => {
          const entry = state.owned[game]?.[characterId]
          if (!entry) return state
          return {
            owned: {
              ...state.owned,
              [game]: {
                ...state.owned[game],
                [characterId]: {
                  ...entry,
                  weaponId: weaponId || undefined,
                },
              },
            },
          }
        }),

      getEquippedWeapon: (game, characterId) => get().owned[game]?.[characterId]?.weaponId,

      isOwned: (game, characterId) => !!get().owned[game]?.[characterId],

      getOwnedIds: (game) => new Set(Object.keys(get().owned[game] ?? {})),

      clearRoster: (game) =>
        set((state) => ({
          owned: { ...state.owned, [game]: {} },
        })),

      exportSnapshot: () => {
        const state = get()
        return {
          version: 1,
          activeGame: state.activeGame,
          owned: state.owned,
        }
      },

      importSnapshot: (snapshot) => {
        if (!isRosterSnapshot(snapshot)) {
          throw new Error('Invalid roster file: expected a version 1 Resonance roster snapshot.')
        }

        const owned = emptyGameRoster()
        for (const game of gameIds) {
          owned[game] = Object.fromEntries(
            Object.entries(snapshot.owned[game]).map(([characterId, entry]) => [
              characterId,
              { ...entry },
            ])
          )
        }

        set({ owned, activeGame: snapshot.activeGame })
      },
    }),
    {
      name: 'resonance-roster',
      version: 1,
      storage: createJSONStorage(() => rosterStorageAdapter),
      // Only persist owned data and activeGame
      partialize: (state) => ({ owned: state.owned, activeGame: state.activeGame }),
      migrate: (persistedState: unknown, version: number) => {
        if (version === 0 || !version) {
          const state = (persistedState as Partial<RosterState>) || {}
          const migratedOwned = emptyGameRoster()
          const rawOwned = state.owned as Record<string, Record<string, Record<string, unknown>>> | undefined

          if (rawOwned && typeof rawOwned === 'object' && !Array.isArray(rawOwned)) {
            for (const gameKey of ['wuwa', 'zzz', 'endfield', 'nte'] as const) {
              const gameData = rawOwned[gameKey]
              if (gameData && typeof gameData === 'object' && !Array.isArray(gameData)) {
                for (const [charId, rawEntry] of Object.entries(gameData)) {
                  if (rawEntry && typeof rawEntry === 'object' && !Array.isArray(rawEntry)) {
                    const entry = rawEntry as Record<string, unknown>
                    migratedOwned[gameKey][charId] = {
                      characterId: typeof entry.characterId === 'string' ? entry.characterId : charId,
                      sequences:
                        typeof entry.sequences === 'number'
                          ? Math.max(0, Math.min(6, Math.floor(entry.sequences)))
                          : 0,
                      planningOnly: Boolean(entry.planningOnly),
                      weaponId: typeof entry.weaponId === 'string' ? entry.weaponId : undefined,
                    }
                  }
                }
              }
            }
          }

          return {
            ...state,
            owned: migratedOwned,
            activeGame:
              state.activeGame && ['wuwa', 'zzz', 'endfield', 'nte'].includes(state.activeGame)
                ? state.activeGame
                : 'wuwa',
          }
        }
        return persistedState as RosterState
      },
      merge: (persistedState: unknown, currentState: RosterState) => {
        const persisted = (persistedState as Partial<RosterState>) || {}
        const mergedOwned = emptyGameRoster()

        const rawOwned = persisted.owned as Record<string, Record<string, Record<string, unknown>>> | undefined
        if (rawOwned && typeof rawOwned === 'object' && !Array.isArray(rawOwned)) {
          for (const gameKey of ['wuwa', 'zzz', 'endfield', 'nte'] as const) {
            const gameData = rawOwned[gameKey]
            if (gameData && typeof gameData === 'object' && !Array.isArray(gameData)) {
              for (const [charId, rawEntry] of Object.entries(gameData)) {
                if (rawEntry && typeof rawEntry === 'object' && !Array.isArray(rawEntry)) {
                  const entry = rawEntry as Record<string, unknown>
                  mergedOwned[gameKey][charId] = {
                    characterId: typeof entry.characterId === 'string' ? entry.characterId : charId,
                    sequences:
                      typeof entry.sequences === 'number'
                        ? Math.max(0, Math.min(6, Math.floor(entry.sequences)))
                        : 0,
                    planningOnly: Boolean(entry.planningOnly),
                    weaponId: typeof entry.weaponId === 'string' ? entry.weaponId : undefined,
                  }
                }
              }
            }
          }
        }

        const validActiveGame =
          persisted.activeGame && ['wuwa', 'zzz', 'endfield', 'nte'].includes(persisted.activeGame)
            ? persisted.activeGame
            : currentState.activeGame

        return {
          ...currentState,
          owned: mergedOwned,
          activeGame: validActiveGame,
        }
      },
    }
  )
)
