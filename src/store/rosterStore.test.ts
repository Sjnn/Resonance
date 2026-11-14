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

  it('safely handles setSequences on unowned characters without creating malformed entries (B-18)', () => {
    const stateBefore = useRosterStore.getState()
    expect(stateBefore.isOwned('wuwa', 'unowned_hero')).toBe(false)

    // Should return unchanged state and NOT create an entry with undefined fields
    useRosterStore.getState().setSequences('wuwa', 'unowned_hero', 3)
    expect(useRosterStore.getState().isOwned('wuwa', 'unowned_hero')).toBe(false)
    expect(useRosterStore.getState().owned.wuwa['unowned_hero']).toBeUndefined()
  })

  it('clamps sequence values strictly between 0 and 6 (B-18)', () => {
    useRosterStore.getState().setOwned('wuwa', 'jiyan', 0)

    useRosterStore.getState().setSequences('wuwa', 'jiyan', 10)
    expect(useRosterStore.getState().owned.wuwa['jiyan'].sequences).toBe(6)

    useRosterStore.getState().setSequences('wuwa', 'jiyan', -5)
    expect(useRosterStore.getState().owned.wuwa['jiyan'].sequences).toBe(0)
  })

  it('preserves equipped weapon and sequence level on repeated setOwned calls (B-19)', () => {
    // Initial ownership with sequences and weapon
    useRosterStore.getState().setOwned('wuwa', 'jiyan', 2, 'verdant-summit')
    expect(useRosterStore.getState().owned.wuwa['jiyan'].sequences).toBe(2)
    expect(useRosterStore.getState().owned.wuwa['jiyan'].weaponId).toBe('verdant-summit')

    // Calling setOwned without sequences/weaponId must NOT reset them
    useRosterStore.getState().setOwned('wuwa', 'jiyan')
    expect(useRosterStore.getState().owned.wuwa['jiyan'].sequences).toBe(2)
    expect(useRosterStore.getState().owned.wuwa['jiyan'].weaponId).toBe('verdant-summit')

    // Calling setOwned with new sequence updates sequence but preserves weapon
    useRosterStore.getState().setOwned('wuwa', 'jiyan', 3)
    expect(useRosterStore.getState().owned.wuwa['jiyan'].sequences).toBe(3)
    expect(useRosterStore.getState().owned.wuwa['jiyan'].weaponId).toBe('verdant-summit')
  })

  it('migrates v0 unversioned state to v1 preserving all existing IDs and structures (B-21)', () => {
    const v0LegacyState = {
      activeGame: 'wuwa',
      owned: {
        wuwa: {
          jiyan: { characterId: 'jiyan', sequences: 2, planningOnly: false, weaponId: 'verdant-summit' },
          'xiangli-yao': { characterId: 'xiangli-yao', sequences: 0, planningOnly: true },
        },
      },
    }

    const persistOptions = (useRosterStore as any).persist?.getOptions?.()
    expect(persistOptions).toBeDefined()
    expect(persistOptions.version).toBe(1)

    // Execute migrate function
    const migrated = persistOptions.migrate(v0LegacyState, 0)
    expect(migrated).toBeDefined()
    expect(migrated.owned.wuwa['jiyan'].characterId).toBe('jiyan')
    expect(migrated.owned.wuwa['jiyan'].sequences).toBe(2)
    expect(migrated.owned.wuwa['jiyan'].weaponId).toBe('verdant-summit')
    expect(migrated.owned.wuwa['xiangli-yao'].characterId).toBe('xiangli-yao')
    expect(migrated.owned.zzz).toEqual({})
    expect(migrated.owned.endfield).toEqual({})
    expect(migrated.owned.nte).toEqual({})

    // Execute merge function
    const merged = persistOptions.merge(migrated, useRosterStore.getState())
    expect(merged.owned.wuwa['jiyan'].characterId).toBe('jiyan')
    expect(merged.activeGame).toBe('wuwa')
  })

  it('exports and imports a validated roster snapshot', () => {
    useRosterStore.getState().setOwned('wuwa', 'jiyan', 2, 'verdant-summit')
    useRosterStore.getState().setActiveGame('zzz')

    const snapshot = useRosterStore.getState().exportSnapshot()
    expect(snapshot.version).toBe(1)
    expect(snapshot.owned.wuwa.jiyan.sequences).toBe(2)

    useRosterStore.getState().clearRoster('wuwa')
    useRosterStore.getState().importSnapshot(snapshot)
    expect(useRosterStore.getState().activeGame).toBe('zzz')
    expect(useRosterStore.getState().owned.wuwa.jiyan.weaponId).toBe('verdant-summit')
  })

  it('rejects malformed roster snapshots without changing state', () => {
    useRosterStore.getState().setOwned('wuwa', 'jiyan')

    expect(() => useRosterStore.getState().importSnapshot({ version: 1 })).toThrow(
      /Invalid roster file/
    )
    expect(useRosterStore.getState().isOwned('wuwa', 'jiyan')).toBe(true)
  })
})
