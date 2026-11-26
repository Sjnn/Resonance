import type { AscensionMaterials, CharacterBuild } from '../../types'
import { wuwaBuilds } from './builds'

/**
 * Material categories and aggregation utilities for the Materials Planner.
 *
 * These functions extract and group ascension material requirements from
 * verified character builds. Only characters with documented ascensionMaterials
 * in builds.ts are included — no data is fabricated.
 *
 * Source: community consensus (Prydwen / WuWa Akademiya / 2026-10)
 */

export interface MaterialRequirement {
  materialName: string
  category: 'bossMaterial' | 'specialty' | 'forgeryMaterial' | 'weeklyBossMaterial'
  categoryLabel: string
  characterIds: string[]
  characterNames: string[]
}

/**
 * Aggregate all material requirements for a set of character IDs.
 * Returns materials grouped by unique material name with the characters that need them.
 */
export function aggregateMaterials(
  characterIds: string[],
  builds: Record<string, CharacterBuild> = wuwaBuilds,
): MaterialRequirement[] {
  const materialMap = new Map<string, MaterialRequirement>()

  const categoryLabels: Record<keyof AscensionMaterials, string> = {
    bossMaterial: 'World Boss',
    specialty: 'Regional Specialty',
    forgeryMaterial: 'Forgery Domain',
    weeklyBossMaterial: 'Weekly Challenge',
  }

  for (const charId of characterIds) {
    const build: CharacterBuild | undefined = builds[charId]
    if (!build?.ascensionMaterials) continue

    const materials = build.ascensionMaterials
    const categories = Object.keys(categoryLabels) as (keyof AscensionMaterials)[]

    for (const category of categories) {
      const materialName = materials[category]
      if (!materialName) continue

      const key = `${category}::${materialName}`
      const existing = materialMap.get(key)

      if (existing) {
        existing.characterIds.push(charId)
        existing.characterNames.push(build.characterName)
      } else {
        materialMap.set(key, {
          materialName,
          category,
          categoryLabel: categoryLabels[category],
          characterIds: [charId],
          characterNames: [build.characterName],
        })
      }
    }
  }

  // Sort: by category order, then by number of characters (descending), then by name
  const categoryOrder: Record<string, number> = {
    bossMaterial: 0,
    specialty: 1,
    forgeryMaterial: 2,
    weeklyBossMaterial: 3,
  }

  return Array.from(materialMap.values()).sort((a, b) => {
    const catDiff = categoryOrder[a.category] - categoryOrder[b.category]
    if (catDiff !== 0) return catDiff
    const countDiff = b.characterIds.length - a.characterIds.length
    if (countDiff !== 0) return countDiff
    return a.materialName.localeCompare(b.materialName)
  })
}

/**
 * Get the list of characters that have verified ascension material data.
 */
export function getCharactersWithMaterials(): string[] {
  return Object.entries(wuwaBuilds)
    .filter(([, build]) => build.ascensionMaterials != null)
    .map(([id]) => id)
}

/**
 * Get material summary statistics for a set of character IDs.
 */
export function getMaterialSummary(
  characterIds: string[],
  builds: Record<string, CharacterBuild> = wuwaBuilds,
): {
  totalCharacters: number
  withMaterialData: number
  withoutMaterialData: number
  uniqueMaterials: number
} {
  let withData = 0
  let withoutData = 0

  for (const id of characterIds) {
    if (builds[id]?.ascensionMaterials) {
      withData++
    } else {
      withoutData++
    }
  }

  const materials = aggregateMaterials(characterIds, builds)

  return {
    totalCharacters: characterIds.length,
    withMaterialData: withData,
    withoutMaterialData: withoutData,
    uniqueMaterials: materials.length,
  }
}
