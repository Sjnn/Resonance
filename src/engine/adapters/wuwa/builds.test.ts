import { describe, it, expect } from 'vitest'
import { wuwaCharacters } from './characters'
import { wuwaBuilds, hasBuild, CHARACTERS_WITHOUT_BUILD } from './builds'
import { wuwaAdapter } from './index'

describe('Wuthering Waves Character Builds & Rotation Guides', () => {
  it('provides a validated build for every character with verified build coverage', () => {
    for (const char of wuwaCharacters) {
      if (CHARACTERS_WITHOUT_BUILD.includes(char.id) || !char.dataComplete) {
        expect(hasBuild(char.id)).toBe(false)
        expect(wuwaBuilds[char.id]).toBeUndefined()
      } else {
        expect(hasBuild(char.id)).toBe(true)
        const build = wuwaBuilds[char.id]
        expect(build, `Missing build guide for character ${char.id}`).toBeDefined()
        expect(build.characterId).toBe(char.id)
        expect(build.characterName).toBe(char.name)
      }
    }
  })

  it('exposes empty CHARACTERS_WITHOUT_BUILD now that all 61 resonators have guides', () => {
    expect(CHARACTERS_WITHOUT_BUILD.length).toBe(0)
    expect(wuwaCharacters).toHaveLength(61)
    for (const char of wuwaCharacters) {
      expect(hasBuild(char.id)).toBe(true)
    }
  })

  it('contains complete weapon, echo, and stat structures for Jiyan', () => {
    const jiyanBuild = wuwaBuilds['jiyan']
    expect(jiyanBuild).toBeDefined()

    // Weapons
    expect(jiyanBuild.bestWeapons.length).toBeGreaterThanOrEqual(2)
    const signature = jiyanBuild.bestWeapons.find((w) => w.isSignature)
    expect(signature?.name).toBe('Verdant Summit')

    // Echo sets
    expect(jiyanBuild.bestEchoSets.length).toBeGreaterThanOrEqual(1)
    expect(jiyanBuild.bestEchoSets[0].setName).toContain('Sierra Gale')
    expect(jiyanBuild.bestEchoSets[0].mainEchoSkill).toContain('Feilian Beringal')

    // Stat priorities
    expect(jiyanBuild.statPriorities.cost4).toContain('Crit Rate')
    expect(jiyanBuild.statPriorities.cost3).toContain('Aero DMG')
    expect(jiyanBuild.statPriorities.cost1).toContain('ATK%')
    expect(jiyanBuild.statPriorities.substats.length).toBeGreaterThanOrEqual(3)

    // Rotation & Skill priorities
    expect(jiyanBuild.skillPriority.length).toBeGreaterThanOrEqual(4)
    expect(jiyanBuild.rotationGuide.steps.length).toBeGreaterThanOrEqual(4)
    expect(jiyanBuild.evidenceTier).toBe('community-consensus')
  })

  it('exposes builds through wuwaAdapter matching all 61 resonators', () => {
    expect(wuwaAdapter.builds).toBeDefined()
    const buildKeys = Object.keys(wuwaAdapter.builds!)
    const expectedCount = wuwaCharacters.filter(
      (c) => c.dataComplete && !CHARACTERS_WITHOUT_BUILD.includes(c.id)
    ).length
    expect(buildKeys.length).toBe(expectedCount)
    expect(buildKeys.length).toBe(61)
  })

  it('provides verified ascension materials for Jiyan and Jinhsi', () => {
    const jiyan = wuwaBuilds['jiyan']
    expect(jiyan.ascensionMaterials).toBeDefined()
    expect(jiyan.ascensionMaterials?.bossMaterial).toBe('Roaring Grief')
    expect(jiyan.ascensionMaterials?.specialty).toBe('Coriolus')
    expect(jiyan.ascensionMaterials?.forgeryMaterial).toBe('Waveworn Residue')
    expect(jiyan.ascensionMaterials?.weeklyBossMaterial).toBe('Monument Bell')

    const jinhsi = wuwaBuilds['jinhsi']
    expect(jinhsi.ascensionMaterials).toBeDefined()
    expect(jinhsi.ascensionMaterials?.bossMaterial).toBe('Elegy Tacet Core')
    expect(jinhsi.ascensionMaterials?.specialty).toBe("Loong's Pearl")
  })

  it('provides complete build guides and clean ascension materials for all 61 resonators', () => {
    const builds = Object.values(wuwaBuilds)
    expect(builds.length).toBe(61)

    for (const build of builds) {
      expect(build.skillPriority.length).toBeGreaterThan(0)
      expect(build.rotationGuide?.steps?.length ?? 0).toBeGreaterThan(0)
      expect(build.bestEchoSets[0]?.mainEchoSkill).toBeTruthy()

      const materials = build.ascensionMaterials
      if (materials) {
        for (const value of [
          materials.bossMaterial,
          materials.specialty,
          materials.forgeryMaterial,
          materials.weeklyBossMaterial,
        ]) {
          if (value) {
            expect(value).not.toContain('\\')
          }
        }
      }
    }
  })
})
