import { describe, it, expect } from 'vitest'
import { wuwaAdapter, hasBuild } from './index'
import { wuwaCharacters } from './characters'
import { wuwaWeights } from './weights'
import { combinations, compareTeamTieBreakers, meetsRoleMinimums } from '../../optimizer'
import {
  computeWuwaScore,
  getAtkBuffMismatchWarnings,
  getEffectiveSynergyTags,
  getPartnerSynergySummary,
  scoreBuffSynergy,
  scoreMetaAlignment,
  scoreRotationCompatibility,
  scoreSonataSynergy,
} from './synergy'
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
    const spectroTeam = wuwaCharacters.filter((c) => ['jinhsi', 'rover-spectro', 'verina'].includes(c.id))
    const adapterWithBoss = {
      ...wuwaAdapter,
      bosses: [
        {
          id: 'test-spectro-weak-boss',
          name: 'Test Spectro-Weak Boss',
          game: 'wuwa' as const,
          endgameModes: [],
          weaknesses: ['spectro', 'glacio'],
          resistances: ['havoc'],
          dataSource: 'test',
        },
      ],
    }
    const scoreWithBoss = adapterWithBoss.scoreTeam(spectroTeam, {
      game: 'wuwa',
      teamCount: 1,
      allowOverlap: false,
      planningMode: false,
      bossId: 'test-spectro-weak-boss',
    })

    const scoreWithoutBoss = adapterWithBoss.scoreTeam(spectroTeam, {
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

    expect(score.modules.length).toBe(6)
    expect(score.modules.find((m) => m.moduleId === 'elementResonance')).toBeUndefined()
    expect(score.modules.find((m) => m.moduleId === 'metaAlignment')?.confidence).toBe('community-consensus')
    expect(score.modules.find((m) => m.moduleId === 'sonataSynergy')?.confidence).toBe('community-consensus')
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
    expect(wuwaWeights.roleCoverage.weight).toBe(0.25)
    expect(wuwaWeights.buffDebuffSynergy.weight).toBe(0.35)
    expect(wuwaWeights.metaAlignment.weight).toBe(0.15)
    expect(wuwaWeights.rotationCompatibility.weight).toBe(0.10)
    expect(wuwaWeights.sonataSynergy.weight).toBe(0.05)
    expect(wuwaWeights.bossWeaknessMatch.weight).toBe(0.10)
    expect('elementResonance' in wuwaWeights).toBe(false)
    const totalWeight =
      wuwaWeights.roleCoverage.weight +
      wuwaWeights.buffDebuffSynergy.weight +
      wuwaWeights.metaAlignment.weight +
      wuwaWeights.rotationCompatibility.weight +
      wuwaWeights.sonataSynergy.weight +
      wuwaWeights.bossWeaknessMatch.weight
    expect(totalWeight).toBeCloseTo(1.0, 6)
  })

  it('scores field-time rotation harmony favoring 1 sustained carry + 2 quickswap supports over all-sustained', () => {
    const makeChar = (id: string, rotationType: Character['rotationType']): Character => ({
      id,
      name: id,
      game: 'wuwa',
      element: 'Aero',
      weaponType: 'Sword',
      rarity: 'S',
      roles: rotationType === 'sustained' ? ['main-dps'] : ['sub-dps'],
      synergyTags: [],
      elementTags: ['aero'],
      rotationType,
      dataComplete: true,
      dataSource: 'test',
    })

    const ideal = scoreRotationCompatibility([
      makeChar('carry', 'sustained'),
      makeChar('sub', 'quickswap'),
      makeChar('sup', 'quickswap'),
    ])
    const allQuickswap = scoreRotationCompatibility([
      makeChar('q1', 'quickswap'),
      makeChar('q2', 'quickswap'),
      makeChar('q3', 'quickswap'),
    ])
    const twoSustained = scoreRotationCompatibility([
      makeChar('s1', 'sustained'),
      makeChar('s2', 'sustained'),
      makeChar('q1', 'quickswap'),
    ])
    const allSustained = scoreRotationCompatibility([
      makeChar('s1', 'sustained'),
      makeChar('s2', 'sustained'),
      makeChar('s3', 'sustained'),
    ])

    expect(ideal.value).toBeGreaterThan(allQuickswap.value)
    expect(allQuickswap.value).toBeGreaterThan(twoSustained.value)
    expect(twoSustained.value).toBeGreaterThan(allSustained.value)
    expect(ideal.explanation).toContain('1 sustained carry')
    expect(allSustained.explanation).toContain('conflict')
  })

  it('scores Sonata / build set synergy from Echo sets and marks unbuilt teams as placeholder', () => {
    const pick = (id: string) => wuwaCharacters.find((c) => c.id === id)!

    // Jiyan + Mortefi + Verina: Rejuvenating Glow + Empyrean Anthem + Moonlit Clouds
    const jiyanSonata = scoreSonataSynergy([pick('jiyan'), pick('mortefi'), pick('verina')])
    expect(jiyanSonata.confidence).toBe('community-consensus')
    expect(jiyanSonata.value).toBeGreaterThanOrEqual(90)
    expect(jiyanSonata.explanation).toContain('Rejuvenating Glow')
    expect(jiyanSonata.explanation).toContain('Moonlit Clouds')
    expect(jiyanSonata.explanation).toContain('Empyrean Anthem')

    // Havoc team with Midnight Veil
    const havocSonata = scoreSonataSynergy([pick('camellya'), pick('roccia'), pick('shorekeeper')])
    expect(havocSonata.value).toBe(100)
    expect(havocSonata.explanation).toContain('Midnight Veil')

    // Custom characters with no builds -> placeholder (excluded from weight sum)
    const unbuilt: Character[] = ['u1', 'u2', 'u3'].map((id) => ({
      id,
      name: id,
      game: 'wuwa',
      element: 'Glacio',
      weaponType: 'Sword',
      rarity: 'S',
      roles: ['main-dps'],
      synergyTags: [],
      elementTags: ['glacio'],
      dataComplete: false,
      dataSource: 'test',
    }))
    expect(scoreSonataSynergy(unbuilt).confidence).toBe('placeholder')
  })

  it('includes characters from the 61-character roster and custom non-build characters in team recommendations', () => {
    // Construct a roster expanding from a 30-character slice up to 63 to verify uncurated fallback inference
    const expandedRoster: Character[] = [...wuwaCharacters.slice(0, 30)]
    const elements: Array<Character['element']> = ['Aero', 'Fusion', 'Glacio', 'Electro', 'Spectro', 'Havoc']
    const weapons: Array<Character['weaponType']> = ['Sword', 'Broadblade', 'Pistols', 'Gauntlets', 'Rectifier']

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

    expect(wuwaCharacters).toHaveLength(61)
    expect(expandedRoster).toHaveLength(63)

    const adapterWithExpandedRoster = {
      ...wuwaAdapter,
      characters: expandedRoster,
    }

    // 1. In Planning Mode: team generator recommends valid teams incorporating characters without builds
    const planningResult = adapterWithExpandedRoster.generateTeams({
      game: 'wuwa',
      teamCount: 3 as const,
      allowOverlap: false,
      planningMode: true,
      ownedCharacterIds: new Set(),
    })

    expect(planningResult.teams.length).toBeGreaterThanOrEqual(1)

    // 2. In Owned Roster mode: when user owns custom characters without builds
    const ownedIds = new Set(['expanded-resonator-31', 'expanded-resonator-32', 'expanded-resonator-35'])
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

  it('scores combat-mechanic Outro pairs, Negative Status, Tune mechanics, and stat scaling accurately', () => {
    const pick = (id: string) => wuwaCharacters.find((c) => c.id === id)!

    // 1. Does NOT blindly inject atk-buff or <element>-buff onto Zhezhi / Sanhua / Chisa / Yuanwu
    const zhezhiTags = getEffectiveSynergyTags(pick('zhezhi'))
    expect(zhezhiTags).not.toContain('atk-buff')
    expect(getEffectiveSynergyTags(pick('sanhua'))).not.toContain('glacio-buff')
    expect(getEffectiveSynergyTags(pick('chisa'))).not.toContain('atk-buff')
    expect(getEffectiveSynergyTags(pick('yuanwu'))).not.toContain('electro-buff')

    // 2. Basic Attack + ATK Outro: Camellya + Sanhua + Shorekeeper
    const camellyaBuff = scoreBuffSynergy([pick('camellya'), pick('sanhua'), pick('shorekeeper')])
    expect(camellyaBuff.value).toBeGreaterThanOrEqual(85)
    expect(camellyaBuff.explanation).toContain('Basic Attack Amp')
    expect(camellyaBuff.explanation).toContain('Team Crit Buff')

    // 3. Coordinated Attack + Skill DPS: Jinhsi + Zhezhi + Verina
    const jinhsiBuff = scoreBuffSynergy([pick('jinhsi'), pick('zhezhi'), pick('verina')])
    expect(jinhsiBuff.value).toBeGreaterThanOrEqual(85)
    expect(jinhsiBuff.explanation).toContain('Resonance Skill Amp')
    expect(jinhsiBuff.explanation).toMatch(/Coordinated Attack/i)

    // 4. Echo Skill + Crit DMG Amp: Galbrena + Qiuyuan + Shorekeeper
    const echoTeamBuff = scoreBuffSynergy([pick('galbrena'), pick('qiuyuan'), pick('shorekeeper')])
    expect(echoTeamBuff.explanation).toContain('Echo Skill Amp')

    // 5. Negative Status & Tune mechanics: Aemeath + Lynae + Mornye
    const tuneTeamBuff = scoreBuffSynergy([pick('aemeath'), pick('lynae'), pick('mornye')])
    expect(tuneTeamBuff.value).toBe(100)
    expect(tuneTeamBuff.explanation).toContain('Tune Mechanic synergy')

    // 6. Stat scaling: hp-scaling carry (Jingran) must NOT receive atk-buff synergy from ATK buffer
    const jingranWithAtkBuffer = scoreBuffSynergy([pick('jingran'), pick('mortefi'), pick('verina')])
    expect(jingranWithAtkBuffer.explanation).not.toContain('ATK Buff')
    expect(jingranWithAtkBuffer.explanation).toContain('Heavy Attack Amp')

    // 7. Stat scaling: def-scaling (Mornye) + def-buff (Yuanwu) IS rewarded
    const defTeamBuff = scoreBuffSynergy([pick('calcharo'), pick('yuanwu'), pick('mornye')])
    expect(defTeamBuff.explanation).toContain('DEF Buff + DEF Scaling')

    // 8. Newer 3.x resonator lineups receive strong buff & overall team scores
    for (const ids of [
      ['hiyuki', 'lucilla', 'suisui'],
      ['aemeath', 'denia', 'mornye'],
      ['hsin', 'lily', 'suoming'],
    ] as const) {
      const members = ids.map(pick)
      expect(scoreBuffSynergy(members).value).toBeGreaterThanOrEqual(75)
      // Unranked dual-sustained carry trio (hsin + suoming) legitimately scores ~69 due to field-time conflict
      expect(
        computeWuwaScore(members, {
          game: 'wuwa',
          teamCount: 1,
          allowOverlap: false,
          planningMode: false,
        }).total
      ).toBeGreaterThanOrEqual(65)
    }
  })

  it('marks verified full-roster teams as reliable (Strong/Viable) and unverified teams as limited data', () => {
    const verifiedResult = wuwaAdapter.generateTeams({
      game: 'wuwa',
      teamCount: 1,
      allowOverlap: false,
      planningMode: false,
      ownedCharacterIds: new Set(['jiyan', 'mortefi', 'verina']),
    })

    expect(verifiedResult.teams).toHaveLength(1)
    expect(verifiedResult.teams[0].score?.isReliable).toBe(true)
    expect(verifiedResult.teams[0].label).not.toBe('Suggested (limited data)')
    expect(['Strong', 'Viable', 'Suggested']).toContain(verifiedResult.teams[0].label)

    const unverifiedTeam: Character[] = [
      ...wuwaCharacters.filter((c) => ['jiyan', 'mortefi'].includes(c.id)),
      {
        id: 'unverified-test',
        name: 'Unverified Test',
        game: 'wuwa',
        element: 'Aero',
        weaponType: 'Rectifier',
        rarity: 'S',
        roles: ['sustain'],
        synergyTags: ['healing'],
        elementTags: ['aero'],
        dataComplete: false,
        dataSource: 'test',
      },
    ]
    const unverifiedScore = wuwaAdapter.scoreTeam(unverifiedTeam, {
      game: 'wuwa',
      teamCount: 1,
      allowOverlap: false,
      planningMode: true,
    })
    expect(unverifiedScore?.isReliable).toBe(false)
  })

  it('breaks ties without alphabetical bias and avoids flat 90-score ties in planning mode', () => {
    const result = wuwaAdapter.generateTeams({
      game: 'wuwa',
      teamCount: 3 as const,
      allowOverlap: false,
      planningMode: true,
      ownedCharacterIds: new Set(),
    })

    expect(result.teams).toHaveLength(3)
    for (const team of result.teams) {
      expect(team.score?.isReliable).toBe(true)
      expect(team.label).toBe('Strong')
    }

    const allMemberIds = result.teams.flatMap((t) => t.characters.map((c) => c.id))
    const hasLaterAlphabetMember = allMemberIds.some((id) => id.charCodeAt(0) > 'c'.charCodeAt(0))
    expect(hasLaterAlphabetMember).toBe(true)
  })

  it('precomputed optimizer matches brute-force scoring and tie-breaking exactly', () => {
    // Pick 20 diverse characters covering all 4 role buckets (neither, main-dps, sustain, both)
    const slice = wuwaCharacters.slice(0, 20)
    const adapterSlice = { ...wuwaAdapter, characters: slice }
    const ctx = {
      game: 'wuwa' as const,
      teamCount: 3 as const,
      allowOverlap: false,
      planningMode: true,
      ownedCharacterIds: new Set<string>(),
    }

    // Brute-force reference
    const runReference = (allowOverlap: boolean) => {
      const valid = combinations(slice, 3).filter((team) => meetsRoleMinimums(team, ['main-dps', 'sustain']))
      const ranked = valid
        .map((team) => ({
          team,
          score: computeWuwaScore(team, ctx),
        }))
        .sort((a, b) => {
          if (b.score.total !== a.score.total) return b.score.total - a.score.total
          return compareTeamTieBreakers(a.team, b.team)
        })

      const picked: Array<{ ids: string[]; total: number }> = []
      const used = new Set<string>()
      for (const entry of ranked) {
        if (picked.length >= ctx.teamCount) break
        if (!allowOverlap && entry.team.some((c) => used.has(c.id))) continue
        picked.push({
          ids: entry.team.map((c) => c.id).sort(),
          total: entry.score.total,
        })
        if (!allowOverlap) entry.team.forEach((c) => used.add(c.id))
      }
      return picked
    }

    for (const allowOverlap of [false, true]) {
      const fastResult = adapterSlice.generateTeams({ ...ctx, allowOverlap })
      const fastSummary = fastResult.teams.map((t) => ({
        ids: t.characters.map((c) => c.id).sort(),
        total: t.score?.total ?? -1,
      }))
      expect(fastSummary).toEqual(runReference(allowOverlap))
    }

    // Confirm full 61-character Planning Mode completes cleanly and produces valid scores
    const fullResult = wuwaAdapter.generateTeams({
      game: 'wuwa',
      teamCount: 3 as const,
      allowOverlap: false,
      planningMode: true,
      ownedCharacterIds: new Set(),
    })
    expect(fullResult.teams).toHaveLength(3)
    for (const t of fullResult.teams) {
      expect(t.score).not.toBeNull()
      expect(t.score!.total).toBe(
        computeWuwaScore(t.characters, {
          game: 'wuwa',
          teamCount: 3 as const,
          allowOverlap: false,
          planningMode: true,
        }).total
      )
    }
  })

  it('satisfies Stage D Golden Benchmarks for meta-accurate WuWa teams', () => {
    const pick = (id: string) => wuwaCharacters.find((c) => c.id === id)!
    const scoreIds = (ids: string[]) =>
      computeWuwaScore(ids.map(pick), {
        game: 'wuwa',
        teamCount: 1,
        allowOverlap: false,
        planningMode: false,
      })

    // 1. Jingran + Iuno + Shorekeeper decisively outscores Jingran + Chisa + Jianxin
    const jingranMeta = scoreIds(['jingran', 'iuno', 'shorekeeper'])
    const jingranGeneric = scoreIds(['jingran', 'chisa', 'jianxin'])
    expect(jingranMeta.total).toBeGreaterThan(jingranGeneric.total + 10)
    expect(getPartnerSynergySummary(['jingran', 'iuno', 'shorekeeper'].map(pick)).isMetaCore).toBe(true)
    // Generic DEF Shred + Shield alone must NOT cap buffDebuffSynergy at 100
    expect(jingranGeneric.modules.find((m) => m.moduleId === 'buffDebuffSynergy')!.value).toBeLessThan(70)
    // Shorekeeper's non-ATK amps (crit/all-dmg) should NOT trigger an ATK mismatch warning
    expect(getAtkBuffMismatchWarnings(['jingran', 'iuno', 'shorekeeper'].map(pick))).toHaveLength(0)

    // 2. Galbrena + Lupa + Brant scores >= Galbrena + Brant + Mornye
    const galbrenaMono = scoreIds(['galbrena', 'lupa', 'brant'])
    const galbrenaMornye = scoreIds(['galbrena', 'brant', 'mornye'])
    expect(galbrenaMono.total).toBeGreaterThanOrEqual(galbrenaMornye.total)
    expect(getPartnerSynergySummary(['galbrena', 'lupa', 'brant'].map(pick)).mutualCount).toBe(3)

    // 3. Phrolova + Cantarella + Shorekeeper/Verina remain top-scoring
    const phrolovaSk = scoreIds(['phrolova', 'cantarella', 'shorekeeper'])
    const phrolovaVerina = scoreIds(['phrolova', 'cantarella', 'verina'])
    expect(phrolovaSk.total).toBeGreaterThanOrEqual(80)
    expect(phrolovaVerina.total).toBeGreaterThanOrEqual(80)

    // 4. Unranked characters are scored neutrally in metaAlignment (never penalized below T1)
    const unranked = scoreMetaAlignment([
      {
        id: 'new-unranked',
        name: 'New Unranked',
        game: 'wuwa',
        element: 'Glacio',
        weaponType: 'Sword',
        rarity: 'S',
        roles: ['main-dps'],
        synergyTags: [],
        elementTags: ['glacio'],
        dataComplete: true,
        dataSource: 'test',
      },
    ])
    expect(unranked.value).toBeGreaterThanOrEqual(45)
    expect(unranked.confidence).toBe('community-consensus')
  })

  it('infers boss elemental RES from boss.element when weaknesses/resistances are empty and keeps neutral without boss', () => {
    const pick = (id: string) => wuwaCharacters.find((c) => c.id === id)!
    const fusionTeam = ['galbrena', 'lupa', 'brant'].map(pick)
    const nonFusionTeam = ['phrolova', 'cantarella', 'shorekeeper'].map(pick)

    const adapterWithFusionBoss = {
      ...wuwaAdapter,
      bosses: [
        {
          id: 'inferno-rider-test',
          name: 'Inferno Rider',
          game: 'wuwa' as const,
          element: 'Fusion' as const,
          endgameModes: [],
          weaknesses: [],
          resistances: [],
          dataSource: 'test',
        },
      ],
    }

    // 1. No boss selected -> bossWeaknessMatch stays neutral at 50
    const noBossScore = adapterWithFusionBoss.scoreTeam(fusionTeam, {
      game: 'wuwa',
      teamCount: 1,
      allowOverlap: false,
      planningMode: false,
    })!
    expect(noBossScore.modules.find((m) => m.moduleId === 'bossWeaknessMatch')!.value).toBe(50)

    // 2. Fusion boss selected -> Fusion Main DPS team drops sharply below non-Fusion team
    const fusionVsBoss = adapterWithFusionBoss.scoreTeam(fusionTeam, {
      game: 'wuwa',
      bossId: 'inferno-rider-test',
      teamCount: 1,
      allowOverlap: false,
      planningMode: false,
    })!
    const nonFusionVsBoss = adapterWithFusionBoss.scoreTeam(nonFusionTeam, {
      game: 'wuwa',
      bossId: 'inferno-rider-test',
      teamCount: 1,
      allowOverlap: false,
      planningMode: false,
    })!

    const fusionBossMod = fusionVsBoss.modules.find((m) => m.moduleId === 'bossWeaknessMatch')!
    const nonFusionBossMod = nonFusionVsBoss.modules.find((m) => m.moduleId === 'bossWeaknessMatch')!
    expect(fusionBossMod.value).toBe(15)
    expect(fusionBossMod.confidence).toBe('estimate')
    expect(fusionBossMod.explanation).toContain('Inferno Rider has Fusion RES')
    expect(fusionBossMod.explanation).toContain('Main DPS penalized')
    expect(nonFusionBossMod.value).toBe(75)
    expect(fusionVsBoss.total).toBeLessThan(nonFusionVsBoss.total)

    // 3. prepareWuwaTeamScorer matches scoreTeam exactly with Fusion RES boss active
    const genResult = adapterWithFusionBoss.generateTeams({
      game: 'wuwa',
      bossId: 'inferno-rider-test',
      teamCount: 3,
      allowOverlap: false,
      planningMode: true,
      ownedCharacterIds: new Set(),
    })
    for (const t of genResult.teams) {
      expect(t.score!.total).toBe(
        adapterWithFusionBoss.scoreTeam(t.characters, {
          game: 'wuwa',
          bossId: 'inferno-rider-test',
          teamCount: 3,
          allowOverlap: false,
          planningMode: true,
        })!.total
      )
    }
  })
})
