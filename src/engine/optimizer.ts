import type { Character, Role } from './types'

/**
 * Generic combination engine — game-agnostic.
 *
 * These utilities are consumed by every GameAdapter implementation.
 * They enforce structural constraints before scoring runs.
 */

// ─── Combination Generation ──────────────────────────────────────────────────

/**
 * Generate all k-combinations of an array (order-independent).
 * Uses an iterative approach to avoid stack overflow on large rosters.
 */
export function combinations<T>(arr: T[], k: number): T[][] {
  if (k > arr.length || k < 0) return []
  if (k === 0) return [[]]

  const result: T[][] = []
  const combo: number[] = Array.from({ length: k }, (_, i) => i)

  while (true) {
    result.push(combo.map((i) => arr[i]))

    let i = k - 1
    while (i >= 0 && combo[i] === arr.length - k + i) {
      i--
    }
    if (i < 0) break

    combo[i]++
    for (let j = i + 1; j < k; j++) {
      combo[j] = combo[j - 1] + 1
    }
  }

  return result
}

// ─── Constraint Checks ───────────────────────────────────────────────────────

/** Returns true if the team has at least one character fulfilling each required role. */
export function meetsRoleMinimums(
  team: Character[],
  required: Role[] = ['main-dps', 'sustain'],
): boolean {
  for (const role of required) {
    if (!team.some((c) => c.roles.includes(role))) return false
  }
  return true
}

/** Filter a character roster to only owned IDs (or all if planning mode). */
export function filterByOwnership(
  characters: Character[],
  ownedIds: Set<string>,
  planningMode: boolean,
): Character[] {
  if (planningMode) return characters
  return characters.filter((c) => ownedIds.has(c.id))
}

/**
 * Distribute characters across teams enforcing no-overlap if required.
 * Returns a list of team assignments, or null if the constraint cannot be met.
 */
export function assignNoOverlap(
  rankedTeams: Character[][],
  teamCount: number,
): Character[][] | null {
  const selected: Character[][] = []
  const usedIds = new Set<string>()

  for (const team of rankedTeams) {
    if (selected.length === teamCount) break
    const hasConflict = team.some((c) => usedIds.has(c.id))
    if (hasConflict) continue

    selected.push(team)
    team.forEach((c) => usedIds.add(c.id))
  }

  return selected.length === teamCount ? selected : null
}
