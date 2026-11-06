import { describe, it, expect } from 'vitest'
import { wuwaCharacters } from './characters'
import { wuwaBuilds } from './builds'
import { wuwaAdapter } from './index'

describe('Wuthering Waves Character Builds & Rotation Guides', () => {
  it('provides a validated build for every character in the seed dataset', () => {
    for (const char of wuwaCharacters) {
      const build = wuwaBuilds[char.id]
      expect(build, `Missing build guide for character ${char.id}`).toBeDefined()
      expect(build.characterId).toBe(char.id)
      expect(build.characterName).toBe(char.name)
    }
  })

  it('contains complete weapon, echo, and stat structures for Jiyan', () => {
    const jiyanBuild = wuwaBuilds['jiyan']
    expect(jiyanBuild).toBeDefined()

    // Weapons
    expect(jiyanBuild.bestWeapons.length).toBeGreaterThanOrEqual(3)
    const signature = jiyanBuild.bestWeapons.find((w) => w.isSignature)
    expect(signature?.name).toBe('Verant Summit'.replace('Verant', 'Verdant'))

    // Echo sets
    expect(jiyanBuild.bestEchoSets.length).toBeGreaterThanOrEqual(1)
    expect(jiyanBuild.bestEchoSets[0].setName).toContain('Sierra Gale')
    expect(jiyanBuild.bestEchoSets[0].mainEchoSkill).toContain('Feilian Beringal')

    // Stat priorities
    expect(jiyanBuild.statPriorities.cost4).toContain('Crit Rate')
    expect(jiyanBuild.statPriorities.cost3).toContain('Aero DMG%')
    expect(jiyanBuild.statPriorities.cost1).toContain('ATK%')
    expect(jiyanBuild.statPriorities.substats.length).toBeGreaterThanOrEqual(3)

    // Rotation & Skill priorities
    expect(jiyanBuild.skillPriority.length).toBeGreaterThanOrEqual(4)
    expect(jiyanBuild.rotationGuide.steps.length).toBeGreaterThanOrEqual(4)
    expect(jiyanBuild.evidenceTier).toBe('community-consensus')
  })

  it('exposes builds through wuwaAdapter', () => {
    expect(wuwaAdapter.builds).toBeDefined()
    expect(Object.keys(wuwaAdapter.builds!).length).toBe(wuwaCharacters.length)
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
})
