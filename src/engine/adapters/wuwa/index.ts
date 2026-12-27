import type { GameAdapter } from '../../GameAdapter'
import type {
  Character,
  GameMeta,
  GenerateOptions,
  OptimizeContext,
  OptimizerResult,
  TeamResult,
  TeamScore,
} from '../../types'
import { filterByOwnership, hashTeamIds } from '../../optimizer'
import { wuwaCharacters } from './characters'
import { wuwaWeapons } from './weapons'
import { wuwaEchoSets } from './echoes'
import { wuwaBosses, wuwaEndgameModes } from './bosses'
import { wuwaBuilds } from './builds'
import { computeWuwaScore, prepareWuwaTeamScorer } from './synergy'
import type { WuwaOptimizeContext } from './synergy'

const TEAM_SIZE = 3

function enrichBossContext(
  bosses: GameAdapter['bosses'],
  context: OptimizeContext
): WuwaOptimizeContext {
  const enrichedContext: WuwaOptimizeContext = { ...context }
  if (context.bossId) {
    const boss = bosses.find((b) => b.id === context.bossId)
    if (boss) {
      enrichedContext._bossName = boss.name
      enrichedContext._bossElement = boss.element
      enrichedContext._bossWeaknesses = Array.isArray(boss.weaknesses) ? boss.weaknesses : []
      enrichedContext._bossResistances = Array.isArray(boss.resistances) ? boss.resistances : []
    }
  }
  return enrichedContext
}

const meta: GameMeta = {
  id: 'wuwa',
  name: 'Wuthering Waves',
  shortName: 'WuWa',
  status: 'ACTIVE',
  accentColor: '#4ECDC4',
  dataVersion: '1.0.0',
  dataUpdated: '2026-10',
}

function makeLabel(score: TeamScore | null): string {
  if (!score) return 'Unscored'
  if (!score.isReliable) return 'Suggested (limited data)'
  if (score.total >= 75) return 'Strong'
  if (score.total >= 50) return 'Viable'
  return 'Suggested'
}

