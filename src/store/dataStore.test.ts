import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { wuwaAdapter } from '@/engine/adapters/wuwa'
import type { ElectronAPI, SyncProgress, UnifiedDataset } from '@/types/electron'
import { subscribeToDataUpdates, useDataStore } from './dataStore'

describe('dataStore', () => {
  const originalNotification = globalThis.Notification

  beforeEach(() => {
    window.api = undefined
    useDataStore.setState({
      error: null,
      isLoading: false,
      isSyncing: false,
      syncProgress: null,
      syncStatus: null,
      syncResult: null,
      syncError: null,
      hasUnreadSyncReport: false,
      isSyncModalOpen: false,
    })
  })

  afterEach(() => {
    globalThis.Notification = originalNotification
  })

  it('uses the bundled adapter data when running in browser mode', async () => {
    await useDataStore.getState().loadData()

    expect(useDataStore.getState().dataset.isSeed).toBe(true)
    expect(useDataStore.getState().dataset.characters).toHaveLength(61)
    expect(useDataStore.getState().dataset.weapons).toHaveLength(87)
    expect(useDataStore.getState().dataset.echoes).toHaveLength(36)
    expect(useDataStore.getState().dataset.bosses).toHaveLength(38)
    expect(Object.keys(useDataStore.getState().dataset.builds ?? {})).toHaveLength(61)
    expect(wuwaAdapter.characters).toHaveLength(61)
    expect(wuwaAdapter.weapons).toHaveLength(87)
    expect(wuwaAdapter.bosses).toHaveLength(38)
  })

  it('loads the active dataset through IPC and updates the store (immutable wuwaAdapter seed)', async () => {
    const dataset: UnifiedDataset = {
      characters: wuwaAdapter.characters.slice(0, 1),
      weapons: wuwaAdapter.weapons.slice(0, 1),
      echoes: wuwaAdapter.equipment.slice(0, 1),
      bosses: wuwaAdapter.bosses.slice(0, 1),
      version: '1.1.0-synced',
      updatedAt: '2026-11-14T00:00:00.000Z',
      isSeed: false,
      conflicts: 2,
    }
    const mockApi: ElectronAPI = {
      loadRoster: vi.fn(),
      saveRoster: vi.fn(),
      getDataStatus: vi.fn(),
      getData: vi.fn().mockResolvedValue({ success: true, data: dataset }),
      restoreSeed: vi.fn(),
      syncData: vi.fn(),
    }
    window.api = mockApi

    await useDataStore.getState().loadData()

    expect(mockApi.getData).toHaveBeenCalledTimes(1)
    expect(useDataStore.getState().dataset.version).toBe('1.1.0-synced')
    expect(useDataStore.getState().dataset.characters).toHaveLength(1)
    expect(useDataStore.getState().dataset.weapons).toHaveLength(1)
    expect(useDataStore.getState().dataset.bosses).toHaveLength(1)
    // wuwaAdapter static exports remain intact as the seed (C5 immutable)
    expect(wuwaAdapter.characters).toHaveLength(61)
    expect(wuwaAdapter.weapons).toHaveLength(87)
  })

  it('restores bundled data through IPC', async () => {
    const mockApi: ElectronAPI = {
      loadRoster: vi.fn(),
      saveRoster: vi.fn(),
      getDataStatus: vi.fn(),
      getData: vi.fn(),
      restoreSeed: vi.fn().mockResolvedValue({
        success: true,
        data: {
          characters: wuwaAdapter.characters.slice(0, 30),
          weapons: wuwaAdapter.weapons,
          echoes: wuwaAdapter.equipment,
          bosses: wuwaAdapter.bosses,
          version: '1.0.0-seed',
          updatedAt: null,
          isSeed: true,
          conflicts: 0,
        },
      }),
      syncData: vi.fn(),
    }
    window.api = mockApi

    await useDataStore.getState().restoreSeed()

    expect(mockApi.restoreSeed).toHaveBeenCalledTimes(1)
    expect(useDataStore.getState().dataset.isSeed).toBe(true)
    expect(useDataStore.getState().error).toBeNull()
  })

  it('tracks live IPC sync progress, handles open-report clicks, and notifies on failure', async () => {
    let progressCb: ((p: SyncProgress) => void) | undefined
    let openReportCb: (() => void) | undefined
    const mockNotifications: Array<{ title: string; body?: string }> = []

    class MockNotification {
      static permission: NotificationPermission = 'granted'
      constructor(title: string, options?: NotificationOptions) {
        mockNotifications.push({ title, body: options?.body })
      }
    }
    globalThis.Notification = MockNotification as unknown as typeof Notification

    const mockApi: ElectronAPI = {
      loadRoster: vi.fn(),
      saveRoster: vi.fn(),
      getDataStatus: vi.fn(),
      getData: vi.fn(),
      restoreSeed: vi.fn(),
      syncData: vi.fn().mockImplementation(async () => {
        progressCb?.({ stage: 'assets', message: 'Caching icons (10/20)...', percent: 75 })
        return {
          success: false,
          reason: 'All external sources unreachable',
          timestamp: '2026-12-01T00:00:00.000Z',
        }
      }),
      onSyncProgress: (cb) => {
        progressCb = cb
        return () => undefined
      },
      onOpenSyncReport: (cb) => {
        openReportCb = cb
        return () => undefined
      },
    }
    window.api = mockApi

    const unsubscribe = subscribeToDataUpdates()
    const result = await useDataStore.getState().startSync()

    expect(result?.success).toBe(false)
    expect(useDataStore.getState().isSyncing).toBe(false)
    expect(useDataStore.getState().syncError).toBe('All external sources unreachable')
    expect(useDataStore.getState().hasUnreadSyncReport).toBe(true)
    // Native Electron handler exists (onOpenSyncReport), so no duplicate browser Notification
    expect(mockNotifications).toHaveLength(0)

    openReportCb?.()
    expect(useDataStore.getState().isSyncModalOpen).toBe(true)
    expect(useDataStore.getState().hasUnreadSyncReport).toBe(false)
    unsubscribe()
  })
})
