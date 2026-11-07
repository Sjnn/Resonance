import { describe, it, expect, beforeEach } from 'vitest'
import { useRosterStore } from './rosterStore'

describe('Roster Store & State Persistence', () => {
  beforeEach(() => {
    localStorage.clear()
    useRosterStore.setState({
      owned: {
        wuwa: {},
        zzz: {},
        endfield: {},
        nte: {},
      },
      activeGame: 'wuwa',
    })
  })

  it('toggles character ownership and updates count', () => {
    expect(useRosterStore.getState().isOwned('wuwa', 'jiyan')).toBe(false)
    useRosterStore.getState().toggleOwned('wuwa', 'jiyan')
    expect(useRosterStore.getState().isOwned('wuwa', 'jiyan')).toBe(true)
    expect(useRosterStore.getState().getOwnedIds('wuwa').has('jiyan')).toBe(true)

    useRosterStore.getState().toggleOwned('wuwa', 'jiyan')
    expect(useRosterStore.getState().isOwned('wuwa', 'jiyan')).toBe(false)
  })

  it('isolates state per game', () => {
    useRosterStore.getState().setOwned('wuwa', 'jiyan')
    expect(useRosterStore.getState().isOwned('wuwa', 'jiyan')).toBe(true)
    expect(useRosterStore.getState().isOwned('zzz', 'jiyan')).toBe(false)
    expect(useRosterStore.getState().getOwnedIds('zzz').size).toBe(0)
  })

  it('manages sequence / constellation levels', () => {
    useRosterStore.getState().setOwned('wuwa', 'jinhsi', 0)
    expect(useRosterStore.getState().owned.wuwa['jinhsi'].sequences).toBe(0)

    useRosterStore.getState().setSequences('wuwa', 'jinhsi', 2)
    expect(useRosterStore.getState().owned.wuwa['jinhsi'].sequences).toBe(2)
  })

  it('switches active game correctly', () => {
    expect(useRosterStore.getState().activeGame).toBe('wuwa')
    useRosterStore.getState().setActiveGame('zzz')
    expect(useRosterStore.getState().activeGame).toBe('zzz')
  })

  it('assigns and updates equipped weapon for a character', () => {
    useRosterStore.getState().setOwned('wuwa', 'jiyan', 0)
    expect(useRosterStore.getState().getEquippedWeapon('wuwa', 'jiyan')).toBeUndefined()

    useRosterStore.getState().setEquippedWeapon('wuwa', 'jiyan', 'verdant-summit')
    expect(useRosterStore.getState().getEquippedWeapon('wuwa', 'jiyan')).toBe('verdant-summit')
    expect(useRosterStore.getState().owned.wuwa['jiyan'].weaponId).toBe('verdant-summit')

    // Unequip
    useRosterStore.getState().setEquippedWeapon('wuwa', 'jiyan', undefined)
    expect(useRosterStore.getState().getEquippedWeapon('wuwa', 'jiyan')).toBeUndefined()
  })
})
