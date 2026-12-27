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

// ─── Tag Helpers & Synergy Rules ──────────────────────────────────────────────

const DMG_ELEMENT_TAGS = [
  'aero-dmg',
  'fusion-dmg',
  'electro-dmg',
  'glacio-dmg',
  'spectro-dmg',
  'havoc-dmg',
]

const DAMAGE_ARCHETYPE_TAGS = [
  'basic-attack',
  'basic-atk-chain',
  'heavy-attack',
  'skill-dmg',
  'resonance-skill',
  'resonance-skill-dmg',
  'liberation-dmg',
  'resonance-liberation-dmg',
  'death-messenger',
  'echo-skill',
]

const TUNE_TAGS = ['tune-break', 'tune-rupture', 'tune-strain']

const NEGATIVE_STATUS_TAGS = [
  'fusion-burst',
  'electro-flare',
  'havoc-bane',
  'glacio-chafe',
]

interface SynergyMatch {
  key: string
  description: string
}

function hasAnyTag(tagSet: Set<string>, candidates: string[]): boolean {
  return candidates.some((tag) => tagSet.has(tag))
}

function isDamageDealer(character: Character, tagSet: Set<string>): boolean {
  const roles = getEffectiveRoles(character)
  if (roles.includes('main-dps') || roles.includes('sub-dps')) return true
  return hasAnyTag(tagSet, DMG_ELEMENT_TAGS) || hasAnyTag(tagSet, DAMAGE_ARCHETYPE_TAGS)
}

function isAtkScalingCarry(character: Character, tagSet: Set<string>): boolean {
  if (tagSet.has('hp-scaling') || tagSet.has('def-scaling')) return false
  return isDamageDealer(character, tagSet)
}

/**
 * Resolves the effective synergy tags for a character.
 * Preserves all verified community tags, and falls back cleanly only to non-buff core
 * attributes when tags are missing — never blindly injecting `atk-buff` or `<element>-buff`.
 */
