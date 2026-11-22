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

  it('renders "Guide not available yet" for characters in CHARACTERS_WITHOUT_BUILD, and build details for characters with verified guides (C6)', () => {
    render(
      <BuildsPage
        adapter={wuwaAdapter}
        onSelectCharacterBuild={vi.fn()}
      />
    )

    // Characters without a verified guide must display "Guide not available yet"
    expect(screen.getAllByText('Guide not available yet').length).toBeGreaterThan(0)
    // No fake "Pending verification" strings anywhere
    expect(screen.queryByText('Pending verification')).toBeNull()

    // Filter to Camellya (in CHARACTERS_WITHOUT_BUILD)
    const searchInput = screen.getByPlaceholderText(/Search by resonator name/i)
    fireEvent.change(searchInput, { target: { value: 'Camellya' } })
    expect(screen.getByText('Camellya')).toBeInTheDocument()
    expect(screen.getByText('Guide not available yet')).toBeInTheDocument()
    expect(screen.queryByText(/Weapon:/i)).toBeNull()

    // Filter to Jiyan (has verified build)
    fireEvent.change(searchInput, { target: { value: 'Jiyan' } })
    expect(screen.getByText('Jiyan')).toBeInTheDocument()
    expect(screen.queryByText('Guide not available yet')).toBeNull()
    expect(screen.getByText(/Weapon:/i)).toBeInTheDocument()
    expect(screen.getByText('Verdant Summit')).toBeInTheDocument()
  })
})
