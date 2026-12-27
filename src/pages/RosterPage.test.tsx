import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { RosterPage } from './RosterPage'
import { wuwaAdapter } from '@/engine/adapters/wuwa'
import { useRosterStore } from '@/store/rosterStore'
import { applyDataset, useDataStore } from '@/store/dataStore'
import type { Character } from '@/engine/types'

describe('RosterPage Component', () => {
  beforeEach(() => {
    localStorage.clear()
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
  })

  it('renders all characters initially', () => {
    render(<RosterPage adapter={wuwaAdapter} />)
    expect(screen.getByText('Jiyan')).toBeInTheDocument()
    expect(screen.getByText('Verina')).toBeInTheDocument()
    expect(screen.getByText('Jinhsi')).toBeInTheDocument()
  })

  it('filters characters by search keyword', () => {
    render(<RosterPage adapter={wuwaAdapter} />)
    const searchInput = screen.getByPlaceholderText(/Search by resonator name/i)

    fireEvent.change(searchInput, { target: { value: 'Jiyan' } })

    expect(screen.getByText('Jiyan')).toBeInTheDocument()
    expect(screen.queryByText('Verina')).toBeNull()
  })

  it('filters characters by element', () => {
    render(<RosterPage adapter={wuwaAdapter} />)
    const aeroButton = screen.getByRole('button', { name: /Aero/i })
    fireEvent.click(aeroButton)

    expect(screen.getByText('Jiyan')).toBeInTheDocument()
    expect(screen.queryByText('Verina')).toBeNull() // Verina is Spectro
  })

  it('filters characters by owned only', () => {
    render(<RosterPage adapter={wuwaAdapter} />)
    const ownedOnlyBtn = screen.getByRole('button', { name: /Owned Only/i })
    fireEvent.click(ownedOnlyBtn)

    expect(screen.getByText('Jiyan')).toBeInTheDocument()
    expect(screen.queryByText('Verina')).toBeNull() // Verina not owned in state
  })

  it('updates dynamically when a new dataset is applied without touching filters (C5 reactivity)', () => {
    function ReactiveRosterHost() {
      const characters = useDataStore((state) => state.dataset.characters)
      return <RosterPage adapter={{ ...wuwaAdapter, characters }} />
    }

    render(<ReactiveRosterHost />)
    expect(screen.queryByText('New Resonator Test')).toBeNull()

    const currentDataset = useDataStore.getState().dataset
    const newCharacter: Character = {
      id: 'new-resonator-test',
      name: 'New Resonator Test',
      game: 'wuwa',
      element: 'Havoc',
      weaponType: 'Broadblade',
      rarity: 'S',
      roles: ['main-dps'],
      synergyTags: [],
      elementTags: ['havoc'],
      dataComplete: true,
      dataSource: 'Test Source',
      imageUrl: '/images/wuwa/characters/new-resonator-test.svg',
    }

    act(() => {
      applyDataset({
        ...currentDataset,
        characters: [...currentDataset.characters, newCharacter],
      })
    })

    expect(screen.getByText('New Resonator Test')).toBeInTheDocument()
  })
})
