import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'
import { wuwaCharacters } from '../../src/engine/adapters/wuwa/characters'
import { wuwaBuilds } from '../../src/engine/adapters/wuwa/builds'
import { wuwaWeapons } from '../../src/engine/adapters/wuwa/weapons'
import { wuwaBosses } from '../../src/engine/adapters/wuwa/bosses'
import { wuwaEchoSets } from '../../src/engine/adapters/wuwa/echoes'

describe('Cross-Verification — Seed Snapshot & Dataset Integrity', () => {
  const projectRoot = path.resolve(__dirname, '../../')
  const seedSnapshotPath = path.join(projectRoot, 'electron/seed-snapshot.json')

  it('matches bundled seed-snapshot.json counts and character attributes across all 61 resonators', () => {
    const seed = JSON.parse(fs.readFileSync(seedSnapshotPath, 'utf8'))

    expect(wuwaCharacters).toHaveLength(61)
    expect(wuwaWeapons).toHaveLength(87)
    expect(wuwaBosses).toHaveLength(38)
    expect(wuwaEchoSets).toHaveLength(36)

    expect(seed.entities.characters).toBe(wuwaCharacters.length)
    expect(seed.entities.weapons).toBe(wuwaWeapons.length)
    expect(seed.entities.bosses).toBe(wuwaBosses.length)
    expect(seed.entities.echoes).toBe(wuwaEchoSets.length)
    expect(seed.entities.builds).toBe(Object.keys(wuwaBuilds).length)

    for (const char of wuwaCharacters) {
      expect(char.element).toBeTruthy()
      expect(char.weaponType).toBeTruthy()
      expect(['S', 'A']).toContain(char.rarity)
      expect(char.roles.length).toBeGreaterThan(0)
    }
  })

  it('validates that all weapon recommendations in builds exist in catalog and have no test artifacts', () => {
    const validWeaponNames = new Set(wuwaWeapons.map((w) => w.name.toLowerCase()))

    for (const [charId, build] of Object.entries(wuwaBuilds)) {
      for (const rec of build.bestWeapons) {
        const lowerName = rec.name.toLowerCase()
        expect(lowerName.startsWith('test'), `Weapon "${rec.name}" for ${charId} cannot be a test item`).toBe(false)
        expect(lowerName.startsWith('training '), `Weapon "${rec.name}" for ${charId} cannot be a training item`).toBe(false)
        expect(lowerName.startsWith('tyro '), `Weapon "${rec.name}" for ${charId} cannot be a tyro item`).toBe(false)
        expect(
          validWeaponNames.has(lowerName),
          `Weapon "${rec.name}" in build ${charId} should be confirmed in verified weapons catalog`
        ).toBe(true)
      }
    }
  })

  it('validates all 61 builds carry owner evidenceTier and verified ascension material sets', () => {
    expect(Object.keys(wuwaBuilds).length).toBe(61)

    let materialBuilds = 0
    for (const [charId, build] of Object.entries(wuwaBuilds)) {
      expect(build.evidenceTier).toBe('owner')
      expect(build.bestWeapons.length, `bestWeapons for ${charId}`).toBeGreaterThan(0)
      expect(build.bestEchoSets.length, `bestEchoSets for ${charId}`).toBeGreaterThan(0)

      if (build.ascensionMaterials) {
        materialBuilds += 1
        const mat = build.ascensionMaterials
        expect(mat.bossMaterial.length, `bossMaterial for ${charId}`).toBeGreaterThan(0)
        expect(mat.specialty.length, `specialty for ${charId}`).toBeGreaterThan(0)
        expect(mat.forgeryMaterial.length, `forgeryMaterial for ${charId}`).toBeGreaterThan(0)
        expect(mat.weeklyBossMaterial.length, `weeklyBossMaterial for ${charId}`).toBeGreaterThan(0)
      }
    }

    expect(materialBuilds).toBe(61)
  })
})