export function getEffectiveSynergyTags(character: Character): string[] {
  const explicitTags = character.synergyTags ?? []
  const tags = new Set<string>(explicitTags)
  const roles = getEffectiveRoles(character)
  const el = character.element ? character.element.toLowerCase() : ''

  // Damage identity: Main DPS and Sub-DPS deal their elemental damage (do NOT inject <element>-buff or atk-buff)
  if (el && (roles.includes('main-dps') || roles.includes('sub-dps'))) {
    if (!tags.has(`${el}-buff`)) {
      tags.add(`${el}-dmg`)
    }
  }

  // Fallback for uncurated characters with empty synergyTags
  if (explicitTags.length === 0) {
    if (el && !roles.includes('sustain')) {
      tags.add(`${el}-dmg`)
    }
    if (roles.includes('sustain')) {
      tags.add('healing')
    }
  }

  // Mechanic hints from notes when present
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
  const mainDpsChars = team.filter((c) => getEffectiveRoles(c).includes('main-dps'))
  const hasDPS = mainDpsChars.length > 0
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

  // Penalize teams with multiple non-quickswap main DPS competing for field time
  const sustainedCarryCount = mainDpsChars.filter(
    (c) => getEffectiveRotationType(c) !== 'quickswap'
  ).length
  if (sustainedCarryCount >= 2) {
    value = Math.max(0, value - 8)
    notes.push('Multiple sustained carries compete for field time')
  }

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

  const maxSameElement = Math.max(0, ...Object.values(elementCounts))
  const distinctElements = Object.keys(elementCounts).length
  const value =
    maxSameElement >= 3
      ? 95
      : resonatingElements.length > 0
        ? 80
        : distinctElements === 3
          ? 35
          : 30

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
 * Evidence: community-consensus — Outro amplifiers and combat mechanics across distinct teammates.
 */
export function scoreBuffSynergy(team: Character[]): ModuleScore {
  const charTags = team.map((character) => ({
    character,
    tags: new Set(getEffectiveSynergyTags(character)),
  }))

  const matches = new Map<string, string>()
  const addMatch = (m: SynergyMatch) => {
    if (!matches.has(m.key)) {
      matches.set(m.key, m.description)
    }
  }

  const directedRules: Array<{
    id: string
    providerTags: string[]
    receiverTags: string[]
    label: string
  }> = [
    // Elemental Outro Amps
    { id: 'aero-amp', providerTags: ['aero-buff'], receiverTags: ['aero-dmg'], label: 'Aero DMG Outro Amp' },
    { id: 'fusion-amp', providerTags: ['fusion-buff'], receiverTags: ['fusion-dmg'], label: 'Fusion DMG Outro Amp' },
    { id: 'electro-amp', providerTags: ['electro-buff'], receiverTags: ['electro-dmg'], label: 'Electro DMG Outro Amp' },
    { id: 'glacio-amp', providerTags: ['glacio-buff'], receiverTags: ['glacio-dmg'], label: 'Glacio DMG Outro Amp' },
    { id: 'spectro-amp', providerTags: ['spectro-buff'], receiverTags: ['spectro-dmg'], label: 'Spectro DMG Outro Amp' },
    { id: 'havoc-amp', providerTags: ['havoc-buff'], receiverTags: ['havoc-dmg'], label: 'Havoc DMG Outro Amp' },
    // Damage Archetype Outro Amps
    {
      id: 'basic-amp',
      providerTags: ['basic-attack-buff', 'basic-attack-amp'],
      receiverTags: ['basic-attack', 'basic-atk-chain'],
      label: 'Basic Attack Amp',
    },
    {
      id: 'heavy-amp',
      providerTags: ['heavy-attack-amp', 'heavy-attack-buff'],
      receiverTags: ['heavy-attack'],
      label: 'Heavy Attack Amp',
    },
    {
      id: 'skill-amp',
      providerTags: ['resonance-skill-amp', 'skill-buff', 'skill-dmg-buff'],
      receiverTags: ['skill-dmg', 'resonance-skill', 'resonance-skill-dmg'],
      label: 'Resonance Skill Amp',
    },
    {
      id: 'liberation-amp',
      providerTags: ['liberation-buff', 'liberation-amp'],
      receiverTags: ['liberation-dmg', 'resonance-liberation-dmg', 'death-messenger'],
      label: 'Resonance Liberation Amp',
    },
    {
      id: 'echo-amp',
      providerTags: ['echo-skill-amp'],
      receiverTags: ['echo-skill'],
      label: 'Echo Skill Amp',
    },
    {
      id: 'coord-amp',
      providerTags: ['coordinated-attack-buff'],
      receiverTags: ['coordinated-attack'],
      label: 'Coordinated Attack Buff',
    },
    {
      id: 'coord-skill',
      providerTags: ['coordinated-attack'],
      receiverTags: ['skill-dmg', 'resonance-skill', 'resonance-skill-dmg'],
      label: 'Coordinated Attacks + Skill DPS',
    },
    // Stat Scaling
    {
      id: 'def-amp',
      providerTags: ['def-buff'],
      receiverTags: ['def-scaling'],
      label: 'DEF Buff + DEF Scaling',
    },
    // Energy
    {
      id: 'energy-support',
      providerTags: ['energy-buff', 'energy-regen'],
      receiverTags: ['liberation-dmg', 'resonance-liberation-dmg', 'skill-dmg', 'resonance-skill'],
      label: 'Resonance Energy Support',
    },
  ]

  for (let i = 0; i < charTags.length; i++) {
    const { character: provider, tags: pTags } = charTags[i]

    for (let j = 0; j < charTags.length; j++) {
      if (i === j) continue
      const { character: receiver, tags: rTags } = charTags[j]

      for (const rule of directedRules) {
        if (hasAnyTag(pTags, rule.providerTags) && hasAnyTag(rTags, rule.receiverTags)) {
          addMatch({
            key: `${rule.id}:${provider.id}->${receiver.id}`,
            description: `${rule.label} (${provider.name} → ${receiver.name})`,
          })
        }
      }

      // ATK Buff applies ONLY to non-HP/non-DEF scaling carries
      if (pTags.has('atk-buff') && isAtkScalingCarry(receiver, rTags)) {
        addMatch({
          key: `atk-buff:${provider.id}->${receiver.id}`,
          description: `ATK Buff (${provider.name} → ${receiver.name})`,
        })
      }

      // Universal / All-DMG / Crit / DEF Shred amplifiers apply to any damage dealer
      if (isDamageDealer(receiver, rTags)) {
        if (pTags.has('all-dmg-amp')) {
          addMatch({
            key: `all-dmg-amp:${provider.id}->${receiver.id}`,
            description: `All-DMG Deepen (${provider.name} → ${receiver.name})`,
          })
        } else if (pTags.has('universal-buffer')) {
          addMatch({
            key: `universal-buffer:${provider.id}->${receiver.id}`,
            description: `Universal DMG Buff (${provider.name} → ${receiver.name})`,
          })
        }

        if (pTags.has('crit-buff') || pTags.has('crit-dmg-buff')) {
          addMatch({
            key: `crit-buff:${provider.id}->${receiver.id}`,
            description: `Team Crit Buff (${provider.name} → ${receiver.name})`,
          })
        }

        if (pTags.has('def-shred')) {
          addMatch({
            key: `def-shred:${provider.id}->${receiver.id}`,
            description: `DEF Shred (${provider.name} → ${receiver.name})`,
          })
        }
      }

      // HP Scaling carry pairs well with healing / HP sustain partners
      if (rTags.has('hp-scaling') && !pTags.has('atk-buff') && (pTags.has('healing') || pTags.has('hp-scaling'))) {
        addMatch({
          key: `hp-sustain:${[provider.id, receiver.id].sort().join('+')}`,
          description: `HP Scaling + Sustain (${provider.name} & ${receiver.name})`,
        })
      }

      // Newer Sub-DPS sharing the same element as a Main DPS provide elemental resonance & energy synergy
      const pRoles = getEffectiveRoles(provider)
      const rRoles = getEffectiveRoles(receiver)
      const elKey = provider.element ? provider.element.toLowerCase() : ''
      if (
        provider.element &&
        provider.element === receiver.element &&
        pRoles.includes('sub-dps') &&
        rRoles.includes('main-dps') &&
        !matches.has(`${elKey}-amp:${provider.id}->${receiver.id}`)
      ) {
        addMatch({
          key: `same-el-subdps:${provider.id}->${receiver.id}`,
          description: `${provider.element} Sub-DPS Pairing (${provider.name} → ${receiver.name})`,
        })
      }

      // Debuffers amplify damage dealers even outside Def-Shred-tagged kits
      if (pRoles.includes('debuffer') && isDamageDealer(receiver, rTags) && !pTags.has('def-shred')) {
        addMatch({
          key: `debuffer-amp:${provider.id}->${receiver.id}`,
          description: `Debuff Amplification (${provider.name} → ${receiver.name})`,
        })
      }

      // Shielders protect on-field Main DPS carries
      if (pTags.has('shield') && rRoles.includes('main-dps')) {
        addMatch({
          key: `shield-protect:${provider.id}->${receiver.id}`,
          description: `Shield Protection (${provider.name} → ${receiver.name})`,
        })
      }

      // Support/Buffer characters without universal/ATK tags still provide team utility to Main DPS
      if (
        pRoles.includes('buffer') &&
        rRoles.includes('main-dps') &&
        !pTags.has('universal-buffer') &&
        !pTags.has('all-dmg-amp') &&
        !pTags.has('atk-buff') &&
        !pTags.has('crit-buff') &&
        !pTags.has('crit-dmg-buff')
      ) {
        addMatch({
          key: `buffer-utility:${provider.id}->${receiver.id}`,
          description: `Support Buff Utility (${provider.name} → ${receiver.name})`,
        })
      }
    }
  }

  // Symmetric Cross-Character Mechanic Synergies (Negative Status, Tune Mechanics, Unison)
  for (let i = 0; i < charTags.length; i++) {
    for (let j = i + 1; j < charTags.length; j++) {
      const a = charTags[i]
      const b = charTags[j]
      const pairKey = `${a.character.id}+${b.character.id}`

      // Same specific Negative Status or one partner triggers Negative Status
      for (const negTag of NEGATIVE_STATUS_TAGS) {
        const aMatches = a.tags.has(negTag)
        const bMatches = b.tags.has(negTag)
        if (
          (aMatches && (bMatches || b.tags.has('negative-status'))) ||
          (bMatches && a.tags.has('negative-status'))
        ) {
          const label = negTag.replace(/-/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase())
          addMatch({
            key: `neg-status:${negTag}:${pairKey}`,
            description: `${label} synergy (${a.character.name} + ${b.character.name})`,
          })
        }
      }
      if (a.tags.has('negative-status') && b.tags.has('negative-status')) {
        addMatch({
          key: `neg-status:generic:${pairKey}`,
          description: `Negative Status synergy (${a.character.name} + ${b.character.name})`,
        })
      }

      // Tune Mechanics: tune-break, tune-rupture, tune-strain across distinct teammates
      if (hasAnyTag(a.tags, TUNE_TAGS) && hasAnyTag(b.tags, TUNE_TAGS)) {
        addMatch({
          key: `tune:${pairKey}`,
          description: `Tune Mechanic synergy (${a.character.name} + ${b.character.name})`,
        })
      }

      // Unison Mechanic
      if (a.tags.has('unison') && b.tags.has('unison')) {
        addMatch({
          key: `unison:${pairKey}`,
          description: `Unison synergy (${a.character.name} + ${b.character.name})`,
        })
      }
    }
  }

  const priority = (desc: string) => {
    if (desc.startsWith('ATK Buff (')) return 2
    if (desc.startsWith('All-DMG Deepen (') || desc.startsWith('Universal DMG Buff (')) return 1
    return 0
  }
  const matchedDescriptions = Array.from(matches.values()).sort((a, b) => priority(a) - priority(b))
  const matchCount = matchedDescriptions.length
  const highValueCount = Array.from(matches.keys()).filter(
    (k) =>
      k.includes('-amp:') ||
      k.startsWith('tune:') ||
      k.startsWith('neg-status:') ||
      k.startsWith('all-dmg-amp:') ||
      k.startsWith('universal-buffer:')
  ).length
  const value = Math.min(
    100,
    matchCount === 0 ? 20 : 40 + matchCount * 11 + Math.min(highValueCount, 3) * 4
  )

  const explanation =
    matchCount > 0
      ? `Outro & mechanic synergies: ${matchedDescriptions.slice(0, 3).join('; ')}${matchCount > 3 ? ` (+${matchCount - 3} more)` : ''}`
      : 'No strong Outro or mechanic synergy detected between teammates'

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

  const CORE_MODULE_IDS = new Set(['roleCoverage', 'elementResonance', 'buffDebuffSynergy'])
  const coreModulesReliable = activeModules
    .filter((m) => CORE_MODULE_IDS.has(m.moduleId))
    .every((m) => tierOrder[m.confidence] >= 2)
  const allMembersComplete = team.every((c) => c.dataComplete !== false)
  const isReliable = coreModulesReliable && allMembersComplete

  return {
    total: Math.round(total),
    confidence: lowestTier as TeamScore['confidence'],
    modules,
    isReliable,
  }
}
