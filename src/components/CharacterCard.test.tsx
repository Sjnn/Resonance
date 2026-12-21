import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { CharacterCard } from './CharacterCard'
import type { Character } from '@/engine/types'

const mockCharacter: Character = {
  id: 'jiyan',
  name: 'Jiyan',
  imageUrl: '/images/wuwa/characters/Jiyan.png',
  game: 'wuwa',
  element: 'Aero',
  weaponType: 'Broadblade',
  rarity: 'S',
  roles: ['main-dps'],
  synergyTags: ['aero-dmg'],
  elementTags: ['aero'],
  dataComplete: true,
  dataSource: 'test',
}

describe('CharacterCard Component', () => {
  it('renders unowned character with Add to Roster button', () => {
    const onToggle = vi.fn()
    render(
      <CharacterCard
        character={mockCharacter}
        isOwned={false}
        onToggleOwned={onToggle}
      />
    )

    expect(screen.getByText('Jiyan')).toBeInTheDocument()
    expect(screen.getByLabelText('Aero')).toBeInTheDocument()
    expect(screen.getByText('S-RANK')).toBeInTheDocument()
    const addButton = screen.getByText(/Add to Roster/i)
    expect(addButton).toBeInTheDocument()

    fireEvent.click(addButton)
    expect(onToggle).toHaveBeenCalledTimes(1)
  })

  it('renders owned character with Owned state indicator and sequence stepper', () => {
    const onChangeSeq = vi.fn()
    render(
      <CharacterCard
        character={mockCharacter}
        isOwned={true}
        sequences={2}
        onChangeSequences={onChangeSeq}
        onToggleOwned={vi.fn()}
      />
    )

    expect(screen.getByText(/Owned/i)).toBeInTheDocument()
    expect(screen.getByText('S2')).toBeInTheDocument()

    const increaseBtn = screen.getByRole('button', { name: /increase sequence/i })
    fireEvent.click(increaseBtn)
    expect(onChangeSeq).toHaveBeenCalledWith(3)
  })

  it('renders equipped weapon slot and triggers onEquipWeapon when clicked', () => {
    const onEquip = vi.fn()
    render(
      <CharacterCard
        character={mockCharacter}
        isOwned={true}
        onEquipWeapon={onEquip}
      />
    )

    const equipSlot = screen.getByText(/Equip Weapon\.\.\./i)
    expect(equipSlot).toBeInTheDocument()
    fireEvent.click(equipSlot)
    expect(onEquip).toHaveBeenCalledTimes(1)
  })

  it('gracefully renders CSS placeholder when image is absent or errors', () => {
    const noImageChar: Character = {
      ...mockCharacter,
      id: 'test-no-image',
      name: 'NoImageHero',
      imageUrl: undefined,
      element: 'Havoc',
    }

    render(<CharacterCard character={noImageChar} isOwned={false} />)
    fireEvent.error(screen.getByRole('img'))

    // Check that character initial 'N' is displayed inside procedural avatar
    expect(screen.getByText('N')).toBeInTheDocument()
    // Element name displayed
    expect(screen.getAllByText('Havoc').length).toBeGreaterThan(0)
    // No broken image element rendered
    expect(screen.queryByRole('img')).toBeNull()
  })

  it('renders compact mode correctly for team cards', () => {
    render(
      <CharacterCard
        character={mockCharacter}
        isOwned={true}
        sequences={1}
        compact={true}
      />
    )

    expect(screen.getByText('Jiyan')).toBeInTheDocument()
    expect(screen.getByText('S1')).toBeInTheDocument()
    expect(screen.getByLabelText('Aero')).toBeInTheDocument()
    expect(screen.getByText('main dps')).toBeInTheDocument()
  })

  it('labels characters whose dataset fields are not fully verified', () => {
    render(
      <CharacterCard
        character={{ ...mockCharacter, dataComplete: false }}
        isOwned={false}
      />
    )

    expect(screen.getAllByText('Unverified data').length).toBeGreaterThan(0)
  })

  it('resets image fallback when the character image changes', () => {
    const { rerender } = render(<CharacterCard character={mockCharacter} />)
    fireEvent.error(screen.getByRole('img'))
    fireEvent.error(screen.getByRole('img'))
    expect(screen.queryByRole('img')).toBeNull()

    rerender(
      <CharacterCard
        character={{ ...mockCharacter, imageUrl: '/images/wuwa/characters/Changli.png' }}
      />
    )
    expect(screen.getByRole('img')).toHaveAttribute('src', './images/wuwa/characters/Changli.png')
  })

  it('renders Unknown weapon safely when equippedWeaponId is not found in weapons catalog', () => {
    render(
      <CharacterCard
        character={mockCharacter}
        isOwned={true}
        equippedWeapon={undefined}
        equippedWeaponId="removed-weapon-id"
        onEquipWeapon={vi.fn()}
      />
    )

    expect(screen.getByText('Unknown weapon')).toBeInTheDocument()
  })
})
