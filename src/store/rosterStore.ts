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

      setOwned: (game, characterId, sequences = 0, weaponId) =>
        set((state) => ({
          owned: {
            ...state.owned,
            [game]: {
              ...state.owned[game],
              [characterId]: { characterId, sequences, planningOnly: false, weaponId },
            },
          },
        })),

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
        set((state) => ({
          owned: {
            ...state.owned,
            [game]: {
              ...state.owned[game],
              [characterId]: {
                ...state.owned[game][characterId],
                sequences,
              },
            },
          },
        })),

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
    }),
    {
      name: 'resonance-roster',
      storage: createJSONStorage(() => rosterStorageAdapter),
      // Only persist owned data and activeGame
      partialize: (state) => ({ owned: state.owned, activeGame: state.activeGame }),
    }
  )
)