export const wuwaAdapter: GameAdapter = {
  meta,
  characters: wuwaCharacters,
  weapons: wuwaWeapons,
  equipment: wuwaEchoSets,
  endgameModes: wuwaEndgameModes,
  bosses: wuwaBosses,
  builds: wuwaBuilds,

  scoreTeam(team: Character[], context: OptimizeContext): TeamScore | null {
    if (team.length !== TEAM_SIZE) return null

    const enrichedContext = enrichBossContext(this.bosses, context)
    return computeWuwaScore(team, enrichedContext, this.builds)
  },

  generateTeams(opts: GenerateOptions): OptimizerResult {
    const warnings: string[] = []
    const excludedModules: string[] = []
    const unverifiedCharacters = this.characters.filter((character) => !character.dataComplete)

    if (opts.planningMode && unverifiedCharacters.length > 0) {
      warnings.push(
        `Planning Mode includes ${unverifiedCharacters.length} unverified characters. Treat teams using them as exploratory only.`
      )
    } else if (!opts.planningMode) {
      const unverifiedOwned = this.characters.filter(
        (character) => !character.dataComplete && opts.ownedCharacterIds.has(character.id)
      )
      if (unverifiedOwned.length > 0) {
        warnings.push(
          `Roster includes ${unverifiedOwned.length} unverified characters. Treat teams using them as exploratory only.`
        )
      }
    }

    // 1. Filter roster by ownership
    const candidates = filterByOwnership(
      this.characters,
      opts.ownedCharacterIds,
      opts.planningMode
    )

    if (candidates.length < TEAM_SIZE) {
      return {
        teams: [],
        warnings: [
          `Not enough owned characters to form a team (need ${TEAM_SIZE}, have ${candidates.length}). Add more characters to your roster or enable Planning Mode.`,
        ],
        excludedModules,
      }
    }

    // 2. Precompute effective roles, synergy tags, boss weakness/RES counts, and pairwise buff counts
    const enrichedContext = enrichBossContext(this.bosses, opts)
    const scorer = prepareWuwaTeamScorer(candidates, enrichedContext, this.builds)
    const buckets = scorer.partitionBuckets

    // 3. Enumerate only valid triples via disjoint role buckets:
    //    0 = neither, 1 = main-dps only, 2 = sustain only, 3 = both main-dps & sustain
    interface ScoredTriple {
      a: number
      b: number
      c: number
      total: number
      fiveStars: number
      distinctRoles: number
      tagCount: number
      hash: number
    }

    const scored: ScoredTriple[] = []
    const pushTriple = (i: number, j: number, k: number) => {
      // Sort (i, j, k) ascending so symmetric table lookups always satisfy a < b < c
      let a = i
      let b = j
      let c = k
      if (a > b) { const t = a; a = b; b = t }
      if (b > c) { const t = b; b = c; c = t }
      if (a > b) { const t = a; a = b; b = t }

      const total = scorer.scoreTriple(a, b, c)
      const tie = scorer.getTieBreakerTuple(a, b, c)
      scored.push({
        a,
        b,
        c,
        total,
        fiveStars: tie.fiveStars,
        distinctRoles: tie.distinctRoles,
        tagCount: tie.tagCount,
        hash: -1, // computed lazily only when primary score & tie tuple match
      })
    }

    for (let bi = 0; bi < 4; bi++) {
      const listI = buckets[bi]
      if (listI.length === 0) continue
      for (let bj = bi; bj < 4; bj++) {
        const listJ = buckets[bj]
        if (listJ.length === 0) continue
        for (let bk = bj; bk < 4; bk++) {
          const listK = buckets[bk]
          if (listK.length === 0) continue
          const hasDps = bi === 1 || bi === 3 || bj === 1 || bj === 3 || bk === 1 || bk === 3
          const hasSustain = bi === 2 || bi === 3 || bj === 2 || bj === 3 || bk === 2 || bk === 3
          if (!hasDps || !hasSustain) continue

          for (let ii = 0; ii < listI.length; ii++) {
            const jStart = bi === bj ? ii + 1 : 0
            for (let jj = jStart; jj < listJ.length; jj++) {
              const kStart = bj === bk ? jj + 1 : 0
              for (let kk = kStart; kk < listK.length; kk++) {
                pushTriple(listI[ii], listJ[jj], listK[kk])
              }
            }
          }
        }
      }
    }

    if (scored.length === 0) {
      warnings.push(
        'No valid teams found - your roster may be missing a sustain or main DPS character.'
      )
      return { teams: [], warnings, excludedModules }
    }

    const ensureHash = (entry: ScoredTriple): number => {
      if (entry.hash === -1) {
        entry.hash = hashTeamIds([
          candidates[entry.a],
          candidates[entry.b],
          candidates[entry.c],
        ])
      }
      return entry.hash
    }

    // 4. Sort scored triples without alphabetical bias (lazy ID hash)
    scored.sort((x, y) => {
      if (y.total !== x.total) return y.total - x.total
      if (y.fiveStars !== x.fiveStars) return y.fiveStars - x.fiveStars
      if (y.distinctRoles !== x.distinctRoles) return y.distinctRoles - x.distinctRoles
      if (y.tagCount !== x.tagCount) return y.tagCount - x.tagCount
      return ensureHash(y) - ensureHash(x)
    })

    // 5. Select final teams and compute detailed explanations only for selected teams
    const teams: TeamResult[] = []
    const usedIds = new Set<string>()

    for (const entry of scored) {
      if (teams.length >= opts.teamCount) break

      const team = [candidates[entry.a], candidates[entry.b], candidates[entry.c]]
      if (!opts.allowOverlap) {
        if (team.some((c) => usedIds.has(c.id))) continue
      }

      const score = this.scoreTeam(team, opts)
      if (teams.length === 0 && score) {
        const placeholders = score.modules
          .filter((m) => m.confidence === 'placeholder')
          .map((m) => m.moduleId)
        excludedModules.push(...placeholders)
      }

      const label = makeLabel(score)
      const explanations = score ? this.explainScore(score) : ['Score unavailable']

      teams.push({
        teamIndex: teams.length,
        characters: team,
        score,
        label,
        explanations,
      })

      if (!opts.allowOverlap) {
        team.forEach((c) => usedIds.add(c.id))
      }
    }

    if (teams.length < opts.teamCount) {
      warnings.push(
        `Only ${teams.length} of ${opts.teamCount} requested teams could be formed. ` +
          (opts.allowOverlap
            ? 'Add more owned characters to your roster.'
            : 'Enable "Allow Overlap" or add more characters to your roster.')
      )
    }

    return { teams, warnings, excludedModules }
  },

  explainScore(score: TeamScore): string[] {
    const lines: string[] = []

    for (const m of score.modules) {
      if (m.confidence === 'placeholder') {
        lines.push(`[-] ${m.moduleId}: not scored (data pending)`)
      } else {
        const badge =
          m.confidence === 'game-mechanic'
            ? ''
            : m.confidence === 'community-consensus'
              ? ' [community]'
              : ' [estimate]'
        lines.push(`${m.explanation}${badge}`)
      }
    }

    if (!score.isReliable) {
      lines.push(
        '(!) Score based on estimates - treat as a starting point, not a definitive recommendation.'
      )
    }

    return lines
  },
}

export { hasBuild, CHARACTERS_WITHOUT_BUILD } from './builds'




