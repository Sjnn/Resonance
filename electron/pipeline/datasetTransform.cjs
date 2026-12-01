const curatedEnrichment = require('./curatedEnrichment.json')

const STANDARD_5_STAR_WEAPONS = new Set([
  'lustrous-razor',
  'emerald-of-genesis',
  'static-mist',
  'abyss-surges',
  'cosmic-ripples',
])

const ELEMENT_WEAKNESS_FALLBACK = {
  Havoc: ['spectro', 'aero'],
  Spectro: ['havoc', 'electro'],
  Fusion: ['glacio', 'aero'],
  Glacio: ['fusion', 'electro'],
  Electro: ['glacio', 'aero'],
  Aero: ['fusion', 'havoc'],
}

const ROLE_LABELS = {
  'main-dps': 'Main DPS',
  'sub-dps': 'Sub-DPS',
  buffer: 'Buffer',
  debuffer: 'Debuffer',
  sustain: 'Sustain',
  flex: 'Flex',
}

function mapRarity(rarity) {
  if (rarity === 5 || rarity === 'S') return 'S'
  if (rarity === 4 || rarity === 'A') return 'A'
  return undefined
}

function getExtFromRemoteUrl(remoteUrl, fallback = '.png') {
  if (!remoteUrl || typeof remoteUrl !== 'string') return fallback
  try {
    const pathname = new URL(remoteUrl).pathname
    const match = pathname.match(/\.(png|webp|jpe?g|gif|svg)$/i)
    return match ? match[0].toLowerCase() : fallback
  } catch {
    return fallback
  }
}

function splitStatList(value, fallback = []) {
  if (Array.isArray(value)) {
    const cleaned = value.map((item) => String(item || '').trim()).filter(Boolean)
    return cleaned.length > 0 ? cleaned : fallback
  }
  if (typeof value !== 'string' || !value.trim()) {
    return fallback
  }
  const parts = value
    .split(/\s*(?:\+|\/)\s*/)
    .map((part) => part.trim())
    .filter(Boolean)
  return parts.length > 0 ? parts : fallback
}

function splitCost4Stats(value, fallback = ['Crit Rate', 'Crit DMG']) {
  if (Array.isArray(value)) return splitStatList(value, fallback)
  if (typeof value !== 'string' || !value.trim()) return fallback
  const parts = value
    .split(/\s*\/\s*/)
    .map((part) => part.trim())
    .filter(Boolean)
  return parts.length > 0 ? parts : fallback
}

function sanitizeMaterialText(value) {
  if (typeof value !== 'string') return ''
  return value.replace(/\\+/g, '').replace(/\s+/g, ' ').trim()
}

function normalizeAscensionMaterials(materials) {
  if (!materials || typeof materials !== 'object') return undefined
  const bossMaterial = sanitizeMaterialText(materials.bossMaterial)
  const specialty = sanitizeMaterialText(materials.specialty)
  const forgeryMaterial = sanitizeMaterialText(materials.forgeryMaterial)
  const weeklyBossMaterial = sanitizeMaterialText(materials.weeklyBossMaterial)
  if (!bossMaterial || !specialty || !forgeryMaterial || !weeklyBossMaterial) {
    return undefined
  }
  return { bossMaterial, specialty, forgeryMaterial, weeklyBossMaterial }
}

function formatRoleSummary(character, build) {
  const curated = curatedEnrichment.builds?.[character.id]?.roleSummary
  if (curated) return curated

  const roleList = Array.isArray(character.roles) && character.roles.length > 0
    ? character.roles
    : build?.role
      ? [build.role]
      : ['flex']
  const roleLabel = roleList.map((r) => ROLE_LABELS[r] || r).join(' / ')
  const rotLabel = character.rotationType ? `, ${character.rotationType} rotation` : ''
  const tagHint = Array.isArray(character.synergyTags) && character.synergyTags.length > 0
    ? ` Focus: ${character.synergyTags.slice(0, 3).join(', ').replace(/-/g, ' ')}.`
    : ''
  return `${character.element} ${roleLabel} (${character.weaponType}${rotLabel}).${tagHint}`
}

/**
 * Transforms a raw resonance-data dataset.json object into Resonance's internal UnifiedDataset shape.
 * @param {object} rawDataset
 * @param {object} [options]
 * @param {string} [options.dataSource]
 * @param {string} [options.lastUpdated]
 * @param {Record<string, Record<string, string>>} [options.bundledImages] Optional map category -> id -> local imageUrl
 * @returns {{ characters: any[], weapons: any[], bosses: any[], echoes: any[], builds: Record<string, any> }}
 */
