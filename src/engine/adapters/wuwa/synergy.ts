import type {
  Character,
  CharacterBuild,
  MetaTier,
  ModuleScore,
  OptimizeContext,
  Role,
  RotationType,
  TeamScore,
} from '../../types'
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

/** Tags that represent non-generic damage-type / element / mechanic carry matches. */
const CARRY_DIRECTED_LABELS: Record<string, string> = {
  'aero-dmg': 'Aero DMG Synergy',
  'fusion-dmg': 'Fusion DMG Synergy',
  'electro-dmg': 'Electro DMG Synergy',
  'glacio-dmg': 'Glacio DMG Synergy',
  'spectro-dmg': 'Spectro DMG Synergy',
  'havoc-dmg': 'Havoc DMG Synergy',
  'basic-attack': 'Basic Attack Amp',
  'heavy-attack': 'Heavy Attack Amp',
  'skill-dmg': 'Resonance Skill Amp',
  'liberation-dmg': 'Resonance Liberation Amp',
  'echo-skill': 'Echo Skill Amp',
  'coordinated-attack': 'Coordinated Attack Synergy',
  'fusion-burst': 'Fusion Burst Synergy',
  'electro-flare': 'Electro Flare Synergy',
  'havoc-bane': 'Havoc Bane Synergy',
  'glacio-chafe': 'Glacio Chafe Synergy',
  'negative-status': 'Negative Status Synergy',
  'tune-break': 'Tune Mechanic synergy',
  'tune-rupture': 'Tune Mechanic synergy',
  'tune-strain': 'Tune Mechanic synergy',
}

const UNIVERSAL_AMP_TAGS = new Set([
  'all-dmg-amp',
  'universal-buffer',
  'crit-buff',
  'crit-dmg-buff',
])

const GENERIC_UTILITY_CAP = 18

const META_TIER_SCORE: Record<MetaTier, number> = {
  T0: 82,
  'T0.5': 74,
  T1: 66,
  'T1.5': 56,
  T2: 46,
}

const UNRANKED_META_TIER_SCORE = 70

function hasAnyTag(tagSet: Set<string>, candidates: string[]): boolean {
  return candidates.some((tag) => tagSet.has(tag))
}

