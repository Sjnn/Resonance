import { describe, it, expect } from 'vitest'
import { combinations, meetsRoleMinimums, filterByOwnership, getEffectiveRoles } from './optimizer'
import type { Character } from './types'

describe('optimizer engine utilities', () => {
  const dummyCharacters: Character[] = [
    {
      id: 'dps-1',
      name: 'DPS One',
      game: 'wuwa',
      element: 'Aero',
      weaponType: 'Broadblade',
      rarity: 'S',
      roles: ['main-dps'],
      synergyTags: ['aero-dmg'],
      elementTags: ['aero'],
      dataComplete: true,
      dataSource: 'test',
    },
    {
      id: 'sub-1',
      name: 'Sub One',
      game: 'wuwa',
      element: 'Fusion',
      weaponType: 'Pistols',
      rarity: 'A',
      roles: ['sub-dps', 'buffer'],
      synergyTags: ['fusion-dmg', 'atk-buff'],
      elementTags: ['fusion'],
      dataComplete: true,
      dataSource: 'test',
    },
    {
      id: 'sustain-1',
      name: 'Sustain One',
      game: 'wuwa',
      element: 'Spectro',
      weaponType: 'Rectifier',
      rarity: 'S',
      roles: ['sustain'],
      synergyTags: ['healing'],
      elementTags: ['spectro'],
      dataComplete: true,
      dataSource: 'test',
    },
    {
      id: 'flex-1',
      name: 'Flex One',
      game: 'wuwa',
      element: 'Electro',
      weaponType: 'Sword',
      rarity: 'A',
      roles: ['flex'],
      synergyTags: [],
      elementTags: ['electro'],
      dataComplete: true,
      dataSource: 'test',
    },
  ]

  it('generates exact k-combinations', () => {
    const list = [1, 2, 3, 4]
    const combos = combinations(list, 3)
    expect(combos).toHaveLength(4)
    expect(combos).toEqual([
      [1, 2, 3],
      [1, 2, 4],
      [1, 3, 4],
      [2, 3, 4],
    ])
  })

  it('handles edge cases in combinations', () => {
    expect(combinations([1, 2], 3)).toEqual([])
    expect(combinations([1, 2], 0)).toEqual([[]])
    expect(combinations([], 1)).toEqual([])
  })

  it('enforces role minimums correctly (requires main-dps and sustain)', () => {
    const validTeam = [dummyCharacters[0], dummyCharacters[1], dummyCharacters[2]]
    expect(meetsRoleMinimums(validTeam)).toBe(true)

    const noSustain = [dummyCharacters[0], dummyCharacters[1], dummyCharacters[3]]
    expect(meetsRoleMinimums(noSustain)).toBe(false)

    const noDPS = [dummyCharacters[1], dummyCharacters[2], dummyCharacters[3]]
    expect(meetsRoleMinimums(noDPS)).toBe(false)
  })

  it('filters by ownership correctly', () => {
    const owned = new Set(['dps-1', 'sustain-1'])

    // Standard mode: only owned characters
    const filtered = filterByOwnership(dummyCharacters, owned, false)
    expect(filtered.map((c) => c.id)).toEqual(['dps-1', 'sustain-1'])

    // Planning mode: returns all characters
    const planning = filterByOwnership(dummyCharacters, owned, true)
    expect(planning).toHaveLength(dummyCharacters.length)
  })

  it('infers roles cleanly when character has no explicit roles', () => {
    const healerRectifier: Character = {
      id: 'healer-1',
      name: 'Healer One',
      game: 'wuwa',
      element: 'Spectro',
      weaponType: 'Rectifier',
      rarity: 'S',
      roles: [],
      synergyTags: [],
      elementTags: ['spectro'],
      dataComplete: false,
      dataSource: 'test',
    }
    const dpsBroadblade: Character = {
      id: 'dps-broad',
      name: 'DPS Broadblade',
      game: 'wuwa',
      element: 'Fusion',
      weaponType: 'Broadblade',
      rarity: 'S',
      roles: [],
      synergyTags: [],
      elementTags: ['fusion'],
      dataComplete: false,
      dataSource: 'test',
    }
    const subPistols: Character = {
      id: 'sub-pistols',
      name: 'Sub Pistols',
      game: 'wuwa',
      element: 'Aero',
      weaponType: 'Pistols',
      rarity: 'A',
      roles: [],
      synergyTags: [],
      elementTags: ['aero'],
      dataComplete: false,
      dataSource: 'test',
    }

    expect(getEffectiveRoles(healerRectifier)).toContain('sustain')
    expect(getEffectiveRoles(dpsBroadblade)).toContain('main-dps')
    expect(getEffectiveRoles(subPistols)).toContain('sub-dps')

    // Together they form a valid Main DPS + Sub-DPS + Sustain team
    expect(meetsRoleMinimums([healerRectifier, dpsBroadblade, subPistols])).toBe(true)
  })
})
