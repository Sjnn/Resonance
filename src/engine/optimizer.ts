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

/**
 * Resolves the effective combat roles for a character.
 * If the character has explicit verified roles, those are used.
 * Otherwise, falls back cleanly to core dataset attributes (notes/tags, element, weaponType, rarity)
 * so uncurated or newly synced resonators can fulfill Main DPS, Sub-DPS/Hybrid, or Support/Healer roles.
 */
export function getEffectiveRoles(character: Character): Role[] {
  if (character.roles && character.roles.length > 0) {
    return character.roles
  }

  const inferred: Role[] = []
  const textHint = `${character.notes ?? ''} ${(character.synergyTags ?? []).join(' ')}`.toLowerCase()

  // 1. Check textual hints in notes and tags (e.g. Outro descriptions or tags)
  if (/heal|shield|sustain|restore hp|revive|def-scaling/.test(textHint)) {
    inferred.push('sustain')
  }
  if (/buff|outro|amplify|coordinated|deepen|energy/.test(textHint)) {
    inferred.push('sub-dps', 'buffer')
  }
  if (/main-dps|hypercarry|carry|dps/.test(textHint)) {
    inferred.push('main-dps')
  }

  // 2. If no explicit role was inferred from text hints, infer from core attributes
  if (inferred.length === 0) {
    switch (character.weaponType) {
      case 'Rectifier':
        // Rectifiers in WuWa are primarily Support/Healers (Spectro/Glacio) or Sub-DPS/Buffers
        if (character.element === 'Spectro' || character.element === 'Glacio') {
          inferred.push('sustain', 'buffer')
        } else {
          inferred.push('sub-dps', 'buffer')
          if (character.rarity === 'S') inferred.push('main-dps')
        }
        break
      case 'Broadblade':
        // Heavy frontline weapon
        inferred.push('main-dps')
        if (character.rarity === 'A') inferred.push('sub-dps')
        break
      case 'Pistols':
        if (character.rarity === 'S') {
          inferred.push('main-dps', 'sub-dps')
        } else {
          inferred.push('sub-dps', 'buffer')
        }
        break
      case 'Gauntlets':
        if (
          character.element === 'Aero' ||
          character.element === 'Spectro' ||
          character.element === 'Glacio'
        ) {
          inferred.push('sustain', 'buffer', 'sub-dps')
        } else {
          inferred.push('main-dps', 'sub-dps')
        }
        break
      case 'Sword':
      default:
        if (character.rarity === 'S') {
          inferred.push('main-dps', 'sub-dps')
        } else {
          inferred.push('sub-dps', 'buffer')
        }
        break
    }
  }

  return inferred.length > 0 ? Array.from(new Set(inferred)) : ['flex']
}

/** Returns true if the team has at least one character fulfilling each required role. */
export function meetsRoleMinimums(
  team: Character[],
  required: Role[] = ['main-dps', 'sustain'],
): boolean {
  for (const role of required) {
    if (!team.some((c) => getEffectiveRoles(c).includes(role))) return false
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

/**
 * Deterministic 32-bit FNV-1a hash of a team's sorted character IDs.
 * Used as a final tie-breaker so equal-scoring teams are never ordered
 * by alphabetical roster position (which would otherwise bias toward A/B names).
 */
export function hashTeamIds(team: Character[]): number {
  const key = team
    .map((c) => c.id)
    .sort()
    .join('|')
  let hash = 2166136261
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

/**
 * Computes a deterministic, non-alphabetical tie-breaker tuple for teams
 * that share the same integer score:
 * 1. Count of 5-star ('S') resonators (higher is better)
 * 2. Count of distinct effective roles covered (higher is better)
 * 3. Total synergy tag richness across members (higher is better)
 * 4. Deterministic non-alphabetical ID hash (breaks remaining exact ties)
 */
export function compareTeamTieBreakers(a: Character[], b: Character[]): number {
  const aFiveStars = a.filter((c) => c.rarity === 'S').length
  const bFiveStars = b.filter((c) => c.rarity === 'S').length
  if (bFiveStars !== aFiveStars) return bFiveStars - aFiveStars

  const aRoles = new Set(a.flatMap((c) => getEffectiveRoles(c))).size
  const bRoles = new Set(b.flatMap((c) => getEffectiveRoles(c))).size
  if (bRoles !== aRoles) return bRoles - aRoles

  const aTags = a.reduce((sum, c) => sum + (c.synergyTags?.length ?? 0), 0)
  const bTags = b.reduce((sum, c) => sum + (c.synergyTags?.length ?? 0), 0)
  if (bTags !== aTags) return bTags - aTags

  return hashTeamIds(b) - hashTeamIds(a)
}
