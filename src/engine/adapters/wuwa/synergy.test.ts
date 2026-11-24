import { describe, it, expect } from 'vitest'
import { wuwaAdapter, hasBuild } from './index'
import { wuwaCharacters } from './characters'
import { wuwaWeights } from './weights'
import { computeWuwaScore } from './synergy'
import type { Character } from '../../types'

describe('Wuthering Waves Adapter & Synergy Engine', () => {
  it('generates 1 team of 3 characters from owned roster', () => {
    const ownedIds = new Set(['jiyan', 'mortefi', 'verina'])
    const result = wuwaAdapter.generateTeams({
      game: 'wuwa',
      teamCount: 1,
      allowOverlap: false,
      planningMode: false,
      ownedCharacterIds: ownedIds,
    })

    expect(result.teams).toHaveLength(1)
    expect(result.teams[0].characters).toHaveLength(3)
    const charIds = result.teams[0].characters.map((c) => c.id).sort()
    expect(charIds).toEqual(['jiyan', 'mortefi', 'verina'])
    expect(result.teams[0].score).not.toBeNull()
    expect(result.teams[0].score!.total).toBeGreaterThan(50)
  })

  it('generates multiple independent teams with overlap disallowed', () => {
    // 6 characters owned -> 2 distinct teams of 3
    const ownedIds = new Set(['jiyan', 'mortefi', 'verina', 'calcharo', 'yinlin', 'baizhi'])
    const result = wuwaAdapter.generateTeams({
      game: 'wuwa',
      teamCount: 2,
      allowOverlap: false,
      planningMode: false,
      ownedCharacterIds: ownedIds,
    })

    expect(result.teams).toHaveLength(2)
    const team1Ids = result.teams[0].characters.map((c) => c.id)
    const team2Ids = result.teams[1].characters.map((c) => c.id)

    // Ensure zero overlap between team 1 and team 2
    for (const id of team1Ids) {
      expect(team2Ids).not.toContain(id)
    }
  })

  it('allows character overlap when allowOverlap is true', () => {
    // Only 4 characters: Jiyan, Mortefi, Yinlin, Verina
    // Cannot form 2 independent teams of 3 (needs 6 distinct characters)
    // But CAN form 2 teams if Verina or Mortefi overlaps
    const ownedIds = new Set(['jiyan', 'mortefi', 'yinlin', 'verina'])
    const result = wuwaAdapter.generateTeams({
      game: 'wuwa',
      teamCount: 2,
      allowOverlap: true,
      planningMode: false,
      ownedCharacterIds: ownedIds,
    })

    expect(result.teams).toHaveLength(2)
    const team1Ids = result.teams[0].characters.map((c) => c.id)
    const team2Ids = result.teams[1].characters.map((c) => c.id)
    const shared = team1Ids.filter((id) => team2Ids.includes(id))
    expect(shared.length).toBeGreaterThan(0)
  })

  it('warns when roster is insufficient to form requested teams', () => {
    const ownedIds = new Set(['jiyan', 'mortefi']) // only 2, need 3
    const result = wuwaAdapter.generateTeams({
      game: 'wuwa',
      teamCount: 1,
      allowOverlap: false,
      planningMode: false,
      ownedCharacterIds: ownedIds,
    })

    expect(result.teams).toHaveLength(0)
    expect(result.warnings.length).toBeGreaterThan(0)
    expect(result.warnings[0]).toContain('Not enough owned characters')
  })

  it('supports planning mode using all characters even when owned set is empty', () => {
    const result = wuwaAdapter.generateTeams({
      game: 'wuwa',
      teamCount: 2,
      allowOverlap: false,
      planningMode: true,
      ownedCharacterIds: new Set(),
    })

    expect(result.teams).toHaveLength(2)
    expect(result.teams[0].characters).toHaveLength(3)
    expect(result.teams[1].characters).toHaveLength(3)
  })

  it('evaluates boss weakness match and provides bonus', () => {
    // Crownless is weak to Spectro and Glacio, resists Havoc
    const spectroTeam = wuwaCharacters.filter((c) => ['jinhsi', 'rover-spectro', 'verina'].includes(c.id))
    const scoreWithBoss = wuwaAdapter.scoreTeam(spectroTeam, {
      game: 'wuwa',
      teamCount: 1,
      allowOverlap: false,
      planningMode: false,
      bossId: 'crownless',
    })

    const scoreWithoutBoss = wuwaAdapter.scoreTeam(spectroTeam, {
      game: 'wuwa',
      teamCount: 1,
      allowOverlap: false,
      planningMode: false,
    })

    expect(scoreWithBoss).not.toBeNull()
    expect(scoreWithoutBoss).not.toBeNull()
    const bossModule = scoreWithBoss!.modules.find((m) => m.moduleId === 'bossWeaknessMatch')
    expect(bossModule).toBeDefined()
    expect(bossModule!.explanation).toContain('match boss weakness')
    expect(bossModule!.value).toBeGreaterThan(50)
  })

  it('maintains evidence tiers and honest confidence scoring', () => {
    const team = wuwaCharacters.filter((c) => ['jiyan', 'mortefi', 'verina'].includes(c.id))
    const score = computeWuwaScore(team, {
      game: 'wuwa',
      teamCount: 1,
      allowOverlap: false,
      planningMode: false,
    })

    expect(score.modules.length).toBe(5)
    // Check that roleCoverage is game-mechanic tier
    const roleMod = score.modules.find((m) => m.moduleId === 'roleCoverage')
    expect(roleMod?.confidence).toBe('game-mechanic')

    // Check that rotationCompatibility is estimate tier
    const rotMod = score.modules.find((m) => m.moduleId === 'rotationCompatibility')
    expect(rotMod?.confidence).toBe('estimate')

    // Explanations contain evidence tier tags
    const explanations = wuwaAdapter.explainScore(score)
    expect(explanations.some((line) => line.includes('[estimate]'))).toBe(true)
  })

  it('keeps scoring weights isolated in weights config', () => {
    expect(wuwaWeights.roleCoverage.weight).toBe(0.30)
    expect(wuwaWeights.elementResonance.weight).toBe(0.20)
    expect(wuwaWeights.buffDebuffSynergy.weight).toBe(0.30)
    expect(wuwaWeights.rotationCompatibility.weight).toBe(0.10)
    expect(wuwaWeights.bossWeaknessMatch.weight).toBe(0.10)
  })

  it('includes characters from the expanded 63-character roster without a build entry in team recommendations', () => {
    // Construct an expanded 63-character roster starting from the 30 seed characters
    const expandedRoster: Character[] = [...wuwaCharacters]
    const elements: Array<Character['element']> = ['Aero', 'Fusion', 'Glacio', 'Electro', 'Spectro', 'Havoc']
    const weapons: Array<Character['weaponType']> = ['Sword', 'Broadblade', 'Pistols', 'Gauntlets', 'Rectifier']

    // Add 33 additional community resonators without builds to reach 63 total
    for (let i = 31; i <= 63; i++) {
      const element = elements[(i - 31) % elements.length]
      const weaponType = weapons[(i - 31) % weapons.length]
      expandedRoster.push({
        id: `expanded-resonator-${i}`,
        name: `Resonator ${i}`,
        game: 'wuwa',
        element,
        weaponType,
        rarity: i % 2 === 0 ? 'S' : 'A',
        roles: [],
        synergyTags: [],
        elementTags: [element.toLowerCase()],
        dataComplete: false,
        dataSource: 'Community Sync',
      })
    }

    expect(expandedRoster).toHaveLength(63)

    const adapterWithExpandedRoster = {
      ...wuwaAdapter,
      characters: expandedRoster,
    }

    // 1. In Planning Mode: team generator should recommend valid teams incorporating characters without builds
    const planningResult = adapterWithExpandedRoster.generateTeams({
      game: 'wuwa',
      teamCount: 3,
      allowOverlap: false,
      planningMode: true,
      ownedCharacterIds: new Set(),
    })

    expect(planningResult.teams.length).toBeGreaterThanOrEqual(1)
    const allPlanningRecommended = planningResult.teams.flatMap((t) => t.characters)
    const nonBuildChars = allPlanningRecommended.filter((c) => !hasBuild(c.id))
    expect(nonBuildChars.length).toBeGreaterThan(0)

    // 2. In Owned Roster mode: when user owns non-build characters from the expanded roster
    const ownedIds = new Set(['expanded-resonator-31', 'expanded-resonator-32', 'expanded-resonator-35'])
    // resonator 31: Aero Sword (A) -> sub-dps / buffer
    // resonator 32: Fusion Broadblade (S) -> main-dps
    // resonator 35: Spectro Rectifier (A) -> sustain / buffer
    const ownedResult = adapterWithExpandedRoster.generateTeams({
      game: 'wuwa',
      teamCount: 1,
      allowOverlap: false,
      planningMode: false,
      ownedCharacterIds: ownedIds,
    })

    expect(ownedResult.teams).toHaveLength(1)
    expect(ownedResult.teams[0].characters.every((c) => !hasBuild(c.id))).toBe(true)
    expect(ownedResult.teams[0].score).not.toBeNull()
    expect(ownedResult.teams[0].score!.total).toBeGreaterThan(50)
  })
})
