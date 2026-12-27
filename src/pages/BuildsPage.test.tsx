import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { BuildsPage } from './BuildsPage'
import { wuwaAdapter } from '@/engine/adapters/wuwa'

describe('BuildsPage Component', () => {
  it('renders list of character build cards', () => {
    render(
      <BuildsPage
        adapter={wuwaAdapter}
        onSelectCharacterBuild={vi.fn()}
      />
    )

    expect(screen.getByText('Jiyan')).toBeInTheDocument()
    expect(screen.getByText('Jinhsi')).toBeInTheDocument()
    expect(screen.getByText('Verina')).toBeInTheDocument()
  })

  it('filters builds by search query', () => {
    render(
      <BuildsPage
        adapter={wuwaAdapter}
        onSelectCharacterBuild={vi.fn()}
      />
    )

    const searchInput = screen.getByPlaceholderText(/Search by resonator name/i)
    fireEvent.change(searchInput, { target: { value: 'Verina' } })

    expect(screen.getByText('Verina')).toBeInTheDocument()
    expect(screen.queryByText('Jiyan')).toBeNull()
  })

  it('triggers onSelectCharacterBuild when view button is clicked', () => {
    const onSelect = vi.fn()
    render(
      <BuildsPage
        adapter={wuwaAdapter}
        onSelectCharacterBuild={onSelect}
      />
    )

    const viewButtons = screen.getAllByRole('button', { name: /View Full Build & Rotation/i })
    expect(viewButtons.length).toBeGreaterThan(0)

    fireEvent.click(viewButtons[0])
    expect(onSelect).toHaveBeenCalledTimes(1)
  })

  it('renders build details for all 61 resonators and "Guide not available yet" when a build is omitted', () => {
    render(
      <BuildsPage
        adapter={wuwaAdapter}
        onSelectCharacterBuild={vi.fn()}
      />
    )

    // All 61 resonators now have verified builds
    expect(screen.queryByText('Guide not available yet')).toBeNull()
    expect(screen.queryByText('Pending verification')).toBeNull()

    // Filter to Camellya
    const searchInput = screen.getByPlaceholderText(/Search by resonator name/i)
    fireEvent.change(searchInput, { target: { value: 'Camellya' } })
    expect(screen.getByText('Camellya')).toBeInTheDocument()
    expect(screen.getByText('Red Spring')).toBeInTheDocument()

    // Filter to Jiyan
    fireEvent.change(searchInput, { target: { value: 'Jiyan' } })
    expect(screen.getByText('Jiyan')).toBeInTheDocument()
    expect(screen.getByText(/Weapon:/i)).toBeInTheDocument()
    expect(screen.getByText('Verdant Summit')).toBeInTheDocument()

    // Verify empty-build fallback still works honestly when an adapter lacks a build
    const adapterWithoutBuilds = { ...wuwaAdapter, builds: {} }
    render(
      <BuildsPage
        adapter={adapterWithoutBuilds}
        onSelectCharacterBuild={vi.fn()}
      />
    )
    expect(screen.getAllByText('Guide not available yet').length).toBeGreaterThan(0)
  })

  it('shows Owner Curated Guides header and empty-search state with reset action', () => {
    render(
      <BuildsPage
        adapter={wuwaAdapter}
        onSelectCharacterBuild={vi.fn()}
      />
    )

    expect(screen.getByText('Owner Curated Guides')).toBeInTheDocument()

    const searchInput = screen.getByPlaceholderText(/Search by resonator name/i)
    fireEvent.change(searchInput, { target: { value: 'zzzz-no-such-resonator' } })

    expect(screen.getByText('No Build Guides Found')).toBeInTheDocument()
    const resetBtn = screen.getAllByRole('button', { name: /Reset filters/i })[0]
    fireEvent.click(resetBtn)
    expect(screen.getByText('Jiyan')).toBeInTheDocument()
  })
})
