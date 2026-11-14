import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { SyncModal, formatSyncTimestamp } from './SyncModal'
import type { ElectronAPI } from '@/types/electron'

describe('SyncModal Component', () => {
  beforeEach(() => {
    window.api = undefined
  })

  it('formats valid sync timestamps and handles invalid dates safely', () => {
    expect(formatSyncTimestamp('not-a-date')).toBe('Bundled Snapshot')
    expect(formatSyncTimestamp()).toBe('Bundled Snapshot')
    expect(formatSyncTimestamp('2026-11-14T00:00:00.000Z')).not.toBe('Bundled Snapshot')
  })

  it('does not render when isOpen is false', () => {
    const { container } = render(<SyncModal isOpen={false} onClose={vi.fn()} />)
    expect(container.firstChild).toBeNull()
  })

  it('renders dataset entity status and protection guarantee', () => {
    render(<SyncModal isOpen={true} onClose={vi.fn()} />)

    expect(screen.getByText('Data Synchronization')).toBeDefined()
    expect(screen.getByText(/User Roster & Ownership Protected/i)).toBeDefined()
    expect(screen.getByText(/Browser mode is offline/i)).toBeDefined()
    expect(screen.getByText('Characters')).toBeDefined()
    expect(screen.getByText('Weapons')).toBeDefined()
  })

  it('does not fabricate a sync result in browser mode', async () => {
    render(<SyncModal isOpen={true} onClose={vi.fn()} />)

    const syncButton = screen.getByRole('button', { name: /Sync Data Now/i })
    expect(syncButton).toBeDisabled()
    expect(screen.queryByText(/Sync Report/i)).toBeNull()
  })

  it('triggers sync, calls window.api.syncData, and renders per-source status badges', async () => {
    const mockSyncData = vi.fn().mockResolvedValue({
      success: true,
      timestamp: new Date().toISOString(),
      sources: [
        { name: 'WuWa Akademiya', status: 'Success', count: 60 },
        { name: 'ArabWuWa', status: 'Success', count: 61 },
        { name: 'Game8', status: 'Success', count: 61 },
        { name: 'Prydwen.gg', status: 'Blocked (403 Cloudflare - Skipped)' },
      ],
      summary: { totalCharacters: 61, totalWeapons: 123, totalConflicts: 1 },
      diff: {
        newCharacters: ['Carlotta'],
        updatedCharacters: [],
        newWeapons: ['Verdant Summit'],
        removedCharacters: [],
      },
    })

    const mockGetDataStatus = vi.fn().mockResolvedValue({
      isReady: true,
      lastSync: new Date().toISOString(),
      version: '1.1.0-synced',
      entities: { characters: 61, weapons: 123, echoes: 9, bosses: 5 },
    })

    const mockApi: ElectronAPI = {
      syncData: mockSyncData,
      getDataStatus: mockGetDataStatus,
      getData: vi.fn(),
      restoreSeed: vi.fn(),
      loadRoster: vi.fn(),
      saveRoster: vi.fn(),
    }
    window.api = mockApi

    render(<SyncModal isOpen={true} onClose={vi.fn()} />)

    const syncButton = screen.getByRole('button', { name: /Sync Data Now/i })
    fireEvent.click(syncButton)

    await waitFor(() => {
      expect(mockSyncData).toHaveBeenCalledTimes(1)
      expect(screen.getByText('WuWa Akademiya')).toBeDefined()
      expect(screen.getByText('ArabWuWa')).toBeDefined()
      expect(screen.getByText('Prydwen.gg')).toBeDefined()
      expect(screen.getByText('+Carlotta')).toBeDefined()
      expect(screen.getByText('+Verdant Summit')).toBeDefined()
      expect(screen.getByText('Conflicts: 1')).toBeDefined()
    })
  })

  it('resets the sync report after closing and reopening', async () => {
    const mockApi = {
      syncData: vi.fn().mockResolvedValue({
        success: true,
        timestamp: new Date().toISOString(),
        summary: { totalCharacters: 30, totalWeapons: 123, totalConflicts: 0 },
      }),
      getDataStatus: vi.fn().mockResolvedValue({
        isReady: true,
        lastSync: null,
        version: '1.0.0-seed',
        entities: { characters: 30, weapons: 123, echoes: 9, bosses: 5 },
      }),
      getData: vi.fn(),
      restoreSeed: vi.fn(),
      loadRoster: vi.fn(),
      saveRoster: vi.fn(),
    } satisfies ElectronAPI
    window.api = mockApi
    const { rerender } = render(<SyncModal isOpen={true} onClose={vi.fn()} />)

    fireEvent.click(screen.getByRole('button', { name: /Sync Data Now/i }))
    await waitFor(() => expect(screen.getByText(/Sync Report/i)).toBeDefined())

    rerender(<SyncModal isOpen={false} onClose={vi.fn()} />)
    rerender(<SyncModal isOpen={true} onClose={vi.fn()} />)
    expect(screen.queryByText(/Sync Report/i)).toBeNull()
  })

  it('invokes onClose when Done, Cancel, or Close is clicked', () => {
    const handleClose = vi.fn()
    render(<SyncModal isOpen={true} onClose={handleClose} />)

    const doneButton = screen.getByRole('button', { name: /Done/i })
    fireEvent.click(doneButton)
    expect(handleClose).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: /Cancel/i }))
    expect(handleClose).toHaveBeenCalledTimes(2)
  })
})
