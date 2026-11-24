import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { TeamsPage } from './TeamsPage'
import { wuwaAdapter } from '@/engine/adapters/wuwa'
import { zzzAdapter } from '@/engine/adapters/zzz'
import { useRosterStore } from '@/store/rosterStore'

describe('TeamsPage Component', () => {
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

  it('renders ComingSoonPage when non-active game adapter is provided', () => {
    render(<TeamsPage adapter={zzzAdapter} />)
    expect(screen.getByText('Database In Development')).toBeInTheDocument()
    expect(screen.getByText('Zenless Zone Zero')).toBeInTheDocument()
  })

  it('renders empty state when roster is empty and planning mode is off', () => {
    render(<TeamsPage adapter={wuwaAdapter} />)
    expect(screen.getByText(/No Characters Marked as Owned/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Enable Planning Mode/i })).toBeInTheDocument()
  })

  it('generates teams when Planning Mode is enabled', () => {
    render(<TeamsPage adapter={wuwaAdapter} />)
    const planningBtn = screen.getByRole('button', { name: /Enable Planning Mode/i })
    fireEvent.click(planningBtn)

    // Should now generate teams
    expect(screen.getByText(/Team 1/i)).toBeInTheDocument()

    // Expand breakdown to view scoring modules
    const viewBreakdownBtn = screen.getByRole('button', { name: /View Breakdown/i })
    fireEvent.click(viewBreakdownBtn)
    expect(screen.getByText(/Role Coverage/i)).toBeInTheDocument()
  })

  it('generates teams when sufficient characters are owned', () => {
    useRosterStore.setState({
      owned: {
        wuwa: {
          jiyan: { characterId: 'jiyan', sequences: 0, planningOnly: false },
          mortefi: { characterId: 'mortefi', sequences: 0, planningOnly: false },
          verina: { characterId: 'verina', sequences: 0, planningOnly: false },
        },
        zzz: {},
        endfield: {},
        nte: {},
      },
      activeGame: 'wuwa',
    })

    render(<TeamsPage adapter={wuwaAdapter} />)

    expect(screen.getByText(/Team 1/i)).toBeInTheDocument()
    expect(screen.getByText('Jiyan')).toBeInTheDocument()
    expect(screen.getByText('Mortefi')).toBeInTheDocument()
    expect(screen.getByText('Verina')).toBeInTheDocument()
  })

  it('generates teams when owned characters are from non-build roster', () => {
    useRosterStore.setState({
      owned: {
        wuwa: {
          camellya: { characterId: 'camellya', sequences: 0, planningOnly: false },
          danjin: { characterId: 'danjin', sequences: 0, planningOnly: false },
          youhu: { characterId: 'youhu', sequences: 0, planningOnly: false },
        },
        zzz: {},
        endfield: {},
        nte: {},
      },
      activeGame: 'wuwa',
    })

    render(<TeamsPage adapter={wuwaAdapter} />)

    expect(screen.getByText(/Team 1/i)).toBeInTheDocument()
    expect(screen.getByText('Camellya')).toBeInTheDocument()
    expect(screen.getByText('Danjin')).toBeInTheDocument()
    expect(screen.getByText('Youhu')).toBeInTheDocument()
  })
})
