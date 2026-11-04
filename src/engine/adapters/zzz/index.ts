import type { GameAdapter } from '../../GameAdapter'
import type { GenerateOptions, OptimizeContext, TeamScore } from '../../types'

export const zzzAdapter: GameAdapter = {
  meta: {
    id: 'zzz',
    name: 'Zenless Zone Zero',
    shortName: 'ZZZ',
    status: 'COMING_SOON',
    accentColor: '#FFD700',
    dataVersion: '0.0.0',
    dataUpdated: 'TBD',
  },
  characters: [],
  weapons: [],
  equipment: [],
  endgameModes: [],
  bosses: [],
  scoreTeam(_team, _context: OptimizeContext): TeamScore | null { return null },
  generateTeams(_opts: GenerateOptions) {
    return { teams: [], warnings: ['ZZZ data not yet available.'], excludedModules: [] }
  },
  explainScore() { return [] },
}