function isHpOrDefScaling(character: Character, tags: Set<string>): boolean {
  return (
    character.scaling === 'HP' ||
    character.scaling === 'DEF' ||
    tags.has('hp-scaling') ||
    tags.has('def-scaling')
  )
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

/**
 * Detects supports whose ONLY offensive buff contribution is ATK-based when paired
 * with an HP- or DEF-scaling Main DPS carry.
 * Providers that also bring `all-dmg-amp`, `crit-buff`, `crit-dmg-buff`, `hp-scaling`,
 * or `def-buff` are NOT flagged as mismatched (e.g. Shorekeeper still buffs HP carries).
 */
export function getAtkBuffMismatchWarnings(team: Character[]): string[] {
  const hpDefCarries = team.filter((c) => {
    const roles = getEffectiveRoles(c)
    if (!roles.includes('main-dps')) return false
    const tags = new Set(getEffectiveSynergyTags(c))
    return isHpOrDefScaling(c, tags)
  })
  if (hpDefCarries.length === 0) return []

  const carryLabel = hpDefCarries.map((c) => `${c.name} (${c.scaling ?? 'HP/DEF'})`).join(', ')
  const warnings: string[] = []

  for (const member of team) {
    if (hpDefCarries.some((c) => c.id === member.id)) continue
    const provided = new Set(
      member.providesTags && member.providesTags.length > 0
        ? member.providesTags
        : getEffectiveSynergyTags(member)
    )
    const givesAtkBuff = provided.has('atk-buff')
    const hasNonAtkAmp =
      provided.has('all-dmg-amp') ||
      provided.has('universal-buffer') ||
      provided.has('crit-buff') ||
      provided.has('crit-dmg-buff') ||
      provided.has('hp-scaling') ||
      provided.has('def-buff')
    if (givesAtkBuff && !hasNonAtkAmp) {
      warnings.push(`${member.name}'s ATK buff has reduced value for ${carryLabel}`)
    }
  }

  return warnings
}

/**
 * Summarizes verified `bestPartners` links inside a team.
 */
export function getPartnerSynergySummary(team: Character[]): {
  mutualCount: number
  oneWayCount: number
  isMetaCore: boolean
} {
  let mutualCount = 0
  let oneWayCount = 0
  for (let i = 0; i < team.length; i++) {
    const aPartners = new Set(team[i].bestPartners ?? [])
    for (let j = i + 1; j < team.length; j++) {
      const bPartners = new Set(team[j].bestPartners ?? [])
      const aToB = aPartners.has(team[j].id)
      const bToA = bPartners.has(team[i].id)
      if (aToB && bToA) mutualCount += 1
      else if (aToB || bToA) oneWayCount += 1
    }
  }
  return {
    mutualCount,
    oneWayCount,
    isMetaCore: mutualCount >= 1 || oneWayCount >= 2,
  }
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

// ─── Sonata / Build Set Synergy ───────────────────────────────────────────────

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

function getMemberActiveSonataMask(
  provider: PreparedMember,
  teammateA: PreparedMember,
  teammateB: PreparedMember
): number {
  const pMask = provider.sonataMask
  if (pMask === 0) return 0
  // ATK-only Sonata buffs activate only when a teammate is an ATK-scaling carry
  // (never credited to HP/DEF-scaling main DPS).
  const hasAtkMainCarry =
    (teammateA.hasMainDps && teammateA.isAtkCarry) ||
    (teammateB.hasMainDps && teammateB.isAtkCarry)
  const hasAtkCarry =
    hasAtkMainCarry ||
    (teammateA.isAtkCarry && !teammateB.hasMainDps && !teammateA.hasMainDps) ||
    (teammateB.isAtkCarry && !teammateA.hasMainDps && !teammateB.hasMainDps)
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
 * Module 4: Sonata / Build Set Synergy
 * Evidence: community-consensus — leverages verified Echo Sonata sets from `builds`.
 * Rewards unique team-buffing sets (avoiding duplicate stacking) and healer+buffer set coverage.
 */
export function scoreSonataSynergy(
  team: Character[],
  builds: Record<string, CharacterBuild> = wuwaBuilds
): ModuleScore {
  const members = team.map((c) => prepareMember(c, null, null, builds))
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

// ─── Directed Buff/Debuff Rules ───────────────────────────────────────────────

interface DirectedRule {
  id: string
  providerTags: string[]
  receiverTags: string[]
  label: string
  carryPoints: number
  subPoints: number
  isGeneric: boolean
}

const DIRECTED_BUFF_RULES: DirectedRule[] = [
  // Elemental Outro Amps
  { id: 'aero-amp', providerTags: ['aero-buff'], receiverTags: ['aero-dmg'], label: 'Aero DMG Outro Amp', carryPoints: 18, subPoints: 10, isGeneric: false },
  { id: 'fusion-amp', providerTags: ['fusion-buff'], receiverTags: ['fusion-dmg'], label: 'Fusion DMG Outro Amp', carryPoints: 18, subPoints: 10, isGeneric: false },
  { id: 'electro-amp', providerTags: ['electro-buff'], receiverTags: ['electro-dmg'], label: 'Electro DMG Outro Amp', carryPoints: 18, subPoints: 10, isGeneric: false },
  { id: 'glacio-amp', providerTags: ['glacio-buff'], receiverTags: ['glacio-dmg'], label: 'Glacio DMG Outro Amp', carryPoints: 18, subPoints: 10, isGeneric: false },
  { id: 'spectro-amp', providerTags: ['spectro-buff'], receiverTags: ['spectro-dmg'], label: 'Spectro DMG Outro Amp', carryPoints: 18, subPoints: 10, isGeneric: false },
  { id: 'havoc-amp', providerTags: ['havoc-buff'], receiverTags: ['havoc-dmg'], label: 'Havoc DMG Outro Amp', carryPoints: 18, subPoints: 10, isGeneric: false },
  // Damage Archetype Outro Amps
  {
    id: 'basic-amp',
    providerTags: ['basic-attack-buff', 'basic-attack-amp'],
    receiverTags: ['basic-attack', 'basic-atk-chain'],
    label: 'Basic Attack Amp',
    carryPoints: 18,
    subPoints: 10,
    isGeneric: false,
  },
  {
    id: 'heavy-amp',
    providerTags: ['heavy-attack-amp', 'heavy-attack-buff'],
    receiverTags: ['heavy-attack'],
    label: 'Heavy Attack Amp',
    carryPoints: 18,
    subPoints: 10,
    isGeneric: false,
  },
  {
    id: 'skill-amp',
    providerTags: ['resonance-skill-amp', 'skill-buff', 'skill-dmg-buff'],
    receiverTags: ['skill-dmg', 'resonance-skill', 'resonance-skill-dmg'],
    label: 'Resonance Skill Amp',
    carryPoints: 18,
    subPoints: 10,
    isGeneric: false,
  },
  {
    id: 'liberation-amp',
    providerTags: ['liberation-buff', 'liberation-amp'],
    receiverTags: ['liberation-dmg', 'resonance-liberation-dmg', 'death-messenger'],
    label: 'Resonance Liberation Amp',
    carryPoints: 18,
    subPoints: 10,
    isGeneric: false,
  },
  {
    id: 'echo-amp',
    providerTags: ['echo-skill-amp'],
    receiverTags: ['echo-skill'],
    label: 'Echo Skill Amp',
    carryPoints: 18,
    subPoints: 10,
    isGeneric: false,
  },
  {
    id: 'coord-amp',
    providerTags: ['coordinated-attack-buff'],
    receiverTags: ['coordinated-attack'],
    label: 'Coordinated Attack Buff',
    carryPoints: 16,
    subPoints: 10,
    isGeneric: false,
  },
  {
    id: 'coord-skill',
    providerTags: ['coordinated-attack'],
    receiverTags: ['skill-dmg', 'resonance-skill', 'resonance-skill-dmg'],
    label: 'Coordinated Attacks + Skill DPS',
    carryPoints: 14,
    subPoints: 8,
    isGeneric: false,
  },
  // Stat Scaling
  {
    id: 'def-amp',
    providerTags: ['def-buff'],
    receiverTags: ['def-scaling'],
    label: 'DEF Buff + DEF Scaling',
    carryPoints: 16,
    subPoints: 12,
    isGeneric: false,
  },
  // Energy (generic utility)
  {
    id: 'energy-support',
    providerTags: ['energy-buff', 'energy-regen'],
    receiverTags: ['liberation-dmg', 'resonance-liberation-dmg', 'skill-dmg', 'resonance-skill'],
    label: 'Resonance Energy Support',
    carryPoints: 6,
    subPoints: 4,
    isGeneric: true,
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
  providesSet: Set<string>
  needsSet: Set<string>
  hasExplicitProvides: boolean
  hasExplicitNeeds: boolean
  rotationType: RotationType
  isFiveStar: boolean
  explicitTagCount: number
  isDmgDealer: boolean
  isAtkCarry: boolean
  isHpOrDefCarry: boolean
  givesAtkOnlyBuff: boolean
  elKey: string
  metaTierScore: number
  bestPartnerSet: Set<string>
  hasMainDps: boolean
  hasSubDps: boolean
  hasBuffer: boolean
  hasDebuffer: boolean
  hasSustain: boolean
  hasQuickswap: boolean
  hasBuild: boolean
  sonataMask: number
  bossWeaknessMatches: number
  bossResMatches: number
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

function computeMemberBuffRoleInfo(character: Character, roles: Role[], tags: Set<string>) {
  const isDmgDealer =
    roles.includes('main-dps') ||
    roles.includes('sub-dps') ||
    hasAnyTag(tags, DMG_ELEMENT_TAGS) ||
    hasAnyTag(tags, DAMAGE_ARCHETYPE_TAGS)
  const hpOrDef = isHpOrDefScaling(character, tags)
  const isAtkCarry = isDmgDealer && !hpOrDef
  const isHpOrDefCarry = roles.includes('main-dps') && hpOrDef
  return { isDmgDealer, isAtkCarry, isHpOrDefCarry }
}

/**
 * Single source of truth for directed buff/debuff matches (provider -> receiver).
 * Prefers verified `providesTags → needsTags` matching when present and falls back
 * cleanly to legacy `synergyTags` rules for unannotated characters.
 */
function forEachDirectedMatch(
  provider: PreparedMember,
  receiver: PreparedMember,
  onMatch: (key: string, description: string, points: number, isGeneric: boolean) => void
): void {
  const pTags = provider.tags
  const rTags = receiver.tags
  const receiverIsCarry = receiver.hasMainDps
  let matchedElement = false
  const coveredCarryTags = new Set<string>()

  // 1. Verified directed `providesTags → needsTags` matching
  if (provider.hasExplicitProvides && receiver.hasExplicitNeeds) {
    for (const tag of provider.providesSet) {
      if (!receiver.needsSet.has(tag)) continue
      if (tag in CARRY_DIRECTED_LABELS) {
        if (DMG_ELEMENT_TAGS.includes(tag)) matchedElement = true
        coveredCarryTags.add(tag)
        const pts = receiverIsCarry ? 18 : 10
        onMatch(
          `pn:${tag}:${provider.character.id}->${receiver.character.id}`,
          `${CARRY_DIRECTED_LABELS[tag]} (${provider.character.name} → ${receiver.character.name})`,
          pts,
          false
        )
      }
    }
  }

  // 2. Classic Outro / synergyTags rules (skips tags already matched via provides→needs)
  for (const rule of DIRECTED_BUFF_RULES) {
    if (rule.id === 'energy-support' && provider.hasExplicitProvides) continue
    if (hasAnyTag(pTags, rule.providerTags) && hasAnyTag(rTags, rule.receiverTags)) {
      if (provider.elKey && rule.id === `${provider.elKey}-amp`) matchedElement = true
      const alreadyCovered = rule.receiverTags.some((t) => coveredCarryTags.has(t))
      if (alreadyCovered) continue
      const pts = receiverIsCarry ? rule.carryPoints : rule.subPoints
      onMatch(
        `${rule.id}:${provider.character.id}->${receiver.character.id}`,
        `${rule.label} (${provider.character.name} → ${receiver.character.name})`,
        pts,
        rule.isGeneric
      )
    }
  }

  // 3. ATK Buff applies ONLY to non-HP/non-DEF scaling carries (generic low weight)
  const providesAtk = provider.hasExplicitProvides
    ? provider.providesSet.has('atk-buff')
    : pTags.has('atk-buff')
  if (providesAtk && receiver.isAtkCarry) {
    onMatch(
      `atk-buff:${provider.character.id}->${receiver.character.id}`,
      `ATK Buff (${provider.character.name} → ${receiver.character.name})`,
      receiverIsCarry ? 6 : 3,
      true
    )
  }

  // 4. Universal / All-DMG / Crit / DEF Shred amplifiers
  if (receiver.isDmgDealer) {
    const pAllDmg = provider.hasExplicitProvides
      ? provider.providesSet.has('all-dmg-amp')
      : pTags.has('all-dmg-amp')
    const pUniversal = provider.hasExplicitProvides
      ? provider.providesSet.has('universal-buffer')
      : pTags.has('universal-buffer')
    const pCrit = provider.hasExplicitProvides
      ? provider.providesSet.has('crit-buff') || provider.providesSet.has('crit-dmg-buff')
      : pTags.has('crit-buff') || pTags.has('crit-dmg-buff')
    const pDefShred = provider.hasExplicitProvides
      ? provider.providesSet.has('def-shred')
      : pTags.has('def-shred')

    if (pAllDmg) {
      onMatch(
        `all-dmg-amp:${provider.character.id}->${receiver.character.id}`,
        `All-DMG Deepen (${provider.character.name} → ${receiver.character.name})`,
        receiverIsCarry ? 14 : 7,
        false
      )
    } else if (pUniversal) {
      onMatch(
        `universal-buffer:${provider.character.id}->${receiver.character.id}`,
        `Universal DMG Buff (${provider.character.name} → ${receiver.character.name})`,
        receiverIsCarry ? 11 : 6,
        false
      )
    }

    if (pCrit) {
      onMatch(
        `crit-buff:${provider.character.id}->${receiver.character.id}`,
        `Team Crit Buff (${provider.character.name} → ${receiver.character.name})`,
        receiverIsCarry ? 14 : 7,
        false
      )
    }

    if (pDefShred) {
      onMatch(
        `def-shred:${provider.character.id}->${receiver.character.id}`,
        `DEF Shred (${provider.character.name} → ${receiver.character.name})`,
        receiverIsCarry ? 6 : 3,
        true
      )
    }
  }

  // 5. Same-element Sub-DPS pairing (only when not already covered by elemental match)
  if (
    provider.character.element &&
    provider.character.element === receiver.character.element &&
    provider.hasSubDps &&
    receiver.hasMainDps &&
    !matchedElement
  ) {
    onMatch(
      `same-el-subdps:${provider.character.id}->${receiver.character.id}`,
      `${provider.character.element} Sub-DPS Pairing (${provider.character.name} → ${receiver.character.name})`,
      6,
      true
    )
  }

  // 6. Generic utility lines (capped together under GENERIC_UTILITY_CAP)
  const pDefShredAny = provider.hasExplicitProvides
    ? provider.providesSet.has('def-shred')
    : pTags.has('def-shred')
  if (provider.hasDebuffer && receiver.isDmgDealer && !pDefShredAny) {
    onMatch(
      `debuffer-amp:${provider.character.id}->${receiver.character.id}`,
      `Debuff Amplification (${provider.character.name} → ${receiver.character.name})`,
      5,
      true
    )
  }

  const pShield = provider.hasExplicitProvides
    ? provider.providesSet.has('shield')
    : pTags.has('shield')
  if (pShield && receiver.hasMainDps) {
    onMatch(
      `shield-protect:${provider.character.id}->${receiver.character.id}`,
      `Shield Protection (${provider.character.name} → ${receiver.character.name})`,
      4,
      true
    )
  }

  const hasStrongBuff =
    hasAnyTag(provider.providesSet, Array.from(UNIVERSAL_AMP_TAGS)) ||
    provider.providesSet.has('atk-buff') ||
    pTags.has('universal-buffer') ||
    pTags.has('all-dmg-amp') ||
    pTags.has('atk-buff') ||
    pTags.has('crit-buff') ||
    pTags.has('crit-dmg-buff')
  if (provider.hasBuffer && receiver.hasMainDps && !hasStrongBuff && !provider.hasExplicitProvides) {
    onMatch(
      `buffer-utility:${provider.character.id}->${receiver.character.id}`,
      `Support Buff Utility (${provider.character.name} → ${receiver.character.name})`,
      4,
      true
    )
  }
}

/**
 * Single source of truth for symmetric cross-character mechanic matches (unordered pair a < b).
 */
function forEachSymmetricMatch(
  a: PreparedMember,
  b: PreparedMember,
  onMatch: (key: string, description: string, points: number, isGeneric: boolean) => void
): void {
  const pairKey = `${a.character.id}+${b.character.id}`

  // HP Scaling carry pairs well with healing / HP sustain partners (non-ATK-only)
  const aReceivesHpSustain =
    (b.tags.has('hp-scaling') || b.character.scaling === 'HP') &&
    !a.givesAtkOnlyBuff &&
    (a.tags.has('healing') || a.providesSet.has('healing') || a.tags.has('hp-scaling'))
  const bReceivesHpSustain =
    (a.tags.has('hp-scaling') || a.character.scaling === 'HP') &&
    !b.givesAtkOnlyBuff &&
    (b.tags.has('healing') || b.providesSet.has('healing') || b.tags.has('hp-scaling'))
  if (aReceivesHpSustain || bReceivesHpSustain) {
    const provider = aReceivesHpSustain ? a.character : b.character
    const receiver = aReceivesHpSustain ? b.character : a.character
    onMatch(
      `hp-sustain:${[provider.id, receiver.id].sort().join('+')}`,
      `HP Scaling + Sustain (${provider.name} & ${receiver.name})`,
      6,
      true
    )
  }

  // Negative Status synergy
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
        14,
        false
      )
    }
  }
  if (a.tags.has('negative-status') && b.tags.has('negative-status')) {
    onMatch(
      `neg-status:generic:${pairKey}`,
      `Negative Status synergy (${a.character.name} + ${b.character.name})`,
      12,
      false
    )
  }

  // Tune Mechanics: tune-break, tune-rupture, tune-strain across distinct teammates
  if (hasAnyTag(a.tags, TUNE_TAGS) && hasAnyTag(b.tags, TUNE_TAGS)) {
    onMatch(
      `tune:${pairKey}`,
      `Tune Mechanic synergy (${a.character.name} + ${b.character.name})`,
      16,
      false
    )
  }

  // Unison Mechanic
  if (a.tags.has('unison') && b.tags.has('unison')) {
    onMatch(
      `unison:${pairKey}`,
      `Unison synergy (${a.character.name} + ${b.character.name})`,
      14,
      false
    )
  }
}

function prepareMember(
  character: Character,
  bossWeaknessSet: Set<string> | null,
  bossResistanceSet: Set<string> | null = null,
  builds: Record<string, CharacterBuild> = wuwaBuilds
): PreparedMember {
  const roles = getEffectiveRoles(character)
  let roleMask = 0
  for (const r of roles) roleMask |= ROLE_BIT[r] ?? 0
  const tags = new Set(getEffectiveSynergyTags(character))
  const hasExplicitProvides = Boolean(character.providesTags && character.providesTags.length > 0)
  const hasExplicitNeeds = Boolean(character.needsTags && character.needsTags.length > 0)
  const providesSet = new Set(hasExplicitProvides ? character.providesTags! : [])
  const needsSet = new Set(hasExplicitNeeds ? character.needsTags! : [])

  const { isDmgDealer, isAtkCarry, isHpOrDefCarry } = computeMemberBuffRoleInfo(character, roles, tags)
  const effectiveProvided = hasExplicitProvides ? providesSet : tags
  const givesAtkOnlyBuff =
    effectiveProvided.has('atk-buff') &&
    !effectiveProvided.has('all-dmg-amp') &&
    !effectiveProvided.has('universal-buffer') &&
    !effectiveProvided.has('crit-buff') &&
    !effectiveProvided.has('crit-dmg-buff') &&
    !effectiveProvided.has('hp-scaling') &&
    !effectiveProvided.has('def-buff')

  const { hasBuild, sonataMask } = computeMemberSonataInfo(character.id, builds)
  const metaTierScore = character.metaTier ? META_TIER_SCORE[character.metaTier] : UNRANKED_META_TIER_SCORE
  let bossWeaknessMatches = 0
  if (bossWeaknessSet) {
    for (const tag of character.elementTags) {
      if (bossWeaknessSet.has(tag)) bossWeaknessMatches += 1
    }
  }
  let bossResMatches = 0
  if (bossResistanceSet) {
    for (const tag of character.elementTags) {
      if (bossResistanceSet.has(tag)) bossResMatches += 1
    }
  }
  return {
    character,
    roles,
    roleMask,
    tags,
    providesSet,
    needsSet,
    hasExplicitProvides,
    hasExplicitNeeds,
    rotationType: getEffectiveRotationType(character),
    isFiveStar: character.rarity === 'S',
    explicitTagCount: character.synergyTags?.length ?? 0,
    isDmgDealer,
    isAtkCarry,
    isHpOrDefCarry,
    givesAtkOnlyBuff,
    elKey: character.element ? character.element.toLowerCase() : '',
    metaTierScore,
    bestPartnerSet: new Set(character.bestPartners ?? []),
    hasMainDps: (roleMask & ROLE_BIT['main-dps']) !== 0,
    hasSubDps: (roleMask & ROLE_BIT['sub-dps']) !== 0,
    hasBuffer: (roleMask & ROLE_BIT.buffer) !== 0,
    hasDebuffer: (roleMask & ROLE_BIT.debuffer) !== 0,
    hasSustain: (roleMask & ROLE_BIT.sustain) !== 0,
    hasQuickswap: getEffectiveRotationType(character) === 'quickswap',
    hasBuild,
    sonataMask,
    bossWeaknessMatches,
    bossResMatches,
  }
}

function finalizeBuffScore(
  specificPts: number,
  genericPts: number,
  atkMismatchCount: number
): number {
  const cappedGeneric = Math.min(GENERIC_UTILITY_CAP, genericPts)
  const penalty = atkMismatchCount * 8
  return Math.max(0, Math.min(100, 25 + specificPts + cappedGeneric - penalty))
}

function countAtkMismatchPairs(a: PreparedMember, b: PreparedMember, c: PreparedMember): number {
  const hasHpDefCarry = a.isHpOrDefCarry || b.isHpOrDefCarry || c.isHpOrDefCarry
  if (!hasHpDefCarry) return 0
  let count = 0
  if (!a.isHpOrDefCarry && a.givesAtkOnlyBuff) count += 1
  if (!b.isHpOrDefCarry && b.givesAtkOnlyBuff) count += 1
  if (!c.isHpOrDefCarry && c.givesAtkOnlyBuff) count += 1
  return count
}

/**
 * Module 2: Buff/Debuff Synergy (Carry-Directed Fit + Scaling Compatibility)
 * Evidence: community-consensus — directed `providesTags → needsTags`, Outro amplifiers,
 * combat mechanics, and scaling mismatch penalties across distinct teammates.
 */
export function scoreBuffSynergy(team: Character[]): ModuleScore {
  const members = team.map((character) => prepareMember(character, null))
  const seenKeys = new Set<string>()
  const descriptions: Array<{ desc: string; priority: number }> = []
  let specificPts = 0
  let genericPts = 0

  const emit = (key: string, description: string, points: number, isGeneric: boolean) => {
    if (seenKeys.has(key)) return
    seenKeys.add(key)
    if (isGeneric) genericPts += points
    else specificPts += points
    const priority = isGeneric
      ? description.startsWith('ATK Buff (')
        ? 3
        : 2
      : description.startsWith('All-DMG Deepen (') || description.startsWith('Universal DMG Buff (')
        ? 1
        : 0
    descriptions.push({ desc: description, priority })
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

  const mismatchWarnings = getAtkBuffMismatchWarnings(team)
  const atkMismatchCount = mismatchWarnings.length
  const value = finalizeBuffScore(specificPts, genericPts, atkMismatchCount)

  descriptions.sort((a, b) => a.priority - b.priority)
  const matchCount = descriptions.length
  let explanation =
    matchCount > 0
      ? `Outro & mechanic synergies: ${descriptions
          .slice(0, 3)
          .map((d) => d.desc)
          .join('; ')}${matchCount > 3 ? ` (+${matchCount - 3} more)` : ''}`
      : 'No strong Outro or mechanic synergy detected between teammates'
  if (atkMismatchCount > 0) {
    explanation += ` · ⚠ ${mismatchWarnings[0]}`
  }

  return {
    moduleId: 'buffDebuffSynergy',
    value,
    confidence: wuwaWeights.buffDebuffSynergy.evidence,
    explanation,
  }
}

/**
 * Module 3: Meta Alignment & Partner Fit
 * Evidence: community-consensus — verified `bestPartners` links + `metaTier` ratings.
 * Omitted `metaTier` values are scored neutrally so newer unranked resonators are never penalized.
 */
export function scoreMetaAlignment(team: Character[]): ModuleScore {
  if (team.length === 0) {
    return {
      moduleId: 'metaAlignment',
      value: 0,
      confidence: 'placeholder',
      explanation: 'Meta alignment not scored — empty team',
    }
  }

  let tierSum = 0
  for (const c of team) {
    tierSum += c.metaTier ? META_TIER_SCORE[c.metaTier] : UNRANKED_META_TIER_SCORE
  }
  const avgTier = tierSum / team.length
  const { mutualCount, oneWayCount } = getPartnerSynergySummary(team)
  const partnerPts = Math.min(45, mutualCount * 16 + oneWayCount * 10)
  const value = Math.min(100, Math.round(avgTier * 0.70) + partnerPts)

  const tierLabels = team.map((c) => `${c.name} (${c.metaTier ?? 'unranked'})`).join(', ')
  const partnerSummary =
    mutualCount > 0 || oneWayCount > 0
      ? `${mutualCount} mutual + ${oneWayCount} directional best-partner link(s)`
      : 'No verified best-partner links in this lineup'

  return {
    moduleId: 'metaAlignment',
    value,
    confidence: wuwaWeights.metaAlignment.evidence,
    explanation: `${partnerSummary} · Tiers: ${tierLabels}`,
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

export type WuwaOptimizeContext = OptimizeContext & {
  _bossName?: string
  _bossElement?: string
  _bossWeaknesses?: string[]
  _bossResistances?: string[]
}

/**
 * Module 5: Boss Weakness & Elemental RES Match
 * Uses explicit `weaknesses` / `resistances` when present. When both are empty
 * (current `resonance-data`), infers elemental RES from `boss.element` and marks
 * the score as `'estimate'`.
 */
export function scoreBossMatch(team: Character[], context: OptimizeContext): ModuleScore {
  if (!context.bossId) {
    return {
      moduleId: 'bossWeaknessMatch',
      value: 50,
      confidence: 'community-consensus',
      explanation: 'No specific boss selected — general team score applied',
    }
  }

  const ctx = context as WuwaOptimizeContext
  const weaknessTags = (ctx._bossWeaknesses ?? []).map((t) => t.toLowerCase())
  const explicitResTags = (ctx._bossResistances ?? []).map((t) => t.toLowerCase())
  const hasExplicitWeak = weaknessTags.length > 0
  const hasExplicitRes = explicitResTags.length > 0

  if (hasExplicitWeak || hasExplicitRes) {
    const teamElements = team.flatMap((c) => c.elementTags)
    const weakMatches = teamElements.filter((t) => weaknessTags.includes(t))
    let value = hasExplicitWeak ? Math.min(100, 30 + weakMatches.length * 35) : 50

    const resDpsNames: string[] = []
    const resOtherNames: string[] = []
    if (hasExplicitRes) {
      for (const c of team) {
        if (!c.elementTags.some((t) => explicitResTags.includes(t))) continue
        if (getEffectiveRoles(c).includes('main-dps')) resDpsNames.push(c.name)
        else resOtherNames.push(c.name)
      }
      if (resDpsNames.length > 0) value = Math.max(0, value - 35)
      else if (resOtherNames.length > 0) value = Math.max(0, value - 10)
    }

    const parts: string[] = []
    if (hasExplicitWeak) {
      parts.push(
        weakMatches.length > 0
          ? `${weakMatches.length} element(s) match boss weakness: ${weakMatches.join(', ')}`
          : 'No team elements match boss weaknesses'
      )
    }
    if (resDpsNames.length > 0) parts.push(`Main DPS resisted: ${resDpsNames.join(', ')}`)
    else if (resOtherNames.length > 0) parts.push(`Support/sub-DPS resisted: ${resOtherNames.join(', ')}`)

    return {
      moduleId: 'bossWeaknessMatch',
      value,
      confidence: wuwaWeights.bossWeaknessMatch.evidence,
      explanation: parts.join(' · '),
    }
  }

  // Fallback: infer high elemental RES from boss.element when weaknesses/resistances are empty
  const bossElement = ctx._bossElement?.trim()
  if (bossElement) {
    const resEl = bossElement.toLowerCase()
    const bossLabel = ctx._bossName || 'Selected boss'
    const resDpsNames: string[] = []
    const resOtherNames: string[] = []
    for (const c of team) {
      if (!c.elementTags.includes(resEl)) continue
      if (getEffectiveRoles(c).includes('main-dps')) resDpsNames.push(c.name)
      else resOtherNames.push(c.name)
    }

    if (resDpsNames.length > 0) {
      return {
        moduleId: 'bossWeaknessMatch',
        value: 15,
        confidence: 'estimate',
        explanation: `${bossLabel} has ${bossElement} RES — ${resDpsNames.join(', ')} Main DPS penalized (estimate)`,
      }
    }
    if (resOtherNames.length > 0) {
      return {
        moduleId: 'bossWeaknessMatch',
        value: 40,
        confidence: 'estimate',
        explanation: `${bossLabel} has ${bossElement} RES — ${resOtherNames.join(', ')} support/sub-DPS resisted (estimate)`,
      }
    }
    return {
      moduleId: 'bossWeaknessMatch',
      value: 75,
      confidence: 'estimate',
      explanation: `No team elements resisted by ${bossLabel} (${bossElement} RES) (estimate)`,
    }
  }

  return {
    moduleId: 'bossWeaknessMatch',
    value: 50,
    confidence: 'community-consensus',
    explanation: 'No boss weakness or element data available — neutral score applied',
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
    scoreMetaAlignment(team),
    scoreRotationCompatibility(team),
    scoreSonataSynergy(team, builds),
    scoreBossMatch(team, context),
  ]

  const weights: Record<string, number> = {
    roleCoverage: wuwaWeights.roleCoverage.weight,
    buffDebuffSynergy: wuwaWeights.buffDebuffSynergy.weight,
    metaAlignment: wuwaWeights.metaAlignment.weight,
    rotationCompatibility: wuwaWeights.rotationCompatibility.weight,
    sonataSynergy: wuwaWeights.sonataSynergy.weight,
    bossWeaknessMatch: wuwaWeights.bossWeaknessMatch.weight,
  }

  const activeModules = modules.filter((m) => m.confidence !== 'placeholder')
  const activeWeightSum = activeModules.reduce((sum, m) => sum + weights[m.moduleId], 0)

  let total = 0
  if (activeWeightSum > 0) {
    for (const m of activeModules) {
      total += (m.value * weights[m.moduleId]) / activeWeightSum
    }
  }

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

  const CORE_MODULE_IDS = new Set(['roleCoverage', 'buffDebuffSynergy', 'metaAlignment', 'sonataSynergy'])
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
  dirSpecific: Uint16Array
  dirGeneric: Uint16Array
  symSpecific: Uint16Array
  symGeneric: Uint16Array
  partnerPts: Uint8Array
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
 * Precomputes roles, synergy tags, directed/symmetric buff points, partner links,
 * boss weakness counts, and Sonata bitmasks once per candidate pool so `generateTeams()`
 * evaluates thousands of triples with zero allocations in the inner loop.
 *
 * Produces scores mathematically identical to `computeWuwaScore()`.
 */
export function prepareWuwaTeamScorer(
  candidates: Character[],
  context: WuwaOptimizeContext,
  builds: Record<string, CharacterBuild> = wuwaBuilds
): PreparedWuwaScorer {
  const n = candidates.length
  const hasBoss = Boolean(context.bossId)
  const weaknessTags = (context._bossWeaknesses ?? []).map((t) => t.toLowerCase())
  const explicitResTags = (context._bossResistances ?? []).map((t) => t.toLowerCase())
  const hasExplicitWeak = hasBoss && weaknessTags.length > 0
  const hasExplicitRes = hasBoss && explicitResTags.length > 0
  const hasInferredElementRes =
    hasBoss && !hasExplicitWeak && !hasExplicitRes && Boolean(context._bossElement?.trim())

  const bossWeaknessSet = hasExplicitWeak ? new Set(weaknessTags) : null
  const bossResistanceSet = hasExplicitRes
    ? new Set(explicitResTags)
    : hasInferredElementRes
      ? new Set([context._bossElement!.trim().toLowerCase()])
      : null
  const members = candidates.map((c) => prepareMember(c, bossWeaknessSet, bossResistanceSet, builds))

  const dirSpecific = new Uint16Array(n * n)
  const dirGeneric = new Uint16Array(n * n)
  const symSpecific = new Uint16Array(n * n)
  const symGeneric = new Uint16Array(n * n)
  const partnerPts = new Uint8Array(n * n)

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j) continue
      const idx = i * n + j
      let specific = 0
      let generic = 0
      forEachDirectedMatch(members[i], members[j], (_key, _desc, points, isGeneric) => {
        if (isGeneric) generic += points
        else specific += points
      })
      dirSpecific[idx] = specific
      dirGeneric[idx] = generic
    }
  }

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const idx = i * n + j
      let specific = 0
      let generic = 0
      forEachSymmetricMatch(members[i], members[j], (_key, _desc, points, isGeneric) => {
        if (isGeneric) generic += points
        else specific += points
      })
      symSpecific[idx] = specific
      symGeneric[idx] = generic

      const aToB = members[i].bestPartnerSet.has(members[j].character.id)
      const bToA = members[j].bestPartnerSet.has(members[i].character.id)
      partnerPts[idx] = aToB && bToA ? 16 : aToB || bToA ? 10 : 0
    }
  }

  const partitionBuckets: [number[], number[], number[], number[]] = [[], [], [], []]
  for (let i = 0; i < n; i++) {
    const m = members[i]
    const bucket = (m.hasMainDps ? 1 : 0) | (m.hasSustain ? 2 : 0)
    partitionBuckets[bucket].push(i)
  }

  const wRole = wuwaWeights.roleCoverage.weight
  const wBuff = wuwaWeights.buffDebuffSynergy.weight
  const wMeta = wuwaWeights.metaAlignment.weight
  const wRot = wuwaWeights.rotationCompatibility.weight
  const wSonata = wuwaWeights.sonataSynergy.weight
  const wBoss = wuwaWeights.bossWeaknessMatch.weight
  const weightSumFull = wRole + wBuff + wMeta + wRot + wSonata + wBoss
  const weightSumNoSonata = wRole + wBuff + wMeta + wRot + wBoss

  const scoreTriple = (a: number, b: number, c: number): number => {
    const ma = members[a]
    const mb = members[b]
    const mc = members[c]

    // Role coverage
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

    // Buff/debuff synergy (directed + symmetric + generic cap + scaling mismatch penalty)
    const ab = a * n + b
    const ba = b * n + a
    const ac = a * n + c
    const ca = c * n + a
    const bc = b * n + c
    const cb = c * n + b
    const specificTotal =
      dirSpecific[ab] + dirSpecific[ba] + dirSpecific[ac] + dirSpecific[ca] + dirSpecific[bc] + dirSpecific[cb] +
      symSpecific[ab] + symSpecific[ac] + symSpecific[bc]
    const genericTotal =
      dirGeneric[ab] + dirGeneric[ba] + dirGeneric[ac] + dirGeneric[ca] + dirGeneric[bc] + dirGeneric[cb] +
      symGeneric[ab] + symGeneric[ac] + symGeneric[bc]
    const atkMismatchCount = countAtkMismatchPairs(ma, mb, mc)
    const buffVal = finalizeBuffScore(specificTotal, genericTotal, atkMismatchCount)

    // Meta alignment (avg tier * 0.70 + capped partner links)
    const avgTier = (ma.metaTierScore + mb.metaTierScore + mc.metaTierScore) / 3
    const totalPartnerPts = Math.min(45, partnerPts[ab] + partnerPts[ac] + partnerPts[bc])
    const metaVal = Math.min(100, Math.round(avgTier * 0.70) + totalPartnerPts)

    // Rotation harmony
    const sustainedCount = (ma.hasQuickswap ? 0 : 1) + (mb.hasQuickswap ? 0 : 1) + (mc.hasQuickswap ? 0 : 1)
    const rotVal =
      sustainedCount === 1
        ? 95
        : sustainedCount === 0
          ? 88
          : sustainedCount === 2
            ? 55
            : 35

    // Sonata / build set synergy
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

    // Boss weakness & elemental RES match (mirrors scoreBossMatch exactly)
    let bossVal = 50
    if (hasBoss) {
      const anyDpsRes =
        (ma.hasMainDps && ma.bossResMatches > 0) ||
        (mb.hasMainDps && mb.bossResMatches > 0) ||
        (mc.hasMainDps && mc.bossResMatches > 0)
      const anyOtherRes =
        ma.bossResMatches > 0 || mb.bossResMatches > 0 || mc.bossResMatches > 0

      if (hasExplicitWeak || hasExplicitRes) {
        bossVal = hasExplicitWeak
          ? Math.min(100, 30 + (ma.bossWeaknessMatches + mb.bossWeaknessMatches + mc.bossWeaknessMatches) * 35)
          : 50
        if (hasExplicitRes) {
          if (anyDpsRes) bossVal = Math.max(0, bossVal - 35)
          else if (anyOtherRes) bossVal = Math.max(0, bossVal - 10)
        }
      } else if (hasInferredElementRes) {
        bossVal = anyDpsRes ? 15 : anyOtherRes ? 40 : 75
      }
    }

    const total =
      (roleVal * wRole +
        buffVal * wBuff +
        metaVal * wMeta +
        rotVal * wRot +
        sonataContribution +
        bossVal * wBoss) /
      denom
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
    dirSpecific,
    dirGeneric,
    symSpecific,
    symGeneric,
    partnerPts,
    hasBoss,
    scoreTriple,
    getTieBreakerTuple,
    partitionBuckets,
  }
}
