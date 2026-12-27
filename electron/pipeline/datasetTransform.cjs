const STANDARD_5_STAR_WEAPONS = new Set([
  'lustrous-razor',
  'emerald-of-genesis',
  'static-mist',
  'abyss-surges',
  'cosmic-ripples',
])

const VALID_SCALINGS = new Set(['HP', 'ATK', 'DEF'])
const VALID_META_TIERS = new Set(['T0', 'T0.5', 'T1', 'T1.5', 'T2'])

function filterStringArray(value) {
  if (!Array.isArray(value)) return undefined
  const items = value.filter((item) => typeof item === 'string' && item.trim()).map((item) => item.trim())
  return items.length > 0 ? items : undefined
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

function splitStatList(value) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item || '').trim()).filter(Boolean)
  }
  if (typeof value !== 'string' || !value.trim()) {
    return []
  }
  return value
    .split(/\s*(?:\+|\/)\s*/)
    .map((part) => part.trim())
    .filter(Boolean)
}

function splitCost4Stats(value) {
  if (Array.isArray(value)) return splitStatList(value)
  if (typeof value !== 'string' || !value.trim()) return []
  return value
    .split(/\s*\/\s*/)
    .map((part) => part.trim())
    .filter(Boolean)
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

/**
 * Transforms a raw resonance-data dataset.json object into Resonance's internal UnifiedDataset shape.
 * Passes through only verified upstream fields without fabricating missing weaknesses, tactics,
 * role summaries, skill priorities, rotation guides, or evidence tiers.
 *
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
    const scaling = typeof c.scaling === 'string' && VALID_SCALINGS.has(c.scaling) ? c.scaling : undefined
    const providesTags = filterStringArray(c.providesTags)
    const needsTags = filterStringArray(c.needsTags)
    const metaTier = typeof c.metaTier === 'string' && VALID_META_TIERS.has(c.metaTier) ? c.metaTier : undefined
    const bestPartners = filterStringArray(c.bestPartners)
    return {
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
      ...(scaling ? { scaling } : {}),
      ...(providesTags ? { providesTags } : {}),
      ...(needsTags ? { needsTags } : {}),
      ...(metaTier ? { metaTier } : {}),
      ...(bestPartners ? { bestPartners } : {}),
      ...(c.stats ? { stats: c.stats } : {}),
      dataComplete: c.dataComplete !== false,
      dataSource,
    }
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
    const element = b.element
    const weaknesses = Array.isArray(b.weaknesses) ? b.weaknesses : []
    const resistances = Array.isArray(b.resistances) ? b.resistances : []
    const tactics = Array.isArray(b.tactics) ? b.tactics : []
    const endgameModes = Array.isArray(b.endgameModes) ? b.endgameModes : []

    return {
      id: b.id,
      name: b.name,
      imageUrl,
      ...(b.remoteImageUrl ? { remoteImageUrl: b.remoteImageUrl } : {}),
      game: 'wuwa',
      endgameModes,
      weaknesses,
      resistances,
      ...(b.description ? { description: b.description } : {}),
      ...(tactics.length > 0 ? { tactics } : {}),
      ...(element ? { element } : {}),
      ...(b.cost !== undefined ? { cost: b.cost } : {}),
      ...(b.echoSetId ? { echoSetId: b.echoSetId } : {}),
      ...(b.location ? { location: b.location } : {}),
      dataSource,
    }
  })

  const charById = new Map(characters.map((c) => [c.id, c]))
  const rawCharById = new Map(rawCharacters.map((c) => [c.id, c]))
  const weaponById = new Map(rawWeapons.map((w) => [w.id, w]))

  const builds = {}
  for (const b of rawBuilds) {
    const char = charById.get(b.characterId)
    const rawChar = rawCharById.get(b.characterId)
    if (!char) continue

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
        const mainEchoSkill = idx === 0 && typeof b.mainEchoSkill === 'string' && b.mainEchoSkill.trim()
          ? b.mainEchoSkill.trim()
          : undefined
        return {
          setName: echo.name,
          description: `2pc: ${echo.twoPieceBonus} · 5pc: ${echo.fullSetBonus}`,
          ...(mainEchoSkill ? { mainEchoSkill } : {}),
        }
      })
      .filter(Boolean)

    const cost4 = splitCost4Stats(b.mainStats?.cost4)
    const cost3 = splitStatList(b.mainStats?.cost3)
    const cost1 = splitStatList(b.mainStats?.cost1)

    const ascensionMaterials =
      normalizeAscensionMaterials(rawChar?.ascensionMaterials) ||
      normalizeAscensionMaterials(b.ascensionMaterials)

    const skillPriority = Array.isArray(b.skillPriority) ? b.skillPriority : []
    const rotationGuide =
      b.rotationGuide && typeof b.rotationGuide === 'object' ? b.rotationGuide : undefined
    const roleSummary = typeof b.roleSummary === 'string' && b.roleSummary.trim()
      ? b.roleSummary.trim()
      : undefined
    const evidenceTier = typeof b.evidenceTier === 'string' && b.evidenceTier.trim()
      ? b.evidenceTier.trim()
      : 'owner'

    builds[b.characterId] = {
      characterId: b.characterId,
      characterName: char.name,
      ...(roleSummary ? { roleSummary } : {}),
      bestWeapons,
      bestEchoSets,
      statPriorities: {
        cost4,
        cost3,
        cost1,
        substats: Array.isArray(b.substats) ? b.substats : [],
      },
      skillPriority,
      ...(rotationGuide ? { rotationGuide } : {}),
      ...(ascensionMaterials ? { ascensionMaterials } : {}),
      ...(evidenceTier ? { evidenceTier } : {}),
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
