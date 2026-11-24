import type { Character, ModuleScore, OptimizeContext, RotationType, TeamScore } from '../../types'
import { getEffectiveRoles } from '../../optimizer'
import { wuwaWeights } from './weights'

/**
 * Wuthering Waves synergy scoring engine.
 *
 * Each scoring function is a pure function: same inputs → same output.
 * All weights come from weights.ts (not hardcoded here).
 * No damage numbers or stat values are computed — only structural synergy.
 */

// ─── Tag Pair Rules ───────────────────────────────────────────────────────────

/**
 * Pairs of synergy tags that complement each other.
 * Source: community consensus (Prydwen meta-team recommendations).
 * These are NOT official game mechanics — they are qualitative labels.
 */
const SYNERGY_PAIRS: [string, string][] = [
  ['aero-dmg', 'aero-buff'],
  ['fusion-dmg', 'fusion-buff'],
  ['electro-dmg', 'electro-buff'],
  ['glacio-dmg', 'glacio-buff'],
  ['spectro-dmg', 'spectro-buff'],
  ['havoc-dmg', 'havoc-buff'],
  ['spectro-dmg', 'universal-buffer'],
  ['havoc-dmg', 'universal-buffer'],
  ['aero-dmg', 'universal-buffer'],
  ['fusion-dmg', 'universal-buffer'],
  ['electro-dmg', 'universal-buffer'],
  ['glacio-dmg', 'universal-buffer'],
  ['coordinated-attack', 'quickswap'],
  ['forte-gauge-gen', 'quickswap'],
  ['basic-atk-chain', 'coordinated-attack'],
  ['crit-buff', 'aero-dmg'],
  ['crit-buff', 'fusion-dmg'],
  ['crit-buff', 'electro-dmg'],
  ['crit-buff', 'glacio-dmg'],
  ['crit-buff', 'spectro-dmg'],
  ['crit-buff', 'havoc-dmg'],
  ['atk-buff', 'aero-dmg'],
  ['atk-buff', 'fusion-dmg'],
  ['atk-buff', 'electro-dmg'],
  ['atk-buff', 'glacio-dmg'],
  ['atk-buff', 'spectro-dmg'],
  ['atk-buff', 'havoc-dmg'],
]

/**
 * Resolves the effective synergy tags for a character.
 * Preserves all verified community tags, and falls back cleanly to core dataset attributes
 * (element, weaponType, rarity, inferred roles, and notes) when tags or builds are absent.
 */
export function getEffectiveSynergyTags(character: Character): string[] {
  const tags = new Set<string>(character.synergyTags ?? [])
  const roles = getEffectiveRoles(character)
  const el = character.element ? character.element.toLowerCase() : ''

  // 1. Damage tag: DPS and Sub-DPS deal their elemental damage
  if (el && (roles.includes('main-dps') || roles.includes('sub-dps') || !roles.includes('sustain'))) {
    tags.add(`${el}-dmg`)
  }

  // 2. Buff tags: Sub-DPS / Buffers provide Outro buffs for their element or team ATK
  if (el && (roles.includes('buffer') || roles.includes('sub-dps'))) {
    tags.add(`${el}-buff`)
    tags.add('atk-buff')
  }

  // 3. Support/Healer tags: Sustainers provide healing and teamwide amplification
  if (roles.includes('sustain')) {
    tags.add('healing')
    tags.add('universal-buffer')
    tags.add('atk-buff')
  }

  // 4. Weapon / mechanic hints from notes
  const notes = (character.notes ?? '').toLowerCase()
  if (notes.includes('coordinated')) tags.add('coordinated-attack')
  if (notes.includes('quickswap')) tags.add('quickswap')

  return Array.from(tags)
}

/**
 * Resolves the effective rotation archetype for a character.
 * Uses explicit rotationType if set, otherwise infers sustained vs quickswap from roles.
 */
