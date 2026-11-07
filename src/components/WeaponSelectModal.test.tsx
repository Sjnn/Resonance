import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { WeaponSelectModal } from './WeaponSelectModal'
import { wuwaCharacters } from '@/engine/adapters/wuwa/characters'
import { wuwaWeapons } from '@/engine/adapters/wuwa/weapons'

describe('WeaponSelectModal Component', () => {
  const jiyan = wuwaCharacters.find((c) => c.id === 'jiyan')! // Broadblade user

  it('renders only weapons matching the character weapon type', () => {
    render(
      <WeaponSelectModal
        character={jiyan}
        weapons={wuwaWeapons}
        isOpen={true}
        onClose={vi.fn()}
        onSelectWeapon={vi.fn()}
      />
    )

    // Verdant Summit is a Broadblade
    expect(screen.getByText('Verdant Summit')).toBeInTheDocument()

    // Stringmaster is a Rectifier -> should NOT be visible
    expect(screen.queryByText('Stringmaster')).toBeNull()
  })

  it('filters weapons by search input', () => {
    render(
      <WeaponSelectModal
        character={jiyan}
        weapons={wuwaWeapons}
        isOpen={true}
        onClose={vi.fn()}
        onSelectWeapon={vi.fn()}
      />
    )

    const searchInput = screen.getByPlaceholderText(/Search Broadblade weapons/i)
    fireEvent.change(searchInput, { target: { value: 'Verdant' } })

    expect(screen.getByText('Verdant Summit')).toBeInTheDocument()
    expect(screen.queryByText('Autumntrace')).toBeNull()
  })

  it('invokes onSelectWeapon when Equip button is clicked', () => {
    const onSelect = vi.fn()
    const onClose = vi.fn()

    render(
      <WeaponSelectModal
        character={jiyan}
        weapons={wuwaWeapons}
        isOpen={true}
        onClose={onClose}
        onSelectWeapon={onSelect}
      />
    )

    const equipButtons = screen.getAllByRole('button', { name: /Equip/i })
    expect(equipButtons.length).toBeGreaterThan(0)

    fireEvent.click(equipButtons[0])
    expect(onSelect).toHaveBeenCalled()
    expect(onClose).toHaveBeenCalled()
  })

  it('displays equipped banner and allows unequipping', () => {
    const onSelect = vi.fn()
    const onClose = vi.fn()

    render(
      <WeaponSelectModal
        character={jiyan}
        weapons={wuwaWeapons}
        currentWeaponId="verdant-summit"
        isOpen={true}
        onClose={onClose}
        onSelectWeapon={onSelect}
      />
    )

    expect(screen.getByText(/Currently Equipped/i)).toBeInTheDocument()

    const unequipButton = screen.getByRole('button', { name: /Unequip/i })
    fireEvent.click(unequipButton)

    expect(onSelect).toHaveBeenCalledWith(undefined)
    expect(onClose).toHaveBeenCalled()
  })
})
