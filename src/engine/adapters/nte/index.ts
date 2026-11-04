import type { GameAdapter } from '../../GameAdapter'
import type { GenerateOptions, OptimizeContext, TeamScore } from '../../types'

export const nteAdapter: GameAdapter = {
  meta: {
    id: 'nte',
    name: 'Neverness to Everness',
    shortName: 'NTE',
    status: 'COMING_SOON',
    accentColor: '#8B5CF6',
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
    return { teams: [], warnings: ['NTE data not yet available.'], excludedModules: [] }
  },
  explainScore() { return [] },
}
