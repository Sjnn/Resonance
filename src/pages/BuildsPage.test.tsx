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

  it('renders a verification-pending template for characters without a verified guide', () => {
    render(
      <BuildsPage
        adapter={wuwaAdapter}
        onSelectCharacterBuild={vi.fn()}
      />
    )

    expect(screen.getAllByText('Pending verification').length).toBeGreaterThan(0)
    expect(screen.queryByText('Guide not available yet')).toBeNull()
  })
})
