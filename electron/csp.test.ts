import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'

describe('index.html CSP & encoding (A3, U-12)', () => {
  const indexPath = path.resolve(__dirname, '../index.html')
  const rawBytes = fs.readFileSync(indexPath)
  const content = rawBytes.toString('utf8')

  it('does not contain UTF-8 BOM (U+FEFF)', () => {
    expect(rawBytes[0]).not.toBe(0xEF)
    expect(rawBytes[1]).not.toBe(0xBB)
    expect(rawBytes[2]).not.toBe(0xBF)
    expect(content.charCodeAt(0)).not.toBe(0xFEFF)
  })

  it('enforces offline CSP without https in img-src', () => {
    const cspMatch = content.match(/http-equiv=["']Content-Security-Policy["'][^>]*content="([^"]+)"/i)
    expect(cspMatch).not.toBeNull()
    const csp = cspMatch![1]

    const imgSrcMatch = csp.match(/img-src\s+([^;]+)/)
    expect(imgSrcMatch).not.toBeNull()
    const imgSrc = imgSrcMatch![1]

    expect(imgSrc).not.toContain('https:')
    expect(imgSrc).not.toContain('http:')
    expect(imgSrc).toContain("'self'")
    expect(imgSrc).toContain('data:')
    expect(imgSrc).toContain('blob:')
    expect(imgSrc).toContain('file:')
    expect(imgSrc).toContain('resonance-asset:')

    expect(csp).toContain("script-src 'self'")
    expect(csp).toContain("connect-src 'self'")
  })

  it('uses relative favicon path for file:// protocol support', () => {
    expect(content).toContain('href="./favicon.svg"')
  })
})
