import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { SyncModal } from './SyncModal'
import type { ElectronAPI } from '@/types/electron'

describe('SyncModal Component', () => {
  beforeEach(() => {
    window.api = undefined
  })

  it('does not render when isOpen is false', () => {
    const { container } = render(<SyncModal isOpen={false} onClose={vi.fn()} />)
    expect(container.firstChild).toBeNull()
  })

  it('renders dataset entity status and protection guarantee', () => {
    render(<SyncModal isOpen={true} onClose={vi.fn()} />)

    expect(screen.getByText('Data Synchronization')).toBeDefined()
    expect(screen.getByText(/User Roster & Ownership Protected/i)).toBeDefined()
    expect(screen.getByText('Characters')).toBeDefined()
    expect(screen.getByText('Weapons')).toBeDefined()
  })

  it('triggers sync, calls window.api.syncData, and renders per-source status badges', async () => {
    const mockSyncData = vi.fn().mockResolvedValue({
      success: true,
      timestamp: new Date().toISOString(),
      sources: [
        { name: 'WuWa Akademiya', status: 'Success', count: 60 },
        { name: 'ArabWuWa', status: 'Success', count: 61 },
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
    })
  })

  it('invokes onClose when Done or Close button is clicked', () => {
    const handleClose = vi.fn()
    render(<SyncModal isOpen={true} onClose={handleClose} />)

    const doneButton = screen.getByRole('button', { name: /Done/i })
    fireEvent.click(doneButton)
    expect(handleClose).toHaveBeenCalledTimes(1)
  })
})
