import { describe, it, expect, beforeEach } from 'vitest'
import { render, fireEvent } from '@testing-library/react'
import { ElementIcon } from './ElementIcon'
import { ELEMENT_STYLES } from './elementUtils'
import { useDataStore } from '@/store/dataStore'
import { wuwaAdapter } from '@/engine/adapters/wuwa'

describe('ElementIcon Component', () => {
  beforeEach(() => {
    useDataStore.setState({
      dataset: {
        characters: [...wuwaAdapter.characters],
        weapons: [...wuwaAdapter.weapons],
        echoes: [...wuwaAdapter.equipment],
        bosses: [...wuwaAdapter.bosses],
        builds: wuwaAdapter.builds,
        version: wuwaAdapter.meta.dataVersion,
        updatedAt: wuwaAdapter.meta.dataUpdated,
        isSeed: true,
      },
    })
  })

  it('resolves all 6 WuWa element PNGs relative to Vite base URL for Electron file:// support', () => {
    const elements = ['Aero', 'Electro', 'Fusion', 'Glacio', 'Havoc', 'Spectro'] as const
    for (const element of elements) {
      const { container } = render(<ElementIcon element={element} size={14} />)
      const img = container.querySelector('img')
      expect(img).not.toBeNull()
      expect(img).toHaveAttribute('src', `./images/wuwa/elements/${element.toLowerCase()}.png`)
      expect(ELEMENT_STYLES[element].iconSymbol).not.toBe('?')
    }
  })

  it('prefers synced resonance-asset:// element icon when available and falls back cleanly on error', () => {
    useDataStore.setState((state) => ({
      dataset: {
        ...state.dataset,
        elements: [
          { id: 'aero', name: 'Aero', imageUrl: 'resonance-asset://elements/aero.png' },
        ],
      },
    }))

    const { container } = render(<ElementIcon element="Aero" size={14} />)
    const img = container.querySelector('img')!
    expect(img).toHaveAttribute('src', 'resonance-asset://elements/aero.png')

    // First error falls back to bundled PNG
    fireEvent.error(img)
    expect(container.querySelector('img')).toHaveAttribute('src', './images/wuwa/elements/aero.png')

    // Second error falls back cleanly to non-question-mark symbol
    fireEvent.error(container.querySelector('img')!)
    expect(container.querySelector('img')).toBeNull()
    expect(container.textContent).toBe('▲')
  })

  it('resets failed image state when the element prop changes', () => {
    const { container, rerender } = render(<ElementIcon element="Aero" size={14} />)
    fireEvent.error(container.querySelector('img')!)
    expect(container.querySelector('img')).toBeNull()

    rerender(<ElementIcon element="Fusion" size={14} />)
    expect(container.querySelector('img')).toHaveAttribute('src', './images/wuwa/elements/fusion.png')
  })
})
