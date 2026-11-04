import { describe, it, expect } from 'vitest'
import { wuwaAdapter } from './index'
import { wuwaCharacters } from './characters'
import { wuwaWeights } from './weights'
import { computeWuwaScore } from './synergy'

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
})