function transformResonanceDataset(rawDataset, options = {}) {
  const dataSource = options.dataSource || 'Resonance Data (Sjnn/resonance-data)'
  const lastUpdated = (
    options.lastUpdated ||
    rawDataset?.updatedAt ||
    new Date().toISOString()
  ).slice(0, 10)
  const bundledImages = options.bundledImages || {}

  const rawCharacters = Array.isArray(rawDataset?.characters) ? rawDataset.characters : []
  const rawWeapons = Array.isArray(rawDataset?.weapons) ? rawDataset.weapons : []
  const rawBosses = Array.isArray(rawDataset?.bosses) ? rawDataset.bosses : []
  const rawEchoes = Array.isArray(rawDataset?.echoes) ? rawDataset.echoes : []
  const rawBuilds = Array.isArray(rawDataset?.builds) ? rawDataset.builds : []

  const characters = rawCharacters.map((c) => {
    const ext = getExtFromRemoteUrl(c.remoteImageUrl)
    const imageUrl = bundledImages.characters?.[c.id] || `/images/wuwa/characters/${c.id}${ext}`
    const element = c.element
    const record = {
      id: c.id,
      name: c.name,
      imageUrl,
      ...(c.remoteImageUrl ? { remoteImageUrl: c.remoteImageUrl } : {}),
      game: 'wuwa',
      element,
      weaponType: c.weaponType,
      rarity: mapRarity(c.rarity),
      roles: Array.isArray(c.roles) ? c.roles : [],
      synergyTags: Array.isArray(c.synergyTags) ? c.synergyTags : [],
      elementTags: element ? [String(element).toLowerCase()] : [],
      ...(c.rotationType ? { rotationType: c.rotationType } : {}),
      ...(c.stats ? { stats: c.stats } : {}),
      dataComplete: c.dataComplete !== false,
      dataSource,
    }
    return record
  })

  const weapons = rawWeapons.map((w) => {
    const ext = getExtFromRemoteUrl(w.remoteImageUrl)
    const imageUrl = bundledImages.weapons?.[w.id] || `/images/wuwa/weapons/${w.id}${ext}`
    const statParts = []
    if (w.baseAtk !== undefined && w.baseAtk !== null) statParts.push(`Base ATK ${w.baseAtk}`)
    if (w.subStat && w.subStatValue) statParts.push(`${w.subStat} ${w.subStatValue}`)
    const statPrefix = statParts.length > 0 ? statParts.join(' · ') : ''
    const passiveDescription = statPrefix && w.passive
      ? `${statPrefix} — ${w.passive}`
      : w.passive || statPrefix || w.passiveDescription

    return {
      id: w.id,
      name: w.name,
      imageUrl,
      ...(w.remoteImageUrl ? { remoteImageUrl: w.remoteImageUrl } : {}),
      game: 'wuwa',
      type: w.weaponType || w.type,
      rarity: mapRarity(w.rarity),
      ...(passiveDescription ? { passiveDescription } : {}),
      dataSource,
    }
  })

  const echoes = rawEchoes.map((e) => {
    const ext = getExtFromRemoteUrl(e.remoteImageUrl)
    const imageUrl = bundledImages.echoes?.[e.id] || `/images/wuwa/echoes/${e.id}${ext}`
    return {
      id: e.id,
      name: e.name,
      imageUrl,
      ...(e.remoteImageUrl ? { remoteImageUrl: e.remoteImageUrl } : {}),
      game: 'wuwa',
      twoPieceBonus: e.twoPiece ?? e.twoPieceBonus ?? '',
      fullSetBonus: e.fivePiece ?? e.fullSetBonus ?? '',
      dataSource,
    }
  })

  const echoById = new Map(echoes.map((e) => [e.id, e]))

  const bosses = rawBosses.map((b) => {
    const ext = getExtFromRemoteUrl(b.remoteImageUrl)
    const imageUrl = bundledImages.bosses?.[b.id] || `/images/wuwa/bosses/${b.id}${ext}`
    const curated = curatedEnrichment.bosses?.[b.id]
    const element = b.element
    const derivedWeaknesses = ELEMENT_WEAKNESS_FALLBACK[element] || []
    const derivedResistances = element ? [String(element).toLowerCase()] : []
    const weaknesses = curated?.weaknesses ?? (Array.isArray(b.weaknesses) && b.weaknesses.length > 0 ? b.weaknesses : derivedWeaknesses)
    const resistances = curated?.resistances ?? (Array.isArray(b.resistances) ? b.resistances : derivedResistances)
    const linkedEcho = b.echoSetId ? echoById.get(b.echoSetId) : undefined

    const description = curated?.description ||
      `${b.cost ? `${b.cost}-Cost ` : ''}${element ? `${element} ` : ''}Boss${b.location ? ` located at ${b.location}` : ''}${linkedEcho ? ` · Sonata: ${linkedEcho.name}` : ''}.`

    const tactics = curated?.tactics || [
      ...(resistances.length > 0
        ? [`Resistant to ${resistances.map((r) => r.charAt(0).toUpperCase() + r.slice(1)).join(', ')} — bring ${weaknesses.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' or ')} damage dealers.`]
        : []),
      ...(linkedEcho ? [`Associated Sonata Set: ${linkedEcho.name} (${linkedEcho.twoPieceBonus}).`] : []),
    ]

    return {
      id: b.id,
      name: b.name,
      imageUrl,
      ...(b.remoteImageUrl ? { remoteImageUrl: b.remoteImageUrl } : {}),
      game: 'wuwa',
      endgameModes: curated?.endgameModes || ['tower-of-adversity'],
      weaknesses,
      resistances,
      description,
      tactics,
      ...(element ? { element } : {}),
      ...(b.cost !== undefined ? { cost: b.cost } : {}),
      ...(b.echoSetId ? { echoSetId: b.echoSetId } : {}),
      ...(b.location ? { location: b.location } : {}),
      dataSource,
    }
  })

  const charById = new Map(characters.map((c) => [c.id, c]))
  const weaponById = new Map(rawWeapons.map((w) => [w.id, w]))

  const builds = {}
  for (const b of rawBuilds) {
    const char = charById.get(b.characterId)
    const rawChar = rawCharacters.find((rc) => rc.id === b.characterId)
    if (!char) continue

    const curated = curatedEnrichment.builds?.[b.characterId]
    const bestWeapons = (Array.isArray(b.weapons) ? b.weapons : [])
      .map((wId, idx) => {
        const w = weaponById.get(wId)
        if (!w) return null
        const rarity = mapRarity(w.rarity) || 'A'
        const isSignature = idx === 0 && rarity === 'S' && !STANDARD_5_STAR_WEAPONS.has(wId)
        const statNote = [w.subStat, w.subStatValue].filter(Boolean).join(' ')
        const notes = statNote && w.passive ? `${statNote} — ${w.passive}` : w.passive || statNote || undefined
        return {
          name: w.name,
          rarity,
          ...(isSignature ? { isSignature: true } : {}),
          ...(notes ? { notes } : {}),
        }
      })
      .filter(Boolean)

    const bestEchoSets = (Array.isArray(b.echoSets) ? b.echoSets : [])
      .map((eId, idx) => {
        const echo = echoById.get(eId)
        if (!echo) return null
        const mainEchoSkill = idx === 0 ? curated?.mainEchoSkill : undefined
        return {
          setName: echo.name,
          description: `2pc: ${echo.twoPieceBonus} · 5pc: ${echo.fullSetBonus}`,
          ...(mainEchoSkill ? { mainEchoSkill } : {}),
        }
      })
      .filter(Boolean)

    const fallbackCost3 = char.element ? [`${char.element} DMG`] : ['ATK%']
    const cost4 = splitCost4Stats(b.mainStats?.cost4, ['Crit Rate', 'Crit DMG'])
    const cost3 = splitStatList(b.mainStats?.cost3, fallbackCost3)
    const cost1 = splitStatList(b.mainStats?.cost1, ['ATK%'])

    const ascensionMaterials =
      normalizeAscensionMaterials(rawChar?.ascensionMaterials) ||
      normalizeAscensionMaterials(b.ascensionMaterials) ||
      normalizeAscensionMaterials(curated?.ascensionMaterials)

    builds[b.characterId] = {
      characterId: b.characterId,
      characterName: char.name,
      roleSummary: formatRoleSummary(char, b),
      bestWeapons,
      bestEchoSets,
      statPriorities: {
        cost4,
        cost3,
        cost1,
        substats: Array.isArray(b.substats) ? b.substats : [],
      },
      skillPriority: curated?.skillPriority || [],
      rotationGuide: curated?.rotationGuide || {
        overview: `${char.name} plays as a ${ROLE_LABELS[b.role] || b.role || 'resonator'} using a ${char.rotationType || 'standard'} rotation.`,
        steps: [],
      },
      ...(ascensionMaterials ? { ascensionMaterials } : {}),
      evidenceTier: 'community-consensus',
      dataSource,
      lastUpdated,
    }
  }

  return {
    characters,
    weapons,
    bosses,
    echoes,
    builds,
  }
}

module.exports = {
  transformResonanceDataset,
}