export function getEffectiveRotationType(character: Character): RotationType {
  if (character.rotationType) return character.rotationType
  const roles = getEffectiveRoles(character)
  if (roles.includes('main-dps') && !roles.includes('sub-dps')) {
    return 'sustained'
  }
  return 'quickswap'
}

// ─── Scoring Modules ──────────────────────────────────────────────────────────

/**
 * Module 1: Role Coverage
 * Evidence: game-mechanic — team composition roles are observable in-game.
 */
export function scoreRoleCoverage(team: Character[]): ModuleScore {
  const hasDPS = team.some((c) => getEffectiveRoles(c).includes('main-dps'))
  const hasSustain = team.some((c) => getEffectiveRoles(c).includes('sustain'))
  const hasSupport = team.some((c) =>
    getEffectiveRoles(c).some((r) => r === 'buffer' || r === 'sub-dps' || r === 'debuffer')
  )

  let value = 0
  const notes: string[] = []

  if (hasDPS) { value += 40; notes.push('Main DPS present') }
  else notes.push('⚠ No main DPS')

  if (hasSustain) { value += 40; notes.push('Sustain present') }
  else notes.push('⚠ No sustain — team may not be viable')

  if (hasSupport) { value += 20; notes.push('Support / sub-DPS present') }

  return {
    moduleId: 'roleCoverage',
    value,
    confidence: wuwaWeights.roleCoverage.evidence,
    explanation: notes.join(' · '),
  }
}

/**
 * Module 2: Element Resonance
 * Evidence: game-mechanic — resonance bonuses are directly readable in-game.
 * Wuthering Waves: having 2 chars of the same element triggers a resonance bonus.
 */
export function scoreElementResonance(team: Character[]): ModuleScore {
  const elementCounts: Record<string, number> = {}
  for (const c of team) {
    elementCounts[c.element] = (elementCounts[c.element] ?? 0) + 1
  }

  const resonatingElements = Object.entries(elementCounts)
    .filter(([, count]) => count >= 2)
    .map(([el]) => el)

  const value = resonatingElements.length > 0 ? 80 + Math.min(resonatingElements.length - 1, 1) * 20 : 30

  const explanation =
    resonatingElements.length > 0
      ? `Element resonance active: ${resonatingElements.join(', ')}`
      : 'No element resonance (mixed elements — still viable but no bonus)'

  return {
    moduleId: 'elementResonance',
    value,
    confidence: wuwaWeights.elementResonance.evidence,
    explanation,
  }
}

/**
 * Module 3: Buff/Debuff Synergy
 * Evidence: community-consensus — tag pairs from community meta guides.
 */
export function scoreBuffSynergy(team: Character[]): ModuleScore {
  const allTags = team.flatMap((c) => getEffectiveSynergyTags(c))
  const tagSet = new Set(allTags)

  let matchCount = 0
  const matchedPairs: string[] = []

  for (const [a, b] of SYNERGY_PAIRS) {
    if (tagSet.has(a) && tagSet.has(b)) {
      matchCount++
      matchedPairs.push(`${a} + ${b}`)
    }
  }

  // Diminishing returns: each pair adds less
  const value = Math.min(100, matchCount === 0 ? 20 : 40 + matchCount * 20)

  const explanation =
    matchedPairs.length > 0
      ? `Synergy pairs found: ${matchedPairs.slice(0, 3).join('; ')}${matchedPairs.length > 3 ? ' …' : ''}`
      : 'No strong synergy tag pairs detected (community estimate)'

  return {
    moduleId: 'buffDebuffSynergy',
    value,
    confidence: wuwaWeights.buffDebuffSynergy.evidence,
    explanation,
  }
}

/**
 * Module 4: Rotation Compatibility
 * Evidence: estimate — rotation types are community-classified, not official.
 */
