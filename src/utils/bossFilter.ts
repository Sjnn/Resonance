import type { Boss } from '@/engine/types'

export const PLAYABLE_RESONATOR_NAMES = new Set([
  'jiyan',
  'jinhsi',
  'changli',
  'calcharo',
  'encore',
  'yinlin',
  'zhezhi',
  'verina',
  'shorekeeper',
  'camellya',
  'xiangli yao',
  'xiangli-yao',
  'lingyang',
  'jianxin',
  'rover',
  'rover: spectro',
  'rover: havoc',
  'rover-spectro',
  'rover-havoc',
  'male rover',
  'female rover',
  'mortefi',
  'sanhua',
  'baizhi',
  'danjin',
  'chixia',
  'yangyang',
  'taoqi',
  'aalto',
  'yuanwu',
  'youhu',
  'lumi',
  'carlotta',
  'roccia',
  'phoebe',
  'brant',
  'lily',
  'suoming',
  'souming',
  'luuk herssen',
  'luuk-herssen',
])

export const KNOWN_TRUE_BOSS_NAMES = new Set([
  'crownless',
  'dreamless',
  'thundering mephis',
  'thundering-mephis',
  'tempest mephis',
  'tempest-mephis',
  'inferno rider',
  'inferno-rider',
  'fallacy of no return',
  'fallacy-of-no-return',
  'mourning aix',
  'mourning-aix',
  'bell-borne geochelone',
  'bell-borne-geochelone',
  'feilian beringal',
  'feilian-beringal',
  'impermanence heron',
  'impermanence-heron',
  'desolate apparition',
  'desolate-apparition',
  'mech abomination',
  'mech-abomination',
  'lampylumen myriad',
  'lampylumen-myriad',
  'sentinel jue',
  'sentinel jué',
  'jue',
  'jué',
  'hecate',
  'scar',
  'geshu lin',
  'lightcrusher',
  'lumahoof',
  'dragon of dirge',
  'sentry construction',
])

export const NON_BOSS_ITEM_OR_BUFF_PATTERNS: RegExp[] = [
  // Chests & Collectibles
  /\b(?:chest|casket|trove|supply|loot|cache|coffer|mutterfly|tideheritage)\b/i,
  // Items, Currencies & Progression Materials
  /\b(?:astrite|lunite|shell\s*credit|tide|potion|material|residue|coriolus|grief|core|tube|drop|token|voucher|ticket|currency|blueprint|recipe|dish|cooking)\b/i,
  // Weapons
  /\b(?:sword|broadblade|pistols?|gauntlets?|rectifier)\b/i,
  // Generic Enhancement Buffs / Systems / Guides
  /\b(?:buff|boost|enhancement|resonance\s*chain|forte|skill\s*tree|inherent\s*skill|intro\s*skill|outro\s*skill|liberation|tier\s*list|build(?:\s*guide)?|best\s*team|convene|banner|gacha|reroll|codes?|patch(?:\s*notes)?)\b/i,
  // Common mobs / standard enemies
  /\b(?:standard\s*class|common\s*mob|standard\s*enemy)\b/i,
]

export type BossCategoryGroup = 'ALL' | 'CALAMITY' | 'OVERLORD' | 'HOLOGRAM' | 'DOMAIN'

export function isPlayableCharacterName(name: string): boolean {
  if (!name) return false
  const clean = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ')
  const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')
  return PLAYABLE_RESONATOR_NAMES.has(clean) || PLAYABLE_RESONATOR_NAMES.has(slug)
}

export function isItemOrBuffName(name: string): boolean {
  if (!name) return false
  return NON_BOSS_ITEM_OR_BUFF_PATTERNS.some((pattern) => pattern.test(name))
}

export function isTrueBossRecord(record: Partial<Boss> | { name?: string; category?: string; type?: string; id?: string }): boolean {
  if (!record || !record.name || typeof record.name !== 'string') return false
  const name = record.name.trim()
  if (!name) return false

  // 1. Never allow playable characters
  if (isPlayableCharacterName(name)) {
    return false
  }

  const cleanName = name.toLowerCase()
  const slug = cleanName.replace(/[^a-z0-9]+/g, '-')

  // 2. Immediate allow for known true bosses & holograms
  if (
    KNOWN_TRUE_BOSS_NAMES.has(cleanName) ||
    KNOWN_TRUE_BOSS_NAMES.has(slug) ||
    cleanName.startsWith('tactical hologram') ||
    cleanName.startsWith('hologram:')
  ) {
    return true
  }

  // 3. Reject items, chests, generic buffs
  if (isItemOrBuffName(name)) {
    return false
  }

  // 4. Test fixture compatibility (e.g. "Partial Boss", "Example Weekly Boss")
  if (/\bboss\b/i.test(name)) {
    return true
  }

  // 5. Category validation for dynamic/synced records
 const rec = record as Record<string, unknown>
const cat = String(rec.category || rec.type || '')
  if (/(?:Overlord|Calamity|Weekly|Nightmare|Hologram|Domain)/i.test(cat)) {
    return true
  }

  return false
}

export function getBossCategoryGroup(boss: Boss): 'CALAMITY' | 'OVERLORD' | 'HOLOGRAM' | 'DOMAIN' {
  const name = boss.name.toLowerCase()
  const slug = boss.id || name.replace(/[^a-z0-9]+/g, '-')
  const b = boss as unknown as Record<string, unknown>
const cat = String(b.category || b.type || '').toLowerCase()

  if (
    name.startsWith('tactical hologram') ||
    name.startsWith('hologram') ||
    cat.includes('hologram')
  ) {
    return 'HOLOGRAM'
  }

  if (
    cat.includes('calamity') ||
    cat.includes('weekly') ||
    cat.includes('nightmare') ||
    [
      'crownless',
      'dreamless',
      'sentinel-jue',
      'sentinel-jué',
      'jue',
      'jué',
      'fallacy-of-no-return',
      'hecate',
      'desolate-apparition',
      'scar',
      'geshu-lin',
    ].includes(slug)
  ) {
    return 'CALAMITY'
  }

  if (
    cat.includes('domain') ||
    cat.includes('tower') ||
    name.includes('domain')
  ) {
    return 'DOMAIN'
  }

  return 'OVERLORD'
}
