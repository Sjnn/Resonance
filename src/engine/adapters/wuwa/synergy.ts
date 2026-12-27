import type { Character, CharacterBuild, ModuleScore, OptimizeContext, Role, RotationType, TeamScore } from '../../types'
import { getEffectiveRoles } from '../../optimizer'
import { wuwaBuilds } from './builds'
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

function hasAnyTag(tagSet: Set<string>, candidates: string[]): boolean {
  return candidates.some((tag) => tagSet.has(tag))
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
 * Sonata / Build Set Synergy rules derived from actual Echo Sonata descriptions in `wuwaEchoSets`.
 * Bits 0–1 are healer team-buff sets; bits 2–9 are buffer / Outro / elemental team-buff sets.
 */
interface SonataRule {
  bit: number
  setKey: string
  label: string
  category: 'healer' | 'buffer'
  requirement: 'atk-carry' | 'dmg-dealer' | 'echo-or-dmg' | 'havoc' | 'fusion' | 'aero'
}

const SONATA_RULES: SonataRule[] = [
  { bit: 1 << 0, setKey: 'rejuvenating glow', label: 'Rejuvenating Glow', category: 'healer', requirement: 'atk-carry' },
  { bit: 1 << 1, setKey: 'halo of starry radiance', label: 'Halo of Starry Radiance', category: 'healer', requirement: 'dmg-dealer' },
  { bit: 1 << 2, setKey: 'moonlit clouds', label: 'Moonlit Clouds', category: 'buffer', requirement: 'atk-carry' },
  { bit: 1 << 3, setKey: 'empyrean anthem', label: 'Empyrean Anthem', category: 'buffer', requirement: 'atk-carry' },
  { bit: 1 << 4, setKey: 'pact of neonlight leap', label: 'Pact of Neonlight Leap', category: 'buffer', requirement: 'dmg-dealer' },
  { bit: 1 << 5, setKey: 'law of harmony', label: 'Law of Harmony', category: 'buffer', requirement: 'echo-or-dmg' },
  { bit: 1 << 6, setKey: 'midnight veil', label: 'Midnight Veil', category: 'buffer', requirement: 'havoc' },
  { bit: 1 << 7, setKey: 'flaming clawprint', label: 'Flaming Clawprint', category: 'buffer', requirement: 'fusion' },
  { bit: 1 << 8, setKey: 'gusts of welkin', label: 'Gusts of Welkin', category: 'buffer', requirement: 'aero' },
  { bit: 1 << 9, setKey: 'chromatic foam', label: 'Chromatic Foam', category: 'buffer', requirement: 'fusion' },
]

const SONATA_HEALER_MASK = (1 << 0) | (1 << 1)
const SONATA_BUFFER_MASK = (1 << 2) | (1 << 3) | (1 << 4) | (1 << 5) | (1 << 6) | (1 << 7) | (1 << 8) | (1 << 9)

function computeMemberSonataInfo(characterId: string, builds: Record<string, CharacterBuild>) {
  const build = builds[characterId]
  if (!build || build.bestEchoSets.length === 0) {
    return { hasBuild: false, sonataMask: 0 }
  }
  let sonataMask = 0
  for (const echoSet of build.bestEchoSets) {
    const key = echoSet.setName.trim().toLowerCase()
    for (const rule of SONATA_RULES) {
      if (rule.setKey === key) {
        sonataMask |= rule.bit
      }
    }
  }
  return { hasBuild: true, sonataMask }
}

function getMemberActiveSonataMask(provider: PreparedMember, teammateA: PreparedMember, teammateB: PreparedMember): number {
  const pMask = provider.sonataMask
  if (pMask === 0) return 0
  const hasAtkCarry = teammateA.isAtkCarry || teammateB.isAtkCarry
  const hasDmgDealer = teammateA.isDmgDealer || teammateB.isDmgDealer
  const hasEchoOrDmg =
    hasDmgDealer || teammateA.tags.has('echo-skill') || teammateB.tags.has('echo-skill')
  const hasHavoc =
    (teammateA.elKey === 'havoc' && teammateA.isDmgDealer) ||
    (teammateB.elKey === 'havoc' && teammateB.isDmgDealer)
  const hasFusion =
    (teammateA.elKey === 'fusion' && teammateA.isDmgDealer) ||
    (teammateB.elKey === 'fusion' && teammateB.isDmgDealer)
  const hasAero =
    (teammateA.elKey === 'aero' && teammateA.isDmgDealer) ||
    (teammateB.elKey === 'aero' && teammateB.isDmgDealer)

  let active = 0
  if ((pMask & (1 << 0)) && hasAtkCarry) active |= 1 << 0
  if ((pMask & (1 << 1)) && hasDmgDealer) active |= 1 << 1
  if ((pMask & (1 << 2)) && hasAtkCarry) active |= 1 << 2
  if ((pMask & (1 << 3)) && hasAtkCarry) active |= 1 << 3
  if ((pMask & (1 << 4)) && hasDmgDealer) active |= 1 << 4
  if ((pMask & (1 << 5)) && hasEchoOrDmg) active |= 1 << 5
  if ((pMask & (1 << 6)) && hasHavoc) active |= 1 << 6
  if ((pMask & (1 << 7)) && hasFusion) active |= 1 << 7
  if ((pMask & (1 << 8)) && hasAero) active |= 1 << 8
  if ((pMask & (1 << 9)) && hasFusion) active |= 1 << 9
  return active
}

/**
 * Module 2: Sonata / Build Set Synergy
 * Evidence: community-consensus — leverages verified Echo Sonata sets from `builds`.
 * Rewards unique team-buffing sets (avoiding duplicate stacking) and healer+buffer set coverage.
 */
export function scoreSonataSynergy(
  team: Character[],
  builds: Record<string, CharacterBuild> = wuwaBuilds
): ModuleScore {
  const members = team.map((c) => prepareMember(c, null, builds))
  const hasAnyBuild = members.some((m) => m.hasBuild)

  if (!hasAnyBuild) {
    return {
      moduleId: 'sonataSynergy',
      value: 0,
      confidence: 'placeholder',
      explanation: 'Sonata set synergy not scored — build data not available yet',
    }
  }

  let activeMask = 0
  if (members.length === 3) {
    activeMask =
      getMemberActiveSonataMask(members[0], members[1], members[2]) |
      getMemberActiveSonataMask(members[1], members[0], members[2]) |
      getMemberActiveSonataMask(members[2], members[0], members[1])
  } else {
    for (let i = 0; i < members.length; i++) {
      for (let j = 0; j < members.length; j++) {
        if (i === j) continue
        activeMask |= getMemberActiveSonataMask(members[i], members[j], members[j])
      }
    }
  }

  const activeSetCount = popcountBits(activeMask)
  const hasDualSupportSets =
    (activeMask & SONATA_HEALER_MASK) !== 0 && (activeMask & SONATA_BUFFER_MASK) !== 0
  const value = Math.min(100, 40 + activeSetCount * 18 + (hasDualSupportSets ? 15 : 0))

  const activeNames = SONATA_RULES.filter((r) => (activeMask & r.bit) !== 0).map((r) => r.label)
  const explanation =
    activeNames.length > 0
      ? `Team-buffing Sonata sets active: ${activeNames.join(', ')}${hasDualSupportSets ? ' (healer + buffer set pairing)' : ''}`
      : 'No team-buffing Sonata sets detected (personal DPS sets only)'

  return {
    moduleId: 'sonataSynergy',
    value,
    confidence: wuwaWeights.sonataSynergy.evidence,
    explanation,
  }
}

interface DirectedRule {
  id: string
  providerTags: string[]
  receiverTags: string[]
  label: string
  isHighValue: boolean
}

const DIRECTED_BUFF_RULES: DirectedRule[] = [
  // Elemental Outro Amps
  { id: 'aero-amp', providerTags: ['aero-buff'], receiverTags: ['aero-dmg'], label: 'Aero DMG Outro Amp', isHighValue: true },
  { id: 'fusion-amp', providerTags: ['fusion-buff'], receiverTags: ['fusion-dmg'], label: 'Fusion DMG Outro Amp', isHighValue: true },
  { id: 'electro-amp', providerTags: ['electro-buff'], receiverTags: ['electro-dmg'], label: 'Electro DMG Outro Amp', isHighValue: true },
  { id: 'glacio-amp', providerTags: ['glacio-buff'], receiverTags: ['glacio-dmg'], label: 'Glacio DMG Outro Amp', isHighValue: true },
  { id: 'spectro-amp', providerTags: ['spectro-buff'], receiverTags: ['spectro-dmg'], label: 'Spectro DMG Outro Amp', isHighValue: true },
  { id: 'havoc-amp', providerTags: ['havoc-buff'], receiverTags: ['havoc-dmg'], label: 'Havoc DMG Outro Amp', isHighValue: true },
  // Damage Archetype Outro Amps
  {
    id: 'basic-amp',
    providerTags: ['basic-attack-buff', 'basic-attack-amp'],
    receiverTags: ['basic-attack', 'basic-atk-chain'],
    label: 'Basic Attack Amp',
    isHighValue: true,
  },
  {
    id: 'heavy-amp',
    providerTags: ['heavy-attack-amp', 'heavy-attack-buff'],
    receiverTags: ['heavy-attack'],
    label: 'Heavy Attack Amp',
    isHighValue: true,
  },
  {
    id: 'skill-amp',
    providerTags: ['resonance-skill-amp', 'skill-buff', 'skill-dmg-buff'],
    receiverTags: ['skill-dmg', 'resonance-skill', 'resonance-skill-dmg'],
    label: 'Resonance Skill Amp',
    isHighValue: true,
  },
  {
    id: 'liberation-amp',
    providerTags: ['liberation-buff', 'liberation-amp'],
    receiverTags: ['liberation-dmg', 'resonance-liberation-dmg', 'death-messenger'],
    label: 'Resonance Liberation Amp',
    isHighValue: true,
  },
  {
    id: 'echo-amp',
    providerTags: ['echo-skill-amp'],
    receiverTags: ['echo-skill'],
    label: 'Echo Skill Amp',
    isHighValue: true,
  },
  {
    id: 'coord-amp',
    providerTags: ['coordinated-attack-buff'],
    receiverTags: ['coordinated-attack'],
    label: 'Coordinated Attack Buff',
    isHighValue: true,
  },
  {
    id: 'coord-skill',
    providerTags: ['coordinated-attack'],
    receiverTags: ['skill-dmg', 'resonance-skill', 'resonance-skill-dmg'],
    label: 'Coordinated Attacks + Skill DPS',
    isHighValue: false,
  },
  // Stat Scaling
  {
    id: 'def-amp',
    providerTags: ['def-buff'],
    receiverTags: ['def-scaling'],
    label: 'DEF Buff + DEF Scaling',
    isHighValue: true,
  },
  // Energy
  {
    id: 'energy-support',
    providerTags: ['energy-buff', 'energy-regen'],
    receiverTags: ['liberation-dmg', 'resonance-liberation-dmg', 'skill-dmg', 'resonance-skill'],
    label: 'Resonance Energy Support',
    isHighValue: false,
  },
]

const ROLE_BIT: Record<Role, number> = {
  'main-dps': 1 << 0,
  'sub-dps': 1 << 1,
  buffer: 1 << 2,
  debuffer: 1 << 3,
  sustain: 1 << 4,
  flex: 1 << 5,
}
const SUPPORT_ROLE_MASK = ROLE_BIT.buffer | ROLE_BIT['sub-dps'] | ROLE_BIT.debuffer

interface PreparedMember {
  character: Character
  roles: Role[]
  roleMask: number
  tags: Set<string>
  rotationType: RotationType
  isFiveStar: boolean
  explicitTagCount: number
  isDmgDealer: boolean
  isAtkCarry: boolean
  elKey: string
  hasMainDps: boolean
  hasSubDps: boolean
  hasBuffer: boolean
  hasDebuffer: boolean
  hasSustain: boolean
  hasQuickswap: boolean
  hasBuild: boolean
  sonataMask: number
  bossWeaknessMatches: number
}

function popcountBits(mask: number): number {
  let m = mask
  let count = 0
  while (m !== 0) {
    count += m & 1
    m >>>= 1
  }
  return count
}

function computeMemberBuffRoleInfo(roles: Role[], tags: Set<string>) {
  const isDmgDealer =
    roles.includes('main-dps') ||
    roles.includes('sub-dps') ||
    hasAnyTag(tags, DMG_ELEMENT_TAGS) ||
    hasAnyTag(tags, DAMAGE_ARCHETYPE_TAGS)
  const isAtkCarry = isDmgDealer && !tags.has('hp-scaling') && !tags.has('def-scaling')
  return { isDmgDealer, isAtkCarry }
}

/**
 * Single source of truth for directed buff/debuff matches (provider -> receiver).
 * Used by both `scoreBuffSynergy` (with description emission) and
 * `prepareWuwaTeamScorer` (with fast integer counters).
 */
function forEachDirectedMatch(
  provider: PreparedMember,
  receiver: PreparedMember,
  onMatch: (key: string, description: string, isHighValue: boolean) => void
): void {
  const pTags = provider.tags
  const rTags = receiver.tags
  const elKey = provider.elKey
  let matchedSameElAmp = false

  for (const rule of DIRECTED_BUFF_RULES) {
    if (hasAnyTag(pTags, rule.providerTags) && hasAnyTag(rTags, rule.receiverTags)) {
      if (elKey && rule.id === `${elKey}-amp`) matchedSameElAmp = true
      onMatch(
        `${rule.id}:${provider.character.id}->${receiver.character.id}`,
        `${rule.label} (${provider.character.name} → ${receiver.character.name})`,
        rule.isHighValue
      )
    }
  }

  // ATK Buff applies ONLY to non-HP/non-DEF scaling carries
  if (pTags.has('atk-buff') && receiver.isAtkCarry) {
    onMatch(
      `atk-buff:${provider.character.id}->${receiver.character.id}`,
      `ATK Buff (${provider.character.name} → ${receiver.character.name})`,
      false
    )
  }

  // Universal / All-DMG / Crit / DEF Shred amplifiers apply to any damage dealer
  if (receiver.isDmgDealer) {
    if (pTags.has('all-dmg-amp')) {
      onMatch(
        `all-dmg-amp:${provider.character.id}->${receiver.character.id}`,
        `All-DMG Deepen (${provider.character.name} → ${receiver.character.name})`,
        true
      )
    } else if (pTags.has('universal-buffer')) {
      onMatch(
        `universal-buffer:${provider.character.id}->${receiver.character.id}`,
        `Universal DMG Buff (${provider.character.name} → ${receiver.character.name})`,
        true
      )
    }

    if (pTags.has('crit-buff') || pTags.has('crit-dmg-buff')) {
      onMatch(
        `crit-buff:${provider.character.id}->${receiver.character.id}`,
        `Team Crit Buff (${provider.character.name} → ${receiver.character.name})`,
        false
      )
    }

    if (pTags.has('def-shred')) {
      onMatch(
        `def-shred:${provider.character.id}->${receiver.character.id}`,
        `DEF Shred (${provider.character.name} → ${receiver.character.name})`,
        false
      )
    }
  }

  // Newer Sub-DPS sharing the same element as a Main DPS provide elemental resonance & energy synergy
  if (
    provider.character.element &&
    provider.character.element === receiver.character.element &&
    provider.hasSubDps &&
    receiver.hasMainDps &&
    !matchedSameElAmp
  ) {
    onMatch(
      `same-el-subdps:${provider.character.id}->${receiver.character.id}`,
      `${provider.character.element} Sub-DPS Pairing (${provider.character.name} → ${receiver.character.name})`,
      false
    )
  }

  // Debuffers amplify damage dealers even outside Def-Shred-tagged kits
  if (provider.hasDebuffer && receiver.isDmgDealer && !pTags.has('def-shred')) {
    onMatch(
      `debuffer-amp:${provider.character.id}->${receiver.character.id}`,
      `Debuff Amplification (${provider.character.name} → ${receiver.character.name})`,
      false
    )
  }

  // Shielders protect on-field Main DPS carries
  if (pTags.has('shield') && receiver.hasMainDps) {
    onMatch(
      `shield-protect:${provider.character.id}->${receiver.character.id}`,
      `Shield Protection (${provider.character.name} → ${receiver.character.name})`,
      false
    )
  }

  // Support/Buffer characters without universal/ATK tags still provide team utility to Main DPS
  if (
    provider.hasBuffer &&
    receiver.hasMainDps &&
    !pTags.has('universal-buffer') &&
    !pTags.has('all-dmg-amp') &&
    !pTags.has('atk-buff') &&
    !pTags.has('crit-buff') &&
    !pTags.has('crit-dmg-buff')
  ) {
    onMatch(
      `buffer-utility:${provider.character.id}->${receiver.character.id}`,
      `Support Buff Utility (${provider.character.name} → ${receiver.character.name})`,
      false
    )
  }
}

/**
 * Single source of truth for symmetric cross-character mechanic matches (unordered pair a < b).
 */
function forEachSymmetricMatch(
  a: PreparedMember,
  b: PreparedMember,
  onMatch: (key: string, description: string, isHighValue: boolean) => void
): void {
  const pairKey = `${a.character.id}+${b.character.id}`

  // HP Scaling carry pairs well with healing / HP sustain partners (deduped across directions)
  const aReceivesHpSustain =
    b.tags.has('hp-scaling') && !a.tags.has('atk-buff') && (a.tags.has('healing') || a.tags.has('hp-scaling'))
  const bReceivesHpSustain =
    a.tags.has('hp-scaling') && !b.tags.has('atk-buff') && (b.tags.has('healing') || b.tags.has('hp-scaling'))
  if (aReceivesHpSustain || bReceivesHpSustain) {
    const provider = aReceivesHpSustain ? a.character : b.character
    const receiver = aReceivesHpSustain ? b.character : a.character
    onMatch(
      `hp-sustain:${[provider.id, receiver.id].sort().join('+')}`,
      `HP Scaling + Sustain (${provider.name} & ${receiver.name})`,
      false
    )
  }

  // Same specific Negative Status or one partner triggers Negative Status
  for (const negTag of NEGATIVE_STATUS_TAGS) {
    const aMatches = a.tags.has(negTag)
    const bMatches = b.tags.has(negTag)
    if (
      (aMatches && (bMatches || b.tags.has('negative-status'))) ||
      (bMatches && a.tags.has('negative-status'))
    ) {
      const label = negTag.replace(/-/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase())
      onMatch(
        `neg-status:${negTag}:${pairKey}`,
        `${label} synergy (${a.character.name} + ${b.character.name})`,
        true
      )
    }
  }
  if (a.tags.has('negative-status') && b.tags.has('negative-status')) {
    onMatch(
      `neg-status:generic:${pairKey}`,
      `Negative Status synergy (${a.character.name} + ${b.character.name})`,
      true
    )
  }

  // Tune Mechanics: tune-break, tune-rupture, tune-strain across distinct teammates
  if (hasAnyTag(a.tags, TUNE_TAGS) && hasAnyTag(b.tags, TUNE_TAGS)) {
    onMatch(
      `tune:${pairKey}`,
      `Tune Mechanic synergy (${a.character.name} + ${b.character.name})`,
      true
    )
  }

  // Unison Mechanic
  if (a.tags.has('unison') && b.tags.has('unison')) {
    onMatch(
      `unison:${pairKey}`,
      `Unison synergy (${a.character.name} + ${b.character.name})`,
      false
    )
  }
}

function prepareMember(
  character: Character,
  bossWeaknessSet: Set<string> | null,
  builds: Record<string, CharacterBuild> = wuwaBuilds
): PreparedMember {
  const roles = getEffectiveRoles(character)
  let roleMask = 0
  for (const r of roles) roleMask |= ROLE_BIT[r] ?? 0
  const tags = new Set(getEffectiveSynergyTags(character))
  const { isDmgDealer, isAtkCarry } = computeMemberBuffRoleInfo(roles, tags)
  const { hasBuild, sonataMask } = computeMemberSonataInfo(character.id, builds)
  let bossWeaknessMatches = 0
  if (bossWeaknessSet) {
    for (const tag of character.elementTags) {
      if (bossWeaknessSet.has(tag)) bossWeaknessMatches += 1
    }
  }
  return {
    character,
    roles,
    roleMask,
    tags,
    rotationType: getEffectiveRotationType(character),
    isFiveStar: character.rarity === 'S',
    explicitTagCount: character.synergyTags?.length ?? 0,
    isDmgDealer,
    isAtkCarry,
    elKey: character.element ? character.element.toLowerCase() : '',
    hasMainDps: (roleMask & ROLE_BIT['main-dps']) !== 0,
    hasSubDps: (roleMask & ROLE_BIT['sub-dps']) !== 0,
    hasBuffer: (roleMask & ROLE_BIT.buffer) !== 0,
    hasDebuffer: (roleMask & ROLE_BIT.debuffer) !== 0,
    hasSustain: (roleMask & ROLE_BIT.sustain) !== 0,
    hasQuickswap: getEffectiveRotationType(character) === 'quickswap',
    hasBuild,
    sonataMask,
    bossWeaknessMatches,
  }
}

/**
 * Module 3: Buff/Debuff Synergy
 * Evidence: community-consensus — Outro amplifiers and combat mechanics across distinct teammates.
 */
export function scoreBuffSynergy(team: Character[]): ModuleScore {
  const members = team.map((character) => prepareMember(character, null))
  const matches = new Map<string, string>()
  let highValueCount = 0
  const emit = (key: string, description: string, isHighValue: boolean) => {
    if (!matches.has(key)) {
      matches.set(key, description)
      if (isHighValue) highValueCount += 1
    }
  }

  for (let i = 0; i < members.length; i++) {
    for (let j = 0; j < members.length; j++) {
      if (i === j) continue
      forEachDirectedMatch(members[i], members[j], emit)
    }
  }

  for (let i = 0; i < members.length; i++) {
    for (let j = i + 1; j < members.length; j++) {
      forEachSymmetricMatch(members[i], members[j], emit)
    }
  }

  const priority = (desc: string) => {
    if (desc.startsWith('ATK Buff (')) return 2
    if (desc.startsWith('All-DMG Deepen (') || desc.startsWith('Universal DMG Buff (')) return 1
    return 0
  }
  const matchedDescriptions = Array.from(matches.values()).sort((a, b) => priority(a) - priority(b))
  const matchCount = matchedDescriptions.length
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
 * Module 4: Field-Time / Rotation Harmony
 * Evidence: estimate — rotation types are community-classified, not official.
 * Wuthering Waves favors 1 sustained carry + quickswap supports or all-quickswap teams,
 * while multiple sustained carries compete for field time.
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

  const sustainedCount = types.filter((t) => t === 'sustained').length
  const quickswapCount = types.filter((t) => t === 'quickswap').length

  let value: number
  let explanation: string
  if (sustainedCount === 1 && quickswapCount === 2) {
    value = 95
    explanation = 'Ideal field-time balance: 1 sustained carry + 2 quickswap supports (estimate)'
  } else if (sustainedCount === 0) {
    value = 88
    explanation = 'All quickswap — fluid rotations expected (estimate)'
  } else if (sustainedCount === 1) {
    value = 90
    explanation = 'Balanced field time: 1 sustained carry + quickswap support (estimate)'
  } else if (sustainedCount === 2) {
    value = 55
    explanation = 'Multiple sustained carries compete for field time (estimate)'
  } else {
    value = 35
    explanation = 'All sustained — heavy field-time conflict (estimate)'
  }

  return {
    moduleId: 'rotationCompatibility',
    value,
    confidence: wuwaWeights.rotationCompatibility.evidence,
    explanation,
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
export function computeWuwaScore(
  team: Character[],
  context: OptimizeContext,
  builds: Record<string, CharacterBuild> = wuwaBuilds
): TeamScore {
  const modules = [
    scoreRoleCoverage(team),
    scoreBuffSynergy(team),
    scoreRotationCompatibility(team),
    scoreSonataSynergy(team, builds),
    scoreBossMatch(team, context),
  ]

  const weights: Record<string, number> = {
    roleCoverage: wuwaWeights.roleCoverage.weight,
    buffDebuffSynergy: wuwaWeights.buffDebuffSynergy.weight,
    rotationCompatibility: wuwaWeights.rotationCompatibility.weight,
    sonataSynergy: wuwaWeights.sonataSynergy.weight,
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

  const CORE_MODULE_IDS = new Set(['roleCoverage', 'buffDebuffSynergy', 'sonataSynergy'])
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

export interface PreparedWuwaScorer {
  members: PreparedMember[]
  dirCount: Uint8Array
  dirHigh: Uint8Array
  symCount: Uint8Array
  symHigh: Uint8Array
  hasBoss: boolean
  scoreTriple: (a: number, b: number, c: number) => number
  getTieBreakerTuple: (a: number, b: number, c: number) => {
    fiveStars: number
    distinctRoles: number
    tagCount: number
  }
  partitionBuckets: [number[], number[], number[], number[]]
}

/**
 * Precomputes roles, synergy tags, boss weakness counts, and pairwise buff counts
 * once per candidate pool so `generateTeams()` can evaluate thousands of triples
 * without string formatting or Set allocations in the inner loop.
 *
 * Produces scores mathematically identical to `computeWuwaScore()`.
 */
export function prepareWuwaTeamScorer(
  candidates: Character[],
  context: OptimizeContext & { _bossWeaknesses?: string[] },
  builds: Record<string, CharacterBuild> = wuwaBuilds
): PreparedWuwaScorer {
  const n = candidates.length
  const hasBoss = Boolean(context.bossId)
  const bossWeaknessSet = hasBoss ? new Set(context._bossWeaknesses ?? []) : null
  const members = candidates.map((c) => prepareMember(c, bossWeaknessSet, builds))

  const dirCount = new Uint8Array(n * n)
  const dirHigh = new Uint8Array(n * n)
  const symCount = new Uint8Array(n * n)
  const symHigh = new Uint8Array(n * n)

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j) continue
      const idx = i * n + j
      let count = 0
      let high = 0
      forEachDirectedMatch(members[i], members[j], (_key, _desc, isHighValue) => {
        count += 1
        if (isHighValue) high += 1
      })
      dirCount[idx] = count
      dirHigh[idx] = high
    }
  }

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const idx = i * n + j
      let count = 0
      let high = 0
      forEachSymmetricMatch(members[i], members[j], (_key, _desc, isHighValue) => {
        count += 1
        if (isHighValue) high += 1
      })
      symCount[idx] = count
      symHigh[idx] = high
    }
  }

  // Partition indices into 4 disjoint buckets:
  // 0 = neither main-dps nor sustain
  // 1 = main-dps only
  // 2 = sustain only
  // 3 = both main-dps and sustain
  const partitionBuckets: [number[], number[], number[], number[]] = [[], [], [], []]
  for (let i = 0; i < n; i++) {
    const m = members[i]
    const bucket = (m.hasMainDps ? 1 : 0) | (m.hasSustain ? 2 : 0)
    partitionBuckets[bucket].push(i)
  }

  const wRole = wuwaWeights.roleCoverage.weight
  const wBuff = wuwaWeights.buffDebuffSynergy.weight
  const wRot = wuwaWeights.rotationCompatibility.weight
  const wSonata = wuwaWeights.sonataSynergy.weight
  const wBoss = wuwaWeights.bossWeaknessMatch.weight
  const weightSumFull = wRole + wBuff + wRot + wSonata + wBoss
  const weightSumNoSonata = wRole + wBuff + wRot + wBoss

  const scoreTriple = (a: number, b: number, c: number): number => {
    const ma = members[a]
    const mb = members[b]
    const mc = members[c]

    // Role coverage (matches scoreRoleCoverage)
    const combinedMask = ma.roleMask | mb.roleMask | mc.roleMask
    let roleVal = 0
    if (combinedMask & ROLE_BIT['main-dps']) roleVal += 40
    if (combinedMask & ROLE_BIT.sustain) roleVal += 40
    if (combinedMask & SUPPORT_ROLE_MASK) roleVal += 20
    const sustainedCarryCount =
      (ma.hasMainDps && !ma.hasQuickswap ? 1 : 0) +
      (mb.hasMainDps && !mb.hasQuickswap ? 1 : 0) +
      (mc.hasMainDps && !mc.hasQuickswap ? 1 : 0)
    if (sustainedCarryCount >= 2) roleVal = Math.max(0, roleVal - 8)

    // Buff/debuff synergy (matches scoreBuffSynergy via precomputed pairwise counts)
    const ab = a * n + b
    const ba = b * n + a
    const ac = a * n + c
    const ca = c * n + a
    const bc = b * n + c
    const cb = c * n + b
    const matchCount =
      dirCount[ab] + dirCount[ba] + dirCount[ac] + dirCount[ca] + dirCount[bc] + dirCount[cb] +
      symCount[ab] + symCount[ac] + symCount[bc]
    const highValueCount =
      dirHigh[ab] + dirHigh[ba] + dirHigh[ac] + dirHigh[ca] + dirHigh[bc] + dirHigh[cb] +
      symHigh[ab] + symHigh[ac] + symHigh[bc]
    const buffVal = Math.min(
      100,
      matchCount === 0 ? 20 : 40 + matchCount * 11 + Math.min(highValueCount, 3) * 4
    )

    // Rotation harmony (matches scoreRotationCompatibility)
    const sustainedCount = (ma.hasQuickswap ? 0 : 1) + (mb.hasQuickswap ? 0 : 1) + (mc.hasQuickswap ? 0 : 1)
    const rotVal =
      sustainedCount === 1
        ? 95
        : sustainedCount === 0
          ? 88
          : sustainedCount === 2
            ? 55
            : 35

    // Sonata / build set synergy (matches scoreSonataSynergy)
    const hasAnyBuild = ma.hasBuild || mb.hasBuild || mc.hasBuild
    let sonataContribution = 0
    let denom = weightSumNoSonata
    if (hasAnyBuild) {
      const activeMask =
        getMemberActiveSonataMask(ma, mb, mc) |
        getMemberActiveSonataMask(mb, ma, mc) |
        getMemberActiveSonataMask(mc, ma, mb)
      const activeSetCount = popcountBits(activeMask)
      const hasDualSupportSets =
        (activeMask & SONATA_HEALER_MASK) !== 0 && (activeMask & SONATA_BUFFER_MASK) !== 0
      const sonataVal = Math.min(100, 40 + activeSetCount * 18 + (hasDualSupportSets ? 15 : 0))
      sonataContribution = sonataVal * wSonata
      denom = weightSumFull
    }

    // Boss weakness match (matches scoreBossMatch)
    const bossVal = hasBoss
      ? Math.min(100, 30 + (ma.bossWeaknessMatches + mb.bossWeaknessMatches + mc.bossWeaknessMatches) * 35)
      : 50

    const total = (roleVal * wRole + buffVal * wBuff + rotVal * wRot + sonataContribution + bossVal * wBoss) / denom
    return Math.round(total)
  }

  const getTieBreakerTuple = (a: number, b: number, c: number) => {
    const ma = members[a]
    const mb = members[b]
    const mc = members[c]
    return {
      fiveStars: (ma.isFiveStar ? 1 : 0) + (mb.isFiveStar ? 1 : 0) + (mc.isFiveStar ? 1 : 0),
      distinctRoles: popcountBits(ma.roleMask | mb.roleMask | mc.roleMask),
      tagCount: ma.explicitTagCount + mb.explicitTagCount + mc.explicitTagCount,
    }
  }

  return {
    members,
    dirCount,
    dirHigh,
    symCount,
    symHigh,
    hasBoss,
    scoreTriple,
    getTieBreakerTuple,
    partitionBuckets,
  }
}
