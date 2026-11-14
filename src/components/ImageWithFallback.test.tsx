import { describe, it, expect } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { ImageWithFallback } from './ImageWithFallback'

describe('ImageWithFallback', () => {
  it('tries cached, remote, then bundled image candidates', () => {
    render(
      <ImageWithFallback
        imageUrl="resonance-asset://characters/jiyan.webp"
        remoteImageUrl="https://cdn.example.test/jiyan.webp"
        fallbackImageUrl="/images/wuwa/characters/jiyan.svg"
        alt="Jiyan"
        fallback={<span>placeholder</span>}
      />
    )

    const image = screen.getByRole('img')
    expect(image).toHaveAttribute('src', 'resonance-asset://characters/jiyan.webp')
    fireEvent.error(image)
    expect(screen.getByRole('img')).toHaveAttribute('src', 'https://cdn.example.test/jiyan.webp')
    fireEvent.error(screen.getByRole('img'))
    expect(screen.getByRole('img')).toHaveAttribute('src', './images/wuwa/characters/jiyan.svg')
    fireEvent.error(screen.getByRole('img'))
    expect(screen.getByText('placeholder')).toBeInTheDocument()
  })
})
