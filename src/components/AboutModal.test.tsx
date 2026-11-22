import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import { AboutModal } from './AboutModal'
import type { UnifiedDataset } from '@/types/electron'

const mockDataset: UnifiedDataset = {
  version: '1.0.0-seed',
  updatedAt: '2026-11-18T04:22:51.896Z',
  isSeed: true,
  characters: [
    {
      id: 'jiyan',
      name: 'Jiyan',
      game: 'wuwa',
      element: 'Aero',
      weaponType: 'Broadblade',
      rarity: 'S',
      roles: ['main-dps'],
      synergyTags: [],
      elementTags: ['aero'],
      rotationType: 'sustained',
      dataComplete: true,
      dataSource: 'Test Source',
    },
  ],
  weapons: [],
  bosses: [],
  echoes: [],
}

describe('AboutModal', () => {
  it('does not render modal contents when isOpen is false', () => {
    render(<AboutModal isOpen={false} dataset={mockDataset} onClose={vi.fn()} />)
    expect(screen.queryByText('About Resonance')).not.toBeInTheDocument()
  })

  it('renders app info, Kuro Games disclaimer, and data sources attribution when open', () => {
    render(<AboutModal isOpen={true} dataset={mockDataset} onClose={vi.fn()} />)

    // Header & Info
    expect(screen.getByText('About Resonance')).toBeInTheDocument()
    expect(
      screen.getByText('Resonance is not affiliated with, endorsed by, or sponsored by Kuro Games.'),
    ).toBeInTheDocument()

    // Dataset info
    expect(screen.getByText('1.0.0-seed')).toBeInTheDocument()
    expect(screen.getByText(/1 characters, 0 weapons, 0 bosses, and 0 echo sets/)).toBeInTheDocument()

    // Data sources section
    expect(screen.getByText('Data sources')).toBeInTheDocument()

    // Sources and license / term notices
    expect(screen.getByText('WuWa Akademiya')).toBeInTheDocument()
    const termsNotVerified = screen.getAllByText('Terms not verified')
    expect(termsNotVerified.length).toBeGreaterThanOrEqual(2)

    expect(screen.getByText('ArabWuWa')).toBeInTheDocument()
    expect(screen.getByText('non-commercial only')).toBeInTheDocument()

    expect(screen.getByText('Game8')).toBeInTheDocument()

    expect(screen.getByText('yuhkix/wuwa-ids')).toBeInTheDocument()
    expect(screen.getByText('MIT License')).toBeInTheDocument()
    expect(
      screen.getByText(/Copyright \(c\) 2025 Yuhki\. Released under the MIT License\./),
    ).toBeInTheDocument()
  })

  it('calls onClose when close button is clicked', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(<AboutModal isOpen={true} dataset={mockDataset} onClose={onClose} />)

    const closeBtn = screen.getByRole('button', { name: 'Close' })
    await user.click(closeBtn)

    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
