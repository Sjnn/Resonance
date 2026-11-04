import type { GameAdapter } from './GameAdapter'
import { wuwaAdapter } from './adapters/wuwa/index'
import { zzzAdapter } from './adapters/zzz/index'
import { endfieldAdapter } from './adapters/endfield/index'
import { nteAdapter } from './adapters/nte/index'

/**
 * Central registry mapping game IDs to their adapters.
 *
 * To add a new game:
 *  1. Create src/engine/adapters/{gameId}/index.ts implementing GameAdapter
 *  2. Import and add it to this map — no other files need to change.
 */
export const gameRegistry: Record<string, GameAdapter> = {
  wuwa: wuwaAdapter,
  zzz: zzzAdapter,
  endfield: endfieldAdapter,
  nte: nteAdapter,
}

export function getAdapter(gameId: string): GameAdapter | null {
  return gameRegistry[gameId] ?? null
}

export function getAllGames(): GameAdapter[] {
  return Object.values(gameRegistry)
}
