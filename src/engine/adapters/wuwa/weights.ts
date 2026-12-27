import type { EvidenceTier } from '../../types'

/**
 * Scoring weight configuration for Wuthering Waves.
 *
 * These weights are community-derived estimates, NOT official game statistics.
 * They are kept in a separate config file so they can be adjusted without
 * touching any verified game data.
 *
 * Evidence tiers:
 *   'game-mechanic'       — directly observable in-game
 *   'community-consensus' — widely agreed by community, no official source
 *   'estimate'            — reasonable heuristic, limited validation
 *   'placeholder'         — disabled; not used in scoring until replaced
 */

export interface WeightEntry {
  weight: number
  evidence: EvidenceTier
  description: string
}

export interface WuwaWeightConfig {
  roleCoverage: WeightEntry
  buffDebuffSynergy: WeightEntry
  rotationCompatibility: WeightEntry
  sonataSynergy: WeightEntry
  bossWeaknessMatch: WeightEntry
}

export const wuwaWeights: WuwaWeightConfig = {
  roleCoverage: {
    weight: 0.30,
    evidence: 'game-mechanic',
    description: 'Team has required roles (main-dps + sustain minimum)',
  },
  buffDebuffSynergy: {
    weight: 0.40,
    evidence: 'community-consensus',
    description:
      'Buff-to-carry fit: Outro amplifiers, damage-type/element buffs, Negative Status, and Tune mechanics',
  },
  rotationCompatibility: {
    weight: 0.15,
    evidence: 'estimate',
    description:
      'Field-time and rotation harmony (1 sustained carry + quickswap supports scores highest)',
  },
  sonataSynergy: {
    weight: 0.05,
    evidence: 'community-consensus',
    description:
      'Equipped Echo Sonata set synergy (e.g. Moonlit Clouds, Rejuvenating Glow, Empyrean Anthem, Midnight Veil)',
  },
  bossWeaknessMatch: {
    weight: 0.10,
    evidence: 'community-consensus',
    description: "Team elements match the target boss's weakness tags",
  },
}
