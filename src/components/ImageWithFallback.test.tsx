import { describe, it, expect } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { ImageWithFallback } from './ImageWithFallback'

describe('ImageWithFallback (Offline-First)', () => {
  it('resolves bundled imageUrl, then fallbackImageUrl, then fallback node', () => {
    render(
      <ImageWithFallback
        imageUrl="resonance-asset://characters/jiyan.webp"
        fallbackImageUrl="/images/wuwa/characters/jiyan.svg"
        alt="Jiyan"
        fallback={<span>procedural-avatar</span>}
      />
    )

    const image = screen.getByRole('img')
    expect(image).toHaveAttribute('src', 'resonance-asset://characters/jiyan.webp')
    fireEvent.error(image)
    expect(screen.getByRole('img')).toHaveAttribute('src', './images/wuwa/characters/jiyan.svg')
    fireEvent.error(screen.getByRole('img'))
    expect(screen.getByText('procedural-avatar')).toBeInTheDocument()
  })

  it('immediately renders procedural fallback when no bundled image is available and rejects http/https URLs', () => {
    const { rerender } = render(
      <ImageWithFallback
        imageUrl="https://cdn.example.test/unbundled.webp"
        alt="Unbundled HTTPS"
        fallback={<span>procedural-avatar</span>}
      />
    )

    expect(screen.queryByRole('img')).toBeNull()
    expect(screen.getByText('procedural-avatar')).toBeInTheDocument()

    rerender(
      <ImageWithFallback
        imageUrl="http://insecure.example.test/unbundled.png"
        alt="Unbundled HTTP"
        fallback={<span>procedural-avatar</span>}
      />
    )

    expect(screen.queryByRole('img')).toBeNull()
    expect(screen.getByText('procedural-avatar')).toBeInTheDocument()
  })
})