export function scoreRotationCompatibility(team: Character[]): ModuleScore {
  const types = team.map((c) => getEffectiveRotationType(c)).filter(Boolean)

  // If fewer than 2 chars have rotation data, skip
  if (types.length < 2) {
    return {
      moduleId: 'rotationCompatibility',
      value: 0,
      confidence: 'placeholder',
      explanation: 'Rotation compatibility not scored — insufficient data for this team',
    }
  }

  const allQuickswap = types.every((t) => t === 'quickswap')
  const allSustained = types.every((t) => t === 'sustained')
  const mixed = !allQuickswap && !allSustained

  const value = allQuickswap ? 85 : allSustained ? 75 : mixed ? 55 : 50

  return {
    moduleId: 'rotationCompatibility',
    value,
    confidence: wuwaWeights.rotationCompatibility.evidence,
    explanation: allQuickswap
      ? 'All quickswap — fluid rotations expected (estimate)'
      : allSustained
        ? 'All sustained — straightforward rotations (estimate)'
        : 'Mixed rotation types — may require more practice (estimate)',
  }
}

/**
 * Module 5: Boss Weakness Match
 * Evidence: community-consensus — weakness data from community observation.
 * Returns 0-contribution if no boss context is provided (not an error).
 */
export function scoreBossMatch(team: Character[], context: OptimizeContext): ModuleScore {
  if (!context.bossId) {
    return {
      moduleId: 'bossWeaknessMatch',
      value: 50, // neutral when no boss selected
      confidence: 'community-consensus',
      explanation: 'No specific boss selected — general team score applied',
    }
  }

  // Boss data lookup happens in the adapter's scoreTeam method
  // which passes pre-resolved weakness tags via context
  const weaknessTags: string[] = (context as OptimizeContext & { _bossWeaknesses?: string[] })
    ._bossWeaknesses ?? []

  const teamElements = team.flatMap((c) => c.elementTags)
  const matches = teamElements.filter((t) => weaknessTags.includes(t))
  const value = Math.min(100, 30 + matches.length * 35)

  return {
    moduleId: 'bossWeaknessMatch',
    value,
    confidence: wuwaWeights.bossWeaknessMatch.evidence,
    explanation:
      matches.length > 0
        ? `${matches.length} element(s) match boss weakness: ${matches.join(', ')}`
        : 'No team elements match boss weaknesses',
  }
}

// ─── Composite Score ──────────────────────────────────────────────────────────

/**
 * Compute the full TeamScore for a WuWa team.
 * Placeholder-confidence modules are excluded from the total.
 */
export function computeWuwaScore(team: Character[], context: OptimizeContext): TeamScore {
  const modules = [
    scoreRoleCoverage(team),
    scoreElementResonance(team),
    scoreBuffSynergy(team),
    scoreRotationCompatibility(team),
    scoreBossMatch(team, context),
  ]

  const weights: Record<string, number> = {
    roleCoverage: wuwaWeights.roleCoverage.weight,
    elementResonance: wuwaWeights.elementResonance.weight,
    buffDebuffSynergy: wuwaWeights.buffDebuffSynergy.weight,
    rotationCompatibility: wuwaWeights.rotationCompatibility.weight,
    bossWeaknessMatch: wuwaWeights.bossWeaknessMatch.weight,
  }

  // Exclude placeholder modules; redistribute their weight proportionally
  const activeModules = modules.filter((m) => m.confidence !== 'placeholder')
  const activeWeightSum = activeModules.reduce((sum, m) => sum + weights[m.moduleId], 0)

  let total = 0
  if (activeWeightSum > 0) {
    for (const m of activeModules) {
      total += (m.value * weights[m.moduleId]) / activeWeightSum
    }
  }

  // Overall confidence = worst tier of active modules
  const tierOrder: Record<string, number> = {
    'game-mechanic': 3,
    'community-consensus': 2,
    estimate: 1,
    placeholder: 0,
  }
  const lowestTier = activeModules.reduce(
    (worst, m) => (tierOrder[m.confidence] < tierOrder[worst] ? m.confidence : worst),
    'game-mechanic' as string
  )

  const isReliable = lowestTier === 'game-mechanic' || lowestTier === 'community-consensus'

  return {
    total: Math.round(total),
    confidence: lowestTier as TeamScore['confidence'],
    modules,
    isReliable,
  }
}
