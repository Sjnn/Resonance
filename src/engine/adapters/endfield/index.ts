import type { GameAdapter } from '../../GameAdapter'
import type { GenerateOptions, OptimizeContext, TeamScore } from '../../types'

export const endfieldAdapter: GameAdapter = {
  meta: {
    id: 'endfield',
    name: 'Arknights: Endfield',
    shortName: 'Endfield',
    status: 'COMING_SOON',
    accentColor: '#3A86FF',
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
    return { teams: [], warnings: ['Endfield data not yet available.'], excludedModules: [] }
  },
  explainScore() { return [] },
}
