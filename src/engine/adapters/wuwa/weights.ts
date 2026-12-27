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
  metaAlignment: WeightEntry
  rotationCompatibility: WeightEntry
  sonataSynergy: WeightEntry
  bossWeaknessMatch: WeightEntry
}

export const wuwaWeights: WuwaWeightConfig = {
  roleCoverage: {
    weight: 0.25,
    evidence: 'game-mechanic',
    description: 'Team has required roles (main-dps + sustain minimum)',
  },
  buffDebuffSynergy: {
    weight: 0.35,
    evidence: 'community-consensus',
    description:
      'Carry-directed buff fit: providesTags → needsTags, Outro/damage-type amps, Negative Status, Tune mechanics, and scaling compatibility',
  },
  metaAlignment: {
    weight: 0.15,
    evidence: 'community-consensus',
    description:
      'Verified bestPartners pairings and community metaTier strength (unranked characters scored neutrally)',
  },
  rotationCompatibility: {
    weight: 0.10,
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
