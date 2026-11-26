import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MaterialsPage } from './MaterialsPage'
import { wuwaAdapter } from '@/engine/adapters/wuwa'
import { useRosterStore } from '@/store/rosterStore'
import type { GameAdapter } from '@/engine/GameAdapter'

describe('MaterialsPage Component', () => {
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

  it('renders empty state when no characters are owned', () => {
    render(<MaterialsPage adapter={wuwaAdapter} />)

    expect(screen.getByText('No Material Requirements')).toBeInTheDocument()
    expect(screen.getByText(/Add characters to your roster to see their ascension material requirements/i)).toBeInTheDocument()
  })

  it('renders aggregated materials when characters are owned', () => {
    useRosterStore.setState({
      owned: {
        wuwa: {
          jiyan: { characterId: 'jiyan', sequences: 0, planningOnly: false },
          verina: { characterId: 'verina', sequences: 0, planningOnly: false },
        },
        zzz: {},
        endfield: {},
        nte: {},
      },
      activeGame: 'wuwa',
    })

    render(<MaterialsPage adapter={wuwaAdapter} />)

    // Jiyan materials
    expect(screen.getByText('Roaring Grief')).toBeInTheDocument()
    expect(screen.getByText('Coriolus')).toBeInTheDocument()

    // Verina materials
    expect(screen.getByText('Howler Core')).toBeInTheDocument()
    expect(screen.getByText('Belle Poppy')).toBeInTheDocument()

    // Category headings
    expect(screen.getByText('World Boss Materials')).toBeInTheDocument()
    expect(screen.getByText('Regional Specialties')).toBeInTheDocument()
    expect(screen.getByText('Forgery Domain Materials')).toBeInTheDocument()
    expect(screen.getByText('Weekly Challenge Drops')).toBeInTheDocument()
  })

  it('correctly aggregates shared materials across multiple owned characters', () => {
    useRosterStore.setState({
      owned: {
        wuwa: {
          jiyan: { characterId: 'jiyan', sequences: 0, planningOnly: false },
          mortefi: { characterId: 'mortefi', sequences: 0, planningOnly: false },
        },
        zzz: {},
        endfield: {},
        nte: {},
      },
      activeGame: 'wuwa',
    })

    render(<MaterialsPage adapter={wuwaAdapter} />)

    // Both Jiyan and Mortefi require Coriolus
    expect(screen.getByText('Coriolus')).toBeInTheDocument()
    // Farming efficiency banner should detect shared material
    expect(screen.getByText(/Farming Efficiency Insight/i)).toBeInTheDocument()
    expect(screen.getByText(/shared between multiple characters/i)).toBeInTheDocument()
  })

  it('displays summary metrics correctly', () => {
    useRosterStore.setState({
      owned: {
        wuwa: {
          jiyan: { characterId: 'jiyan', sequences: 0, planningOnly: false },
        },
        zzz: {},
        endfield: {},
        nte: {},
      },
      activeGame: 'wuwa',
    })

    render(<MaterialsPage adapter={wuwaAdapter} />)

    expect(screen.getByText(/Tracked:/i)).toBeInTheDocument()
    expect(screen.getByText(/Unique Materials:/i)).toBeInTheDocument()
  })

  it('renders ComingSoonPage for non-active game adapters', () => {
    const inactiveAdapter: GameAdapter = {
      ...wuwaAdapter,
      meta: {
        ...wuwaAdapter.meta,
        id: 'zzz',
        status: 'COMING_SOON',
      },
    }

    render(<MaterialsPage adapter={inactiveAdapter} />)
    expect(screen.getByText(/Database In Development/i)).toBeInTheDocument()
    expect(screen.getByText(/Switch to Wuthering Waves/i)).toBeInTheDocument()
  })

  it('skips owned characters without builds/material data without error (C6)', () => {
    useRosterStore.setState({
      owned: {
        wuwa: {
          camellya: { characterId: 'camellya', sequences: 0, planningOnly: false },
          jiyan: { characterId: 'jiyan', sequences: 0, planningOnly: false },
        },
        zzz: {},
        endfield: {},
        nte: {},
      },
      activeGame: 'wuwa',
    })

    render(<MaterialsPage adapter={wuwaAdapter} />)
    expect(screen.getByText('Roaring Grief')).toBeInTheDocument()
    expect(screen.queryByText('NonExistentCharacter')).toBeNull()
  })
})
