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
import { combinations, compareTeamTieBreakers, filterByOwnership, meetsRoleMinimums } from '../../optimizer'
import { wuwaCharacters } from './characters'
import { wuwaWeapons } from './weapons'
import { wuwaEchoSets } from './echoes'
import { wuwaBosses, wuwaEndgameModes } from './bosses'
import { wuwaBuilds } from './builds'
import { computeWuwaScore } from './synergy'

const TEAM_SIZE = 3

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

    // Inject boss weaknesses into context for the boss module
    const enrichedContext = { ...context } as OptimizeContext & { _bossWeaknesses?: string[] }
    if (context.bossId) {
      const boss = this.bosses.find((b) => b.id === context.bossId)
      if (boss) enrichedContext._bossWeaknesses = Array.isArray(boss.weaknesses) ? boss.weaknesses : []
    }

    return computeWuwaScore(team, enrichedContext)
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

    // 2. Generate all valid TEAM_SIZE combinations
    const allCombos = combinations(candidates, TEAM_SIZE)

    // 3. Filter by role minimums
    const validCombos = allCombos.filter((team) => meetsRoleMinimums(team))
    if (validCombos.length === 0) {
      warnings.push(
        'No valid teams found - your roster may be missing a sustain or main DPS character.'
      )
      return { teams: [], warnings, excludedModules }
    }

    // 4. Score all valid combinations and break ties without alphabetical bias
    const scored = validCombos
      .map((team) => {
        const score = this.scoreTeam(team, opts)
        return { team, score }
      })
      .sort((a, b) => {
        const aTotal = a.score?.total ?? -1
        const bTotal = b.score?.total ?? -1
        if (bTotal !== aTotal) return bTotal - aTotal
        return compareTeamTieBreakers(a.team, b.team)
      })

    // 5. Track excluded placeholder modules from the top result
    if (scored[0]?.score) {
      const placeholders = scored[0].score.modules
        .filter((m) => m.confidence === 'placeholder')
        .map((m) => m.moduleId)
      excludedModules.push(...placeholders)
    }

    // 6. Build team results (no-overlap or allow-overlap)
    const teams: TeamResult[] = []
    const usedIds = new Set<string>()

    for (const { team, score } of scored) {
      if (teams.length >= opts.teamCount) break

      if (!opts.allowOverlap) {
        if (team.some((c) => usedIds.has(c.id))) continue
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




