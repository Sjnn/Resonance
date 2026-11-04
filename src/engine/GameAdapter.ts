import type {
  Character,
  Weapon,
  EquipmentSet,
  Boss,
  EndgameMode,
  CharacterBuild,
  GameMeta,
  GenerateOptions,
  OptimizeContext,
  OptimizerResult,
  TeamScore,
} from './types'

/**
 * The contract every game adapter must implement.
 *
 * Adding a new game = creating one new file that implements this interface.
 * No other files need to change.
 */
export interface GameAdapter {
  readonly meta: GameMeta

  // --- Data -----------------------------------------------------------------
  readonly characters: Character[]
  readonly weapons: Weapon[]
  readonly equipment: EquipmentSet[]
  readonly endgameModes: EndgameMode[]
  readonly bosses: Boss[]
  readonly builds?: Record<string, CharacterBuild>

  // --- Scoring --------------------------------------------------------------

  /**
   * Score a single team in a given context.
   *
   * Returns null if the adapter's data is too incomplete to produce an
   * honest score. Callers must handle null gracefully.
   */
  scoreTeam(team: Character[], context: OptimizeContext): TeamScore | null

  /**
   * Generate ranked team compositions from the user's owned roster.
   *
   * Hard constraints that must always be enforced:
   *  - Team size = adapter's canonical team size
   *  - teamCount = opts.teamCount (exactly this many teams in output)
   *  - Overlap: if opts.allowOverlap is false, no character appears in > 1 team
   *  - Ownership: only characters in opts.ownedCharacterIds are candidates
   *    (unless opts.planningMode is true)
   *  - Role minimums: each team must have >= 1 sustain and >= 1 main-dps
   */
  generateTeams(opts: GenerateOptions): OptimizerResult

  /**
   * Convert a TeamScore into an array of human-readable explanation strings
   * suitable for displaying in the UI accordion.
   */
  explainScore(score: TeamScore): string[]
}
