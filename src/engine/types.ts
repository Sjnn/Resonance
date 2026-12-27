// --- Game IDs ---------------------------------------------------------------

export type GameId = 'wuwa' | 'zzz' | 'endfield' | 'nte'

export type GameStatus = 'ACTIVE' | 'PARTIAL' | 'COMING_SOON'

export interface GameMeta {
  id: GameId
  name: string
  shortName: string
  status: GameStatus
  accentColor: string
  /** ISO date string of when game data was last updated */
  dataVersion: string
  dataUpdated: string
}

// --- Evidence / Data Quality ------------------------------------------------

/**
 * Describes how reliable a piece of data or scoring weight is.
 * - 'game-mechanic'       : Directly observable in-game (team size, resonance bonuses)
 * - 'community-consensus' : Widely agreed by community, not officially published
 * - 'estimate'            : Reasonable heuristic with limited community validation
 * - 'placeholder'         : Temporary; not used in scoring until replaced
 */
export type EvidenceTier =
  | 'game-mechanic'
  | 'community-consensus'
  | 'estimate'
  | 'placeholder'

// --- Characters -------------------------------------------------------------

export type Element =
  // Wuthering Waves
  | 'Glacio'
  | 'Fusion'
  | 'Electro'
  | 'Aero'
  | 'Spectro'
  | 'Havoc'
  // ZZZ (future)
  | 'Electric'
  | 'Fire'
  | 'Ice'
  | 'Physical'
  | 'Ether'
  // Endfield (future placeholder)
  | 'None'

export type WeaponType =
  // Wuthering Waves
  | 'Sword'
  | 'Broadblade'
  | 'Pistols'
  | 'Gauntlets'
  | 'Rectifier'
  // ZZZ (future)
  | 'Slash'
  | 'Strike'
  | 'Pierce'
  | 'Stun'
  | 'Support'

export type Role =
  | 'main-dps'
  | 'sub-dps'
  | 'buffer'
  | 'debuffer'
  | 'sustain'
  | 'flex'

export type Rarity = 'S' | 'A'

export type RotationType = 'quickswap' | 'sustained' | 'hybrid'

export type StatScaling = 'HP' | 'ATK' | 'DEF'

export type MetaTier = 'T0' | 'T0.5' | 'T1' | 'T1.5' | 'T2'

export interface Character {
  id: string
  name: string
  imageUrl?: string
  remoteImageUrl?: string
  build?: CharacterBuild
  game: GameId
  element: Element
  weaponType: WeaponType
  rarity?: Rarity
  roles: Role[]
  /**
   * Tags that describe this character's synergy contribution.
   * Used by the scoring engine to find complementary team members.
   * Source: community consensus.
   */
  synergyTags: string[]
  /**
   * Tags describing elemental type for resonance / boss weakness checks.
   */
  elementTags: string[]
  rotationType?: RotationType
  /** Primary damage/kit stat scaling from verified dataset. */
  scaling?: StatScaling
  /** Directed synergy tags this character provides to teammates. */
  providesTags?: string[]
  /** Directed synergy tags this character benefits from receiving. */
  needsTags?: string[]
  /** Optional community meta tier rating (omitted for unranked/newer resonators). */
  metaTier?: MetaTier
  /** Verified synergistic partner character IDs. */
  bestPartners?: string[]
  /** Optional base level-90 stats from verified dataset. */
  stats?: {
    hp: number
    atk: number
    def: number
  }
  /** True only if all required fields are verified from at least two sources. */
  dataComplete: boolean
  /** Where the data for this character came from. */
  dataSource: string
  /** Additional notes relevant to optimization (e.g., "S1 changes rotation significantly"). */
  notes?: string
}

// --- Weapons ----------------------------------------------------------------

export interface Weapon {
  id: string
  name: string
  imageUrl?: string
  remoteImageUrl?: string
  game: GameId
  type: WeaponType
  rarity?: Rarity
  /** Brief description of the weapon's passive effect. Source must be cited. */
  passiveDescription?: string
  dataSource: string
}

// --- Equipment (Echoes / Drive Discs / etc.) --------------------------------

export interface EquipmentSet {
  id: string
  name: string
  imageUrl?: string
  remoteImageUrl?: string
  game: GameId
  /** Bonus from equipping 2 pieces */
  twoPieceBonus: string
  /** Bonus from equipping 5 pieces (or equivalent full-set) */
  fullSetBonus: string
  dataSource: string
}

