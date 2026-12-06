import { describe, expect, it } from 'vitest'
import { aggregateMaterials, getCharactersWithMaterials, getMaterialSummary } from './materials'

describe('WuWa Materials Aggregation', () => {
  it('aggregates materials for a set of owned characters', () => {
    const materials = aggregateMaterials(['jiyan', 'mortefi', 'verina'])
    expect(materials.length).toBeGreaterThan(0)

    // All results should have at least one character
    for (const mat of materials) {
      expect(mat.characterIds.length).toBeGreaterThan(0)
      expect(mat.characterNames.length).toBe(mat.characterIds.length)
      expect(mat.materialName.length).toBeGreaterThan(0)
      expect(mat.categoryLabel.length).toBeGreaterThan(0)
    }
  })

  it('groups shared materials across multiple characters', () => {
    // Jiyan and Mortefi both need Coriolus (specialty)
    const materials = aggregateMaterials(['jiyan', 'mortefi'])
    const coriolus = materials.find((m) => m.materialName === 'Coriolus')
    expect(coriolus).toBeDefined()
    expect(coriolus!.characterIds).toContain('jiyan')
    expect(coriolus!.characterIds).toContain('mortefi')
    expect(coriolus!.category).toBe('specialty')
  })

  it('returns empty array for characters without material data', () => {
    // Using a non-existent character ID
    const materials = aggregateMaterials(['unknown-character-xyz'])
    expect(materials).toEqual([])
  })

  it('returns empty array for empty input', () => {
    const materials = aggregateMaterials([])
    expect(materials).toEqual([])
  })

  it('identifies all characters with verified material data', () => {
    const chars = getCharactersWithMaterials()
    // All 61 resonators have verified ascension materials
    expect(chars.length).toBe(61)
    expect(chars).toContain('jiyan')
    expect(chars).toContain('verina')
    expect(chars).toContain('shorekeeper')
  })

  it('produces correct summary statistics', () => {
    const summary = getMaterialSummary(['jiyan', 'verina', 'unknown-id'])
    expect(summary.totalCharacters).toBe(3)
    expect(summary.withMaterialData).toBe(2)
    expect(summary.withoutMaterialData).toBe(1)
    expect(summary.uniqueMaterials).toBeGreaterThan(0)
  })

  it('sorts materials by category order then by shared character count', () => {
    const materials = aggregateMaterials([
      'jiyan', 'calcharo', 'changli', 'encore', 'jinhsi',
      'yinlin', 'zhezhi', 'verina', 'shorekeeper', 'mortefi',
      'sanhua', 'baizhi', 'rover-spectro', 'rover-havoc',
    ])

    // First material should be in the bossMaterial category
    expect(materials[0].category).toBe('bossMaterial')

    // Verify category ordering: bossMaterial < specialty < forgeryMaterial < weeklyBossMaterial
    const categories = materials.map((m) => m.category)
    const categoryOrder = { bossMaterial: 0, specialty: 1, forgeryMaterial: 2, weeklyBossMaterial: 3 }
    for (let i = 1; i < categories.length; i++) {
      expect(categoryOrder[categories[i]]).toBeGreaterThanOrEqual(categoryOrder[categories[i - 1]])
    }
  })
})
