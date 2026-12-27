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

    // Stats
    expect(screen.getByText('Crit Rate / Crit DMG')).toBeInTheDocument()
    expect(screen.getByText('Aero DMG')).toBeInTheDocument()

    // Ascension materials
    expect(screen.getByText(/Ascension & Progression Materials/i)).toBeInTheDocument()
    expect(screen.getByText('Roaring Grief')).toBeInTheDocument()
    expect(screen.getByText('Coriolus')).toBeInTheDocument()
    expect(screen.getByText('Waveworn Residue')).toBeInTheDocument()
    expect(screen.getByText('Monument Bell')).toBeInTheDocument()

    // Missing optional fields collapsed into a single compact notice line
    const notice = screen.getByTestId('missing-optional-fields-notice')
    expect(notice).toHaveTextContent(/Data not available yet/i)
    expect(notice).toHaveTextContent(/role summary/i)
    expect(notice).toHaveTextContent(/main echo skill/i)
    expect(notice).toHaveTextContent(/skill priority/i)
    expect(notice).toHaveTextContent(/rotation guide/i)
    expect(screen.queryByText(/Skill Level Priority/i)).toBeNull()
    expect(screen.queryByText(/Combat Rotation Guide/i)).toBeNull()

    // Owner Curated badge
    expect(screen.getByText('Owner Curated')).toBeInTheDocument()

    // Close button
    const closeBtn = screen.getByRole('button', { name: /close modal/i })
    fireEvent.click(closeBtn)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('renders individual optional sections when data is present and hides compact notice', () => {
    render(
      <BuildDetailModal
        character={character}
        build={{
          ...build,
          roleSummary: 'Primary Aero Heavy Attack carry.',
          bestEchoSets: [
            {
              setName: 'Sierra Gale',
              description: '2pc Aero DMG +10%',
              mainEchoSkill: 'Feilian Beringal (Aero DMG)',
            },
          ],
          skillPriority: ['Resonance Liberation', 'Forte Circuit'],
          rotationGuide: {
            overview: 'Build Concerto then unleash Liberation.',
            steps: ['Intro into Jiyan', 'Cast Liberation'],
          },
        }}
        isOpen={true}
        onClose={vi.fn()}
      />
    )

    expect(screen.queryByTestId('missing-optional-fields-notice')).toBeNull()
    expect(screen.getByText('Primary Aero Heavy Attack carry.')).toBeInTheDocument()
    expect(screen.getByText('Feilian Beringal (Aero DMG)')).toBeInTheDocument()
    expect(screen.getByText(/Skill Level Priority/i)).toBeInTheDocument()
    expect(screen.getByText(/Combat Rotation Guide/i)).toBeInTheDocument()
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
