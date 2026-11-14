const fs = require('fs')
const path = require('path')

function isUsableImageUrl(imageUrl) {
  if (typeof imageUrl !== 'string' || !imageUrl.trim()) return false
  if (/^(?:resonance-asset|https):\/\//i.test(imageUrl)) return true
  if (!imageUrl.startsWith('/images/')) return false

  const relativePath = imageUrl.slice(1)
  const roots = [
    path.join(process.cwd(), 'public'),
    path.resolve(__dirname, '../../public'),
    path.join(process.cwd(), 'dist'),
  ]
  return roots.some((root) => fs.existsSync(path.join(root, relativePath)))
}

function preserveImageUrl(existingUrl, incomingUrl) {
  if (isUsableImageUrl(existingUrl)) return existingUrl
  return isUsableImageUrl(incomingUrl) ? incomingUrl : existingUrl
}

function preserveRemoteImageUrl(existingUrl, incomingUrl) {
  if (typeof existingUrl === 'string' && /^https:\/\//i.test(existingUrl)) return existingUrl
  return typeof incomingUrl === 'string' && /^https:\/\//i.test(incomingUrl) ? incomingUrl : existingUrl
}

/**
 * Merge Engine implementing explicit source priority and conflict logging.
 * Priority:
 * 1. Primary: WuWa Akademiya (richest schema, official game IDs)
 * 2. Secondary: ArabWuWa (weapon stat curves, secondary confirmation)
 * 3. Reference: wuwa-ids (canonical game ID directory)
 */
function mergeDatasets({
  akademiyaCharacters = [],
  arabwuwaCharacters = [],
  game8Characters = [],
  akademiyaWeapons = [],
  arabwuwaWeapons = [],
  game8Weapons = [],
  akademiyaBosses = [],
  game8Bosses = [],
  wuwaIdsCharacters = [],
  _wuwaIdsWeapons = [],
  seedMap = {},
  seedWeapons = [],
  previousWeapons = [],
  seedBosses = [],
  previousBosses = [],
  seedEchoes = [],
  previousEchoes = [],
}) {
  const conflicts = []
  const timestamp = new Date().toISOString()

  // 1. Merge Characters
  const charMap = new Map()

  // Populate from primary: Akademiya
  for (const char of akademiyaCharacters) {
    charMap.set(char.id, { ...char })
  }

  // Corroborate and merge with ArabWuWa
  for (const arabChar of arabwuwaCharacters) {
    const existing = charMap.get(arabChar.id)
    if (!existing) {
      // New character only in ArabWuWa
      charMap.set(arabChar.id, { ...arabChar })
    } else {
      // Check for factual conflicts
      if (existing.element !== arabChar.element) {
        conflicts.push({
          entityType: 'character',
          entityId: existing.id,
          entityName: existing.name,
          field: 'element',
          source1: { name: 'Akademiya', value: existing.element },
          source2: { name: 'ArabWuWa', value: arabChar.element },
          resolvedTo: existing.element,
          rule: 'PRIORITY_PRIMARY_WINS',
          timestamp,
        })
      }

      if (existing.weaponType !== arabChar.weaponType) {
        conflicts.push({
          entityType: 'character',
          entityId: existing.id,
          entityName: existing.name,
          field: 'weaponType',
          source1: { name: 'Akademiya', value: existing.weaponType },
          source2: { name: 'ArabWuWa', value: arabChar.weaponType },
          resolvedTo: existing.weaponType,
          rule: 'PRIORITY_PRIMARY_WINS',
          timestamp,
        })
      }
      existing.imageUrl = preserveImageUrl(existing.imageUrl, arabChar.imageUrl)
      existing.remoteImageUrl = preserveRemoteImageUrl(existing.remoteImageUrl, arabChar.remoteImageUrl || arabChar.imageUrl)

      if (existing.rarity && arabChar.rarity && existing.rarity !== arabChar.rarity) {
        conflicts.push({
          entityType: 'character',
          entityId: existing.id,
          entityName: existing.name,
          field: 'rarity',
          source1: { name: 'Akademiya', value: existing.rarity },
          source2: { name: 'ArabWuWa', value: arabChar.rarity },
          resolvedTo: existing.rarity,
          rule: 'PRIORITY_PRIMARY_WINS',
          timestamp,
        })
      }
    }
  }

  for (const game8Char of game8Characters) {
    const existing = charMap.get(game8Char.id)
    if (!existing) {
      charMap.set(game8Char.id, { ...game8Char })
    } else {
      if (existing.element && game8Char.element && existing.element !== game8Char.element) {
        conflicts.push({
          entityType: 'character',
          entityId: existing.id,
          entityName: existing.name,
          field: 'element',
          source1: { name: 'Primary', value: existing.element },
          source2: { name: 'Game8', value: game8Char.element },
          resolvedTo: existing.element,
          rule: 'PRIORITY_PRIMARY_WINS',
          timestamp,
        })
      }
      existing.imageUrl = preserveImageUrl(existing.imageUrl, game8Char.imageUrl)
      existing.remoteImageUrl = preserveRemoteImageUrl(existing.remoteImageUrl, game8Char.remoteImageUrl || game8Char.imageUrl)
    }
  }

  // Use the live Kuro ID table as a completeness reference when a detail
  // source omits a recently released resonator.
  for (const reference of wuwaIdsCharacters) {
    if (!reference?.name) continue
    const referenceName = String(reference.name).trim().replace(/^\+/, '')
    const canonicalName = referenceName.split(':')[0].trim()
    const canonicalKey = canonicalName.toLowerCase().replace(/\s+/g, ' ')
    const matchingSeed = Object.values(seedMap).find(
      (seed) => String(seed?.name || '').trim().replace(/^\+/, '').toLowerCase().replace(/\s+/g, ' ') === canonicalKey
    )
    const existingCanonical = Array.from(charMap.values()).find(
      (character) => String(character.name || '').trim().toLowerCase().replace(/\s+/g, ' ') === canonicalKey
    )
    if (existingCanonical || (canonicalName !== referenceName && charMap.has(canonicalName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')))) {
      continue
    }

    const imageUrl = reference.imageUrl || matchingSeed?.imageUrl
    if (!imageUrl) continue

    const id = (matchingSeed?.id || canonicalName)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
    if (!id || charMap.has(id)) continue
    charMap.set(id, {
      id,
      name: matchingSeed?.name || canonicalName,
      imageUrl,
      remoteImageUrl: /^https:\/\//i.test(imageUrl) ? imageUrl : undefined,
      game: 'wuwa',
      dataComplete: false,
      roles: [],
      synergyTags: [],
      elementTags: ['unknown'],
      _provenance: { source: 'yuhkix/wuwa-ids', rawId: reference.rawId },
    })
  }

  // Corroborate with wuwa-ids reference
  const idMap = new Map(wuwaIdsCharacters.map((c) => [c.rawId, c.name]))
  const nameMap = new Map(wuwaIdsCharacters.map((c) => [c.name.toLowerCase(), c.name]))

  for (const [id, char] of charMap.entries()) {
    const rawId = char._provenance?.rawId
    const canonicalName = (rawId && idMap.get(rawId)) || nameMap.get(char.name.toLowerCase())

    if (canonicalName && canonicalName !== char.name) {
      conflicts.push({
        entityType: 'character',
        entityId: id,
        entityName: char.name,
        field: 'name',
        source1: { name: char._provenance?.source || 'Source', value: char.name },
        source2: { name: 'wuwa-ids', value: canonicalName },
        resolvedTo: char.name,
        rule: 'PRESERVE_ACTIVE_LOCALIZED_NAME',
        timestamp,
      })
    }
  }

  // 2. Merge Weapons
  const weaponMap = new Map()

  // Populate from Primary: Akademiya
  for (const weapon of akademiyaWeapons) {
    weaponMap.set(weapon.id, { ...weapon })
  }

  // Corroborate and merge with ArabWuWa
  for (const arabWeapon of arabwuwaWeapons) {
    const existing = weaponMap.get(arabWeapon.id)
    if (!existing) {
      weaponMap.set(arabWeapon.id, { ...arabWeapon })
    } else {
      // Enrich existing weapon with ArabWuWa stat curves and buffs
      if (arabWeapon.stats && Object.keys(arabWeapon.stats).length > 0) {
        existing.stats = arabWeapon.stats
      }

      if (Array.isArray(arabWeapon.buffs) && arabWeapon.buffs.length > 0) {
        existing.buffs = arabWeapon.buffs
      }

      if (existing.type !== arabWeapon.type) {
        conflicts.push({
          entityType: 'weapon',
          entityId: existing.id,
          entityName: existing.name,
          field: 'type',
          source1: { name: 'Akademiya', value: existing.type },
          source2: { name: 'ArabWuWa', value: arabWeapon.type },
          resolvedTo: existing.type,
          rule: 'PRIORITY_PRIMARY_WINS',
          timestamp,
        })
      }
      if (existing.rarity && arabWeapon.rarity && existing.rarity !== arabWeapon.rarity) {
        conflicts.push({
          entityType: 'weapon',
          entityId: existing.id,
          entityName: existing.name,
          field: 'rarity',
          source1: { name: 'Akademiya', value: existing.rarity },
          source2: { name: 'ArabWuWa', value: arabWeapon.rarity },
          resolvedTo: existing.rarity,
          rule: 'PRIORITY_PRIMARY_WINS',
          timestamp,
        })
      }
      existing.imageUrl = preserveImageUrl(existing.imageUrl, arabWeapon.imageUrl)
      existing.remoteImageUrl = preserveRemoteImageUrl(existing.remoteImageUrl, arabWeapon.remoteImageUrl || arabWeapon.imageUrl)
    }
  }

  for (const game8Weapon of game8Weapons) {
    const existing = weaponMap.get(game8Weapon.id)
    if (!existing) {
      weaponMap.set(game8Weapon.id, { ...game8Weapon })
    } else {
      if (existing.type && game8Weapon.type && existing.type !== game8Weapon.type) {
        conflicts.push({
          entityType: 'weapon',
          entityId: existing.id,
          entityName: existing.name,
          field: 'type',
          source1: { name: 'Primary', value: existing.type },
          source2: { name: 'Game8', value: game8Weapon.type },
          resolvedTo: existing.type,
          rule: 'PRIORITY_PRIMARY_WINS',
          timestamp,
        })
      }
      existing.imageUrl = preserveImageUrl(existing.imageUrl, game8Weapon.imageUrl)
      existing.remoteImageUrl = preserveRemoteImageUrl(existing.remoteImageUrl, game8Weapon.remoteImageUrl || game8Weapon.imageUrl)
    }
  }

  const bossMap = new Map()
  for (const boss of [...akademiyaBosses, ...game8Bosses]) {
    const existing = bossMap.get(boss.id)
    bossMap.set(
      boss.id,
      existing
        ? {
          ...boss,
          ...existing,
          imageUrl: preserveImageUrl(existing.imageUrl, boss.imageUrl),
          remoteImageUrl: preserveRemoteImageUrl(existing.remoteImageUrl, boss.remoteImageUrl || boss.imageUrl),
        }
        : { ...boss }
    )
  }

  const carryForward = (current, previous, seed) => {
    if (current.length > 0) return current
    if (previous.length > 0) return previous
    return seed
  }

  return {
    characters: Array.from(charMap.values()),
    weapons: carryForward(Array.from(weaponMap.values()), previousWeapons, seedWeapons),
    echoes: carryForward([], previousEchoes, seedEchoes),
    bosses: carryForward(Array.from(bossMap.values()), previousBosses, seedBosses),
    conflicts,
  }
}

module.exports = {
  mergeDatasets,
}
