import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { BossPage } from './BossPage'
import { wuwaAdapter } from '@/engine/adapters/wuwa'
import { useRosterStore } from '@/store/rosterStore'
import type { Boss } from '@/engine/types'
import type { GameAdapter } from '@/engine/GameAdapter'

describe('BossPage Component', () => {
  beforeEach(() => {
    localStorage.clear()
    useRosterStore.setState({
      owned: {
        wuwa: {
          jinhsi: { characterId: 'jinhsi', sequences: 0, planningOnly: false },
          rover_spectro: { characterId: 'rover-spectro', sequences: 0, planningOnly: false },
          verina: { characterId: 'verina', sequences: 0, planningOnly: false },
        },
        zzz: {},
        endfield: {},
        nte: {},
      },
      activeGame: 'wuwa',
    })
  })

  it('renders boss list with weaknesses', () => {
    render(<BossPage adapter={wuwaAdapter} />)
    expect(screen.getAllByText('Crownless').length).toBeGreaterThan(0)
    expect(screen.getByText('Dreamless')).toBeInTheDocument()
    expect(screen.getByText('Thundering Mephis')).toBeInTheDocument()
  })

  it('displays tactical strategy section with honest fallback when upstream tactics are unavailable', () => {
    render(<BossPage adapter={wuwaAdapter} />)
    fireEvent.click(screen.getByRole('button', { name: /^Crownless/i }))
    expect(screen.getByText(/Tactical Strategy & Encounter Mechanics/i)).toBeInTheDocument()
    expect(screen.getAllByText('Data not available yet').length).toBeGreaterThan(0)
  })

  it('switches active boss on click', () => {
    render(<BossPage adapter={wuwaAdapter} />)
    const dreamlessBtn = screen.getByRole('button', { name: /Dreamless/i })
    fireEvent.click(dreamlessBtn)

    expect(screen.getByRole('heading', { level: 2, name: 'Dreamless' })).toBeInTheDocument()
  })

  it('triggers navigation to builder with boss setup', () => {
    const onNavigate = vi.fn()
    render(
      <BossPage
        adapter={wuwaAdapter}
        onNavigateToBuilderWithBoss={onNavigate}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: /^Crownless/i }))
    const openBtn = screen.getByRole('button', { name: /Open in Optimizer/i })
    fireEvent.click(openBtn)
    expect(onNavigate).toHaveBeenCalledWith('crownless')
  })

  it('renders partial synced boss records without crashing', () => {
    const partialBoss: Boss = {
      id: 'partial-boss',
      name: 'Partial Boss',
      game: 'wuwa',
      dataSource: 'fixture',
    } as Boss
    const partialAdapter = {
      ...wuwaAdapter,
      bosses: [partialBoss],
    } as GameAdapter

    expect(() => render(<BossPage adapter={partialAdapter} />)).not.toThrow()
    expect(screen.getAllByText('Partial Boss').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Data not available yet').length).toBeGreaterThan(0)
  })

  it('displays real boss metadata instead of Calamity Class and shows empty-search state', () => {
    render(<BossPage adapter={wuwaAdapter} />)
    fireEvent.click(screen.getByRole('button', { name: /^Crownless/i }))

    expect(screen.queryByText('Calamity Class')).toBeNull()
    expect(screen.getByText(/Cost 4/i)).toBeInTheDocument()

    const searchInput = screen.getByPlaceholderText(/Search bosses/i)
    fireEvent.change(searchInput, { target: { value: 'zzzz-no-such-boss' } })

    expect(screen.getByText('No Bosses Found')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Clear search/i }))
    expect(screen.getAllByText('Crownless').length).toBeGreaterThan(0)
  })
})
