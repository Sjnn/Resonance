import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { BuildDetailModal } from './BuildDetailModal'
import { wuwaCharacters } from '@/engine/adapters/wuwa/characters'
import { wuwaBuilds } from '@/engine/adapters/wuwa/builds'

describe('BuildDetailModal Component', () => {
  const character = wuwaCharacters.find((c) => c.id === 'jiyan')!
  const build = wuwaBuilds['jiyan']

  it('renders nothing when isOpen is false', () => {
    const { container } = render(
      <BuildDetailModal
        character={character}
        build={build}
        isOpen={false}
        onClose={vi.fn()}
      />
    )
    expect(container.firstChild).toBeNull()
  })

  it('renders complete build data when isOpen is true', () => {
    const onClose = vi.fn()
    render(
      <BuildDetailModal
        character={character}
        build={build}
        isOpen={true}
        onClose={onClose}
      />
    )

    // Character info
    expect(screen.getByText('Jiyan')).toBeInTheDocument()
    expect(screen.getAllByText(/Aero/i).length).toBeGreaterThan(0)

    // Weapon recs
    expect(screen.getByText('Verdant Summit')).toBeInTheDocument()
    expect(screen.getByText('Lustrous Razor')).toBeInTheDocument()

    // Echo set
    expect(screen.getAllByText(/Sierra Gale/i).length).toBeGreaterThan(0)
    expect(screen.getAllByText('Data not available yet').length).toBeGreaterThan(0)

    // Stats
    expect(screen.getByText('Crit Rate / Crit DMG')).toBeInTheDocument()
    expect(screen.getByText('Aero DMG')).toBeInTheDocument()

    // Ascension materials
    expect(screen.getByText(/Ascension & Progression Materials/i)).toBeInTheDocument()
    expect(screen.getByText('Roaring Grief')).toBeInTheDocument()
    expect(screen.getByText('Coriolus')).toBeInTheDocument()
    expect(screen.getByText('Waveworn Residue')).toBeInTheDocument()
    expect(screen.getByText('Monument Bell')).toBeInTheDocument()

    // Combat rotation & Owner Curated badge
    expect(screen.getByText(/Combat Rotation Guide/i)).toBeInTheDocument()
    expect(screen.getByText('Owner Curated')).toBeInTheDocument()

    // Close button
    const closeBtn = screen.getByRole('button', { name: /close modal/i })
    fireEvent.click(closeBtn)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('renders "Guide not available yet" and no weapon/echo/stat/rotation sections when build is undefined (C6)', () => {
    const camellya = wuwaCharacters.find((c) => c.id === 'camellya') || character
    render(
      <BuildDetailModal
        character={camellya}
        build={undefined}
        isOpen={true}
        onClose={vi.fn()}
      />
    )

    expect(screen.getByText('Guide not available yet')).toBeInTheDocument()
    expect(screen.queryByText(/Weapon Recommendations/i)).toBeNull()
    expect(screen.queryByText(/Echo Sonata Sets/i)).toBeNull()
    expect(screen.queryByText(/Echo Stat Priorities/i)).toBeNull()
    expect(screen.queryByText(/Skill Level Priority/i)).toBeNull()
    expect(screen.queryByText(/Ascension & Progression Materials/i)).toBeNull()
    expect(screen.queryByText(/Combat Rotation Guide/i)).toBeNull()
    expect(screen.queryByText(/Source:/i)).toBeNull()
  })
})
