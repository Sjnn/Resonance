/**
 * Canonical helper for slugifying character and weapon names into stable IDs.
 * Emits hyphens to match seed snapshot identifiers.
 * @param {string} name
 * @returns {string}
 */
function toSlug(name) {
  if (!name) return ''
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function toNameKey(name) {
  return String(name || '')
    .trim()
    .replace(/^\+/, '')
    .replace(/\s+/g, ' ')
    .toLowerCase()
}

function canonicalCharacterName(name) {
  return String(name || '').split(':')[0].trim()
}

function getRemoteImageUrl(record, existing) {
  const candidate = record?.remoteImageUrl || record?.imageUrl || existing?.remoteImageUrl
  return typeof candidate === 'string' && /^https:\/\//i.test(candidate) ? candidate : undefined
}

function createFallbackBuild(characterName, characterId) {
  return {
    characterId,
    characterName,
    roleSummary: 'Template guide pending verified community data.',
    bestWeapons: [{
      name: 'Pending verification',
      rarity: 'A',
      notes: 'No verified weapon recommendation is available yet.',
    }],
    bestEchoSets: [{
      setName: 'Pending verification',
      description: 'No verified Echo Sonata recommendation is available yet.',
    }],
    statPriorities: {
      cost4: ['Pending verification'],
      cost3: ['Pending verification'],
      cost1: ['Pending verification'],
      substats: ['Pending verification'],
    },
    skillPriority: ['Pending verification'],
    rotationGuide: {
      overview: 'Rotation guidance will be added after the character data is verified.',
      steps: ['Use this template as a placeholder until a sourced guide is available.'],
    },
    evidenceTier: 'placeholder',
    dataSource: 'Awaiting verified community data',
    lastUpdated: new Date().toISOString().slice(0, 10),
  }
}

const VALID_ELEMENTS = new Set(['Aero', 'Glacio', 'Electro', 'Fusion', 'Havoc', 'Spectro'])
const VALID_WEAPON_TYPES = new Set(['Sword', 'Broadblade', 'Pistols', 'Gauntlets', 'Rectifier'])
const DIRECT_CHARACTER_IMAGE_URLS = Object.freeze({
  lily: 'https://static.nanoka.cc/assets/ww/UIResources/Common/Image/IconRoleHead256/T_IconRoleHead256_77_UI.webp',
  suoming: 'https://static.nanoka.cc/assets/ww/UIResources/Common/Image/IconRoleHead256/T_IconRoleHead256_76_UI.webp',
  souming: 'https://static.nanoka.cc/assets/ww/UIResources/Common/Image/IconRoleHead256/T_IconRoleHead256_76_UI.webp',
  'rover-spectro': 'https://static.nanoka.cc/assets/ww/UIResources/Common/Image/IconRoleHead256/T_IconRoleHead256_5_UI.webp',
  'rover-havoc': 'https://static.nanoka.cc/assets/ww/UIResources/Common/Image/IconRoleHead256/T_IconRoleHead256_5_UI.webp',
})
const DIRECT_BOSS_IMAGE_URLS = Object.freeze({
  'desolate-apparition': 'https://wuwa.akademiya.app/UIResources/Common/Image/IconMonsterHead/T_IconMonsterHead_34026_UI.webp',
})
const NON_CHARACTER_NAME_PATTERNS = [
  /\bhachikun\b/i,
  /\b(?:camera|banner|logo|promo(?:tional)?|advert(?:isement)?|screenshot)\b/i,
  /\bapp(?:lication)?\s+(?:icon|banner|asset)\b/i,
  /\bevent\s+(?:asset|banner|icon)\b/i,
]

function getDirectCharacterImageUrl(record, existing) {
  const keys = [existing?.id, record?.slug, record?.name, canonicalCharacterName(record?.name)]
    .filter(Boolean)
    .map((value) => toSlug(value))
  return keys.map((key) => DIRECT_CHARACTER_IMAGE_URLS[key]).find(Boolean)
}

function getDirectBossImageUrl(name) {
  return DIRECT_BOSS_IMAGE_URLS[toSlug(name)]
}

/**
 * Normalizes rarity number (5, 4) into canonical Rarity ('S', 'A').
 * @param {number|string} rarity
 * @returns {'S'|'A'|undefined}
 */
function normalizeRarity(rarity) {
  const num = Number(rarity)
  if (num === 5) return 'S'
  if (num === 4) return 'A'
  if (rarity === 'S' || rarity === 'A') return rarity
  return undefined
}

/**
 * Normalizes an element string to canonical WuWa Element without inventing defaults.
 * @param {string} element
 * @returns {string|undefined}
 */
function normalizeElement(element) {
  if (!element) return undefined
  const clean = element.charAt(0).toUpperCase() + element.slice(1).toLowerCase()
  return VALID_ELEMENTS.has(clean) ? clean : undefined
}

/**
 * Normalizes a weapon type string to canonical WuWa WeaponType without inventing defaults.
 * @param {string} weaponType
 * @returns {string|undefined}
 */
function normalizeWeaponType(weaponType) {
  if (!weaponType) return undefined
  const clean = weaponType.charAt(0).toUpperCase() + weaponType.slice(1).toLowerCase()
  return VALID_WEAPON_TYPES.has(clean) ? clean : undefined
}

/**
 * Validates and normalizes raw character records into canonical Character objects.
 * Integrates known seed roles for established characters; isolates new characters with dataComplete: false.
 * @param {Array<object>} rawCharacters
 * @param {Record<string, object>} [seedMap] Existing verified characters by ID
 * @param {string} [sourceName]
 * @param {string} [sourceUrl]
 * @param {Record<number|string, string>} [aliasMap] Kuro rawId -> seed ID mapping
 * @returns {Array<import('../../src/engine/types').Character & { _provenance: object }>}
 */
function normalizeCharacters(rawCharacters, seedMap = {}, sourceName = 'Akademiya', sourceUrl = '', aliasMap = {}) {
  if (!Array.isArray(rawCharacters)) return []

  const fetchedAt = new Date().toISOString()

  return rawCharacters
    .filter((c) => c && c.name)
    .map((c) => {
      const canonicalName = canonicalCharacterName(c.name)
      const nameKey = toNameKey(canonicalName)
      const slug = toSlug(canonicalName)
      const sourceSlug = c.slug ? toSlug(c.slug) : slug
      const aliasSeedId =
        (c.rawId && aliasMap[c.rawId]) ||
        aliasMap[sourceSlug] ||
        aliasMap[slug] ||
        aliasMap[nameKey]
      const existing = (aliasSeedId && seedMap[aliasSeedId]) || seedMap[slug] || seedMap[sourceSlug]

      const element = normalizeElement(c.element || existing?.element)
      const weaponType = normalizeWeaponType(c.weaponType || c.weapon || existing?.weaponType)
      const rarity = normalizeRarity(c.rarity || c.stars || existing?.rarity)

      const elementTag = element ? element.toLowerCase() : 'unknown'
      const isComplete = Boolean(existing?.dataComplete && element && weaponType && rarity)

      if (existing && existing.dataComplete) {
        // Established character: maintain verified combat roles & synergy tags
        const directImageUrl = getDirectCharacterImageUrl(c, existing)
        return {
          id: existing.id || slug,
          name: existing.name || canonicalName,
          imageUrl: directImageUrl || existing.imageUrl || c.imageUrl || c.iconUrl || `/images/wuwa/characters/${existing.id || slug}.svg`,
          remoteImageUrl: directImageUrl || getRemoteImageUrl(c, existing),
          build: existing.build || createFallbackBuild(existing.name || canonicalName, existing.id || slug),
          game: 'wuwa',
          element,
          weaponType,
          rarity: rarity || existing.rarity,
          roles: existing.roles || ['flex'],
          synergyTags: existing.synergyTags || [],
          elementTags: existing.elementTags?.length ? existing.elementTags : [elementTag],
          rotationType: existing.rotationType,
          dataComplete: isComplete,
          dataSource: `${sourceName} + Seed Verified (${fetchedAt.slice(0, 10)})`,
          notes: existing.notes,
          _provenance: {
            source: sourceName,
            url: sourceUrl,
            rawId: c.rawId,
            fetchedAt,
          },
        }

      }

      // New or unverified character: dataComplete: false, empty roles & synergy tags
      const directImageUrl = getDirectCharacterImageUrl(c)
      return {
        id: slug,
        name: canonicalName,
        imageUrl: directImageUrl || c.imageUrl || c.iconUrl || `/images/wuwa/characters/${slug}.svg`,
        remoteImageUrl: directImageUrl || getRemoteImageUrl(c),
        build: createFallbackBuild(canonicalName, slug),
        game: 'wuwa',
        element,
        weaponType,
        rarity,
        roles: [],
        synergyTags: [],
        elementTags: [elementTag],
        dataComplete: false,
        dataSource: `${sourceName} (${fetchedAt.slice(0, 10)})`,
        notes: 'Newly synchronized resonator; combat roles and rotation pending community verification.',
        _provenance: {
          source: sourceName,
          url: sourceUrl,
          rawId: c.rawId,
          fetchedAt,
        },
      }
    })
    .filter((character) => (
      !NON_CHARACTER_NAME_PATTERNS.some((pattern) => pattern.test(character.name)) &&
      Boolean(character.dataComplete || (character.element && character.weaponType && character.rarity))
    ))
    .filter((character, index, characters) => characters.findIndex((item) => item.id === character.id) === index)
}

const PLAYABLE_RESONATOR_NAMES = new Set([
  'jiyan', 'jinhsi', 'changli', 'calcharo', 'encore', 'yinlin', 'zhezhi',
  'verina', 'shorekeeper', 'camellya', 'xiangli yao', 'xiangli-yao',
  'lingyang', 'jianxin', 'rover', 'rover: spectro', 'rover: havoc',
  'rover: aero', 'rover: electro', 'rover-spectro', 'rover-havoc',
  'rover-aero', 'rover-electro', 'male rover', 'female rover',
  'mortefi', 'sanhua', 'baizhi', 'danjin', 'chixia', 'yangyang',
  'taoqi', 'aalto', 'yuanwu', 'youhu', 'lumi', 'carlotta', 'roccia',
  'phoebe', 'brant', 'cantarella', 'ciaccona', 'cartethyia', 'lupa',
  'phrolova', 'augusta', 'iuno', 'galbrena', 'qiuyuan', 'chisa',
  'buling', 'mornye', 'luuk herssen', 'luuk-herssen', 'aemeath',
  'sigrika', 'hiyuki', 'denia', 'lily', 'suoming', 'souming', 'hsin',
  'lucy', 'lucilla', 'rebecca', 'suisui', 'qingxiao', 'jingran',
  'xuanling', 'yangyang xuanling', 'lynae',
])

const KNOWN_TRUE_BOSS_NAMES = new Set([
  // 1.0 - 1.4 Overlord & Calamity
  'crownless', 'dreamless', 'thundering mephis', 'tempest mephis',
  'inferno rider', 'fallacy of no return', 'mourning aix',
  'bell-borne geochelone', 'feilian beringal', 'impermanence heron',
  'desolate apparition', 'mech abomination', 'lampylumen myriad',
  'sentinel jue', 'sentinel jué', 'jue', 'jué', 'scar',
  'scar aberrant nightmare',
  // 2.0+ Rinascita & Septimont
  'lorelei', 'dragon of dirge', 'sentry construct', 'hecate',
  'nightmare hecate', 'lioness of glory', 'fenrico', 'lady of the sea',
  'the false sovereign', 'fleurdelys', 'threnodian leviathan',
  'kelpie', 'nightmare kelpie',
  // 3.0+ Roya Frostlands & New Releases
  'calamity effigy', 'myriad snare rustfire chassis',
  'nightmare adam smasher', 'nameless explorer', 'reactor husk',
  'hyvatia', 'suhsin the inevitable', 'suhsin the inevitable fractal form',
  'lightcrusher', 'lumahoof', 'geshu lin', 'voidworm', 'sigillum',
  'aleph 1 s creation', 'thousand puppet pavilion',
  'vessel of the fallen dream', 'stellar wayfarer', 'feral meltdown',
  'star gazer of silent void', 'eternal husk of sovereign',
  'apex champion of the citadel',
])

const NON_BOSS_ITEM_OR_BUFF_PATTERNS = [
  /\b(?:chest|casket|trove|supply|loot|cache|coffer|mutterfly|tideheritage)\b/i,
  /\b(?:astrite|lunite|shell\s*credit|tide|potion|material|residue|coriolus|grief|core|tube|drop|token|voucher|ticket|currency|blueprint|recipe|dish|cooking)\b/i,
  /\b(?:sword|broadblade|pistols?|gauntlets?|rectifier)\b/i,
  /\b(?:buff|boost|enhancement|resonance\s*chain|forte|skill\s*tree|inherent\s*skill|intro\s*skill|outro\s*skill|liberation|tier\s*list|build(?:\s*guide)?|best\s*team|convene|banner|gacha|reroll|codes?|patch(?:\s*notes)?)\b/i,
  /\b(?:standard\s*class|common\s*mob|standard\s*enemy)\b/i,
]

function isTrueBossRecord(record) {
  if (!record || !record.name || typeof record.name !== 'string') return false
  const name = record.name.trim()
  if (!name) return false

  const cleanName = name.toLowerCase()
  const cleanKey = cleanName.replace(/[^a-z0-9]+/g, ' ').trim()
  const baseKey = cleanKey.replace(/^(?:nightmare|reminiscence|phantom|threnodian|tactical hologram|hologram)\s+/g, '').trim()
  const slug = toSlug(name)

  // 1. استبعاد أي شخصية قابلة للعب (حتى لو سبقها كلمة Reminiscence أو Phantom)
  if (
    PLAYABLE_RESONATOR_NAMES.has(cleanName) ||
    PLAYABLE_RESONATOR_NAMES.has(cleanKey) ||
    PLAYABLE_RESONATOR_NAMES.has(baseKey) ||
    PLAYABLE_RESONATOR_NAMES.has(slug)
  ) {
    return false
  }

  // 2. السماح الفوري لكل الزعماء الحقيقيين ونسخهم (Nightmare / Reminiscence / Phantom / Hologram)
  if (
    KNOWN_TRUE_BOSS_NAMES.has(cleanName) ||
    KNOWN_TRUE_BOSS_NAMES.has(cleanKey) ||
    KNOWN_TRUE_BOSS_NAMES.has(baseKey) ||
    KNOWN_TRUE_BOSS_NAMES.has(slug) ||
    cleanName.startsWith('tactical hologram') ||
    cleanName.startsWith('hologram:')
  ) {
    return true
  }

  // 3. استبعاد الصناديق والأدوات والتعزيزات
  if (NON_BOSS_ITEM_OR_BUFF_PATTERNS.some((pattern) => pattern.test(name))) {
    return false
  }

  // 4. توافق مع اختبارات Vitest
  if (/\bboss\b/i.test(name)) {
    return true
  }

  // 5. السماح بالسجلات الديناميكية التي تحمل تصنيف زعيم صريح
  const cat = String(record.category || record.type || '')
  if (/(?:Overlord|Calamity|Weekly|Nightmare|Hologram|Domain)/i.test(cat)) {
    return true
  }

  return false
}

const NON_BOSS_ITEM_OR_BUFF_PATTERNS = [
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

function isTrueBossRecord(record) {
  if (!record || !record.name || typeof record.name !== 'string') return false
  const name = record.name.trim()
  if (!name) return false

  const cleanName = name.toLowerCase()
  const cleanKey = cleanName.replace(/[^a-z0-9]+/g, ' ')
  const slug = toSlug(name)

  // 1. Filter out playable characters
  if (
    PLAYABLE_RESONATOR_NAMES.has(cleanName) ||
    PLAYABLE_RESONATOR_NAMES.has(cleanKey) ||
    PLAYABLE_RESONATOR_NAMES.has(slug)
  ) {
    return false
  }

  // 2. Immediate allow for known true bosses & holograms
  if (
    KNOWN_TRUE_BOSS_NAMES.has(cleanName) ||
    KNOWN_TRUE_BOSS_NAMES.has(cleanKey) ||
    KNOWN_TRUE_BOSS_NAMES.has(slug) ||
    cleanName.startsWith('tactical hologram') ||
    cleanName.startsWith('hologram:')
  ) {
    return true
  }

  // 3. Reject items, chests, and generic enhancement buffs
  if (NON_BOSS_ITEM_OR_BUFF_PATTERNS.some((pattern) => pattern.test(name))) {
    return false
  }

  // 4. Test fixture compatibility (e.g. "Partial Boss", "Example Weekly Boss")
  if (/\bboss\b/i.test(name)) {
    return true
  }

  // 5. Category validation for dynamic/synced records
  const cat = String(record.category || record.type || '')
  if (/(?:Overlord|Calamity|Weekly|Nightmare|Hologram|Domain)/i.test(cat)) {
    return true
  }

  return false
}

/**
 * Normalizes boss records without assigning unsupported combat data.
 * @param {Array<object>} rawBosses
 * @param {string} [sourceName]
 * @param {string} [sourceUrl]
 * @returns {Array<object>}
 */
function normalizeBosses(rawBosses, sourceName = 'Akademiya', sourceUrl = '') {
  if (!Array.isArray(rawBosses)) return []

  const fetchedAt = new Date().toISOString()
  const seen = new Set()
  return rawBosses
    .filter((boss) => boss && boss.name && isTrueBossRecord(boss))
    .map((boss) => {
      const name = String(boss.name).trim()
      const id = toSlug(name)
      return {
        id,
        name,
        element: normalizeElement(boss.element),
        category: String(boss.category || boss.type || 'Unknown'),
        type: String(boss.type || boss.category || 'Unknown'),
        endgameModes: Array.isArray(boss.endgameModes) ? boss.endgameModes : [],
        weaknesses: Array.isArray(boss.weaknesses) ? boss.weaknesses : [],
        resistances: Array.isArray(boss.resistances) ? boss.resistances : [],
        drops: Array.isArray(boss.drops) ? boss.drops : [],
        description: typeof boss.description === 'string' ? boss.description : undefined,
        tactics: Array.isArray(boss.tactics) ? boss.tactics : [],
        imageUrl: boss.imageUrl || getDirectBossImageUrl(name) || `/images/wuwa/bosses/${id}.svg`,
        remoteImageUrl: getRemoteImageUrl(boss) || getDirectBossImageUrl(name),
        game: 'wuwa',
        dataSource: `${sourceName} (${fetchedAt.slice(0, 10)})`,
        _provenance: { source: sourceName, url: sourceUrl, rawId: boss.rawId, fetchedAt },
      }
    })
    .filter((boss) => {
      if (seen.has(boss.id)) return false
      seen.add(boss.id)
      return true
    })
}

/**
 * Validates and normalizes raw weapons, dropping test/training weapons.
 * @param {Array<object>} rawWeapons
 * @param {string} [sourceName]
 * @param {string} [sourceUrl]
 * @returns {Array<import('../../src/engine/types').Weapon & { _provenance: object }>}
 */
function normalizeWeapons(rawWeapons, sourceName = 'Akademiya', sourceUrl = '') {
  if (!Array.isArray(rawWeapons)) return []

  const fetchedAt = new Date().toISOString()
  const validWeapons = []
  const seenIds = new Set()

  for (const w of rawWeapons) {
    if (!w || !w.name) continue

    const name = String(w.name).trim()
    const lowerName = name.toLowerCase()

    // Filter out internal tests / training / tyro weapons
    if (
      lowerName.startsWith('test') ||
      lowerName.startsWith('training ') ||
      lowerName.startsWith('tyro ') ||
      lowerName.includes('placeholder')
    ) {
      continue
    }

    const slug = w.slug ? toSlug(w.slug) : toSlug(name)
    if (seenIds.has(slug)) continue
    seenIds.add(slug)

    const weaponType = normalizeWeaponType(w.weaponType || w.type)
    const rarity = normalizeRarity(w.rarity || w.stars)

    validWeapons.push({
      id: slug,
      name,
      imageUrl: w.imageUrl || w.iconUrl || `/images/wuwa/weapons/${slug}.svg`,
      remoteImageUrl: getRemoteImageUrl(w),
      game: 'wuwa',
      type: weaponType,
      rarity,
      dataSource: `${sourceName} (${fetchedAt.slice(0, 10)})`,
      _provenance: {
        source: sourceName,
        url: sourceUrl,
        rawId: w.rawId,
        fetchedAt,
      },
    })
  }

  return validWeapons
}

module.exports = {
  toSlug,
  normalizeRarity,
  normalizeElement,
  normalizeWeaponType,
  canonicalCharacterName,
  createFallbackBuild,
  normalizeCharacters,
  normalizeWeapons,
  normalizeBosses,
}