// --- Bosses & Endgame --------------------------------------------------------

export interface Boss {
  id: string
  name: string
  imageUrl?: string
  remoteImageUrl?: string
  game: GameId
  endgameModes: string[]
  /** Element tags this boss is weak to */
  weaknesses: string[]
  /** Element tags this boss is resistant to */
  resistances: string[]
  /** Key combat mechanics and tips for defeating this boss */
  description?: string
  tactics?: string[]
  element?: Element
  cost?: number
  echoSetId?: string
  location?: string
  dataSource: string
}

export interface EndgameMode {
  id: string
  name: string
  imageUrl?: string
  game: GameId
  description: string
  /** Max number of teams supported */
  maxTeams: number
  /** Whether teams must share characters or not */
  allowsOverlap: boolean
}

// --- Character Builds & Rotations -------------------------------------------

export interface WeaponRecommendation {
  name: string
  rarity: Rarity
  isSignature?: boolean
  notes?: string
}

export interface EchoSetRecommendation {
  setName: string
  description: string
  mainEchoSkill?: string
}

export interface StatPriorities {
  /** 4-Cost Echo main stats (e.g., Crit Rate / Crit DMG / Healing Bonus) */
  cost4: string[]
  /** 3-Cost Echo main stats (e.g., Element DMG% / Energy Regen) */
  cost3: string[]
  /** 1-Cost Echo main stats (e.g., ATK%) */
  cost1: string[]
  /** Substat priorities in descending order of importance */
  substats: string[]
}

export interface RotationGuide {
  overview: string
  steps: string[]
}

export interface AscensionMaterials {
  /** World boss ascencion item (e.g. Roaring Grief, Elegy Tacet Core) */
  bossMaterial: string
  /** Regional gathering specialty (e.g. Coriolus, Belle Poppy) */
  specialty: string
  /** Weapon / skill forgery domain material (e.g. Waveworn Residue, Helix) */
  forgeryMaterial: string
  /** Weekly challenge boss material (e.g. Monument Bell, Sentinel's Dagger) */
  weeklyBossMaterial: string
}

export interface CharacterBuild {
  characterId: string
  characterName: string
  roleSummary?: string
  bestWeapons: WeaponRecommendation[]
  bestEchoSets: EchoSetRecommendation[]
  statPriorities: StatPriorities
  skillPriority?: string[]
  rotationGuide?: RotationGuide
  ascensionMaterials?: AscensionMaterials
  evidenceTier?: EvidenceTier | 'owner'
  dataSource: string
  lastUpdated: string
}

// --- Optimizer Inputs / Outputs ---------------------------------------------

export interface OptimizeContext {
  game: GameId
  endgameModeId?: string
  bossId?: string
  teamCount: 1 | 2 | 3
  allowOverlap: boolean
  planningMode: boolean
}

export interface GenerateOptions extends OptimizeContext {
  ownedCharacterIds: Set<string>
}

export interface ModuleScore {
  moduleId: string
  value: number
  confidence: EvidenceTier
  /** Shown verbatim in the UI explanation accordion. */
  explanation: string
}

/**
 * A score is 'verified' if all contributing modules are 'game-mechanic'.
 * A score is 'community' if best module is 'community-consensus'.
 * A score is 'estimated' if any contributing module is 'estimate'.
 * A score is null when there is insufficient data to score at all.
 */
export interface TeamScore {
  /** Weighted composite 0-100. Only includes non-placeholder modules. */
  total: number
  /** Overall confidence ceiling (worst of all included modules). */
  confidence: EvidenceTier
  /** Per-module breakdown */
  modules: ModuleScore[]
  /** True when confidence is 'game-mechanic' or 'community-consensus' across all modules */
  isReliable: boolean
}

export interface TeamResult {
  teamIndex: number
  characters: Character[]
  score: TeamScore | null
  /** Human-readable label: 'Strong', 'Viable', 'Suggested', 'Suggested (limited data)' */
  label: string
  explanations: string[]
}

export interface OptimizerResult {
  teams: TeamResult[]
  warnings: string[]
  /** Any modules that were excluded due to insufficient data */
  excludedModules: string[]
}
