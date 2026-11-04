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
  elementResonance: WeightEntry
  buffDebuffSynergy: WeightEntry
  rotationCompatibility: WeightEntry
  bossWeaknessMatch: WeightEntry
}

export const wuwaWeights: WuwaWeightConfig = {
  roleCoverage: {
    weight: 0.30,
    evidence: 'game-mechanic',
    description: 'Team has required roles (main-dps + sustain minimum)',
  },
  elementResonance: {
    weight: 0.20,
    evidence: 'game-mechanic',
    description: 'Team element composition enables resonance set bonuses',
  },
  buffDebuffSynergy: {
    weight: 0.30,
    evidence: 'community-consensus',
    description: 'Characters have complementary synergy tags (buffers + DPS + debuffers)',
  },
  rotationCompatibility: {
    weight: 0.10,
    evidence: 'estimate',
    description: 'Characters share compatible rotation timing types',
  },
  bossWeaknessMatch: {
    weight: 0.10,
    evidence: 'community-consensus',
    description: "Team elements match the target boss's weakness tags",
  },
}
