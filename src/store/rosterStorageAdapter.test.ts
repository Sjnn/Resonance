import { describe, it, expect, beforeEach, vi } from 'vitest'
import { rosterStorageAdapter } from './rosterStorageAdapter'
import type { ElectronAPI } from '@/types/electron'

describe('RosterStorageAdapter', () => {
  beforeEach(() => {
    localStorage.clear()
    window.api = undefined
  })

  it('uses localStorage when window.api is undefined (browser mode)', async () => {
    await rosterStorageAdapter.setItem('test-key', JSON.stringify({ state: { hello: 'world' } }))
    const stored = await rosterStorageAdapter.getItem('test-key')
    expect(stored).toBe(JSON.stringify({ state: { hello: 'world' } }))

    await rosterStorageAdapter.removeItem('test-key')
    const cleared = await rosterStorageAdapter.getItem('test-key')
    expect(cleared).toBeNull()
  })

  it('delegates to window.api.loadRoster and saveRoster when in Electron', async () => {
    const mockSave = vi.fn().mockResolvedValue({ success: true })
    const mockLoad = vi.fn().mockResolvedValue({
      success: true,
      data: {
        activeGame: 'wuwa',
        owned: { wuwa: { yinlin: { characterId: 'yinlin', sequences: 1, planningOnly: false } } },
      },
    })

    const mockApi: ElectronAPI = {
      saveRoster: mockSave,
      loadRoster: mockLoad,
      getDataStatus: vi.fn(),
      syncData: vi.fn(),
    }
    window.api = mockApi

    // Test load
    const result = await rosterStorageAdapter.getItem('resonance-roster')
    expect(mockLoad).toHaveBeenCalledTimes(1)
    expect(result).toBeDefined()
    const parsed = JSON.parse(result!)
    expect(parsed.state.owned.wuwa.yinlin.characterId).toBe('yinlin')

    // Test save
    const stateToSave = {
      state: {
        activeGame: 'wuwa',
        owned: { wuwa: { rover: { characterId: 'rover_spectro', sequences: 6, planningOnly: false } } },
      },
      version: 0,
    }
    await rosterStorageAdapter.setItem('resonance-roster', JSON.stringify(stateToSave))
    expect(mockSave).toHaveBeenCalledWith(stateToSave.state)

    // Test remove
    await rosterStorageAdapter.removeItem('resonance-roster')
    expect(mockSave).toHaveBeenCalledWith(
      expect.objectContaining({
        activeGame: 'wuwa',
        owned: { wuwa: {}, zzz: {}, endfield: {}, nte: {} },
      })
    )
  })

  it('handles load error gracefully from window.api', async () => {
    const mockApi: ElectronAPI = {
      saveRoster: vi.fn(),
      loadRoster: vi.fn().mockRejectedValue(new Error('IPC Disconnected')),
      getDataStatus: vi.fn(),
      syncData: vi.fn(),
    }
    window.api = mockApi

    const result = await rosterStorageAdapter.getItem('resonance-roster')
    expect(result).toBeNull()
  })
})
