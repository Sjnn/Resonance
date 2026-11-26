import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'
import { wuwaCharacters } from '../../src/engine/adapters/wuwa/characters'
import { wuwaBuilds } from '../../src/engine/adapters/wuwa/builds'
import { wuwaWeapons } from '../../src/engine/adapters/wuwa/weapons'

// Helper to parse markdown table from wuwa-ids
function parseMarkdownTable(content: string): Array<{ rawId: number; name: string }> {
  const lines = content.split('\n')
  const results: Array<{ rawId: number; name: string }> = []

  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed.startsWith('|') || trimmed.includes('|----|') || trimmed.includes('| ID |')) {
      continue
    }

    const cells = trimmed
      .split('|')
      .map((c) => c.trim().replace(/`/g, ''))
      .filter((c) => c.length > 0)

    if (cells.length >= 2) {
      const idNum = parseInt(cells[0], 10)
      const name = cells[1]
      if (!isNaN(idNum) && name) {
        results.push({ rawId: idNum, name })
      }
    }
  }

  return results
}

const ELEMENT_PREFIX_MAP: Record<number, string> = {
  11: 'Glacio',
  12: 'Fusion',
  13: 'Electro',
  14: 'Aero',
  15: 'Spectro',
  16: 'Havoc',
}

describe('Cross-Verification — wuwa-ids & Seed Data Integrity', () => {
  const projectRoot = path.resolve(__dirname, '../../')
  const charMdPath = path.join(projectRoot, 'data/sources/wuwa-ids/characters.md')
  const weaponMdPath = path.join(projectRoot, 'data/sources/wuwa-ids/weapons.md')

  const charMarkdown = fs.readFileSync(charMdPath, 'utf8')
  const upstreamChars = parseMarkdownTable(charMarkdown)

  it('cross-verifies seed characters present in upstream Kuro IDs', () => {
    // Normalization mapping for names that have slight formatting differences
    const nameAliases: Record<string, string[]> = {
      'Rover (Aero)': ['Rover: Aero'],
      'Rover (Spectro)': ['Rover: Spectro'],
      'Rover (Havoc)': ['Rover: Havoc'],
    }

    let matchedCount = 0
    for (const char of wuwaCharacters) {
      // Find matching upstream character (wuwa-ids snapshot covers 50+ pre-3.x resonators)
      const match = upstreamChars.find((u) => {
        if (u.name.toLowerCase() === char.name.toLowerCase()) return true
        const aliases = nameAliases[char.name]
        if (aliases && aliases.some((a) => a.toLowerCase() === u.name.toLowerCase())) return true
        return false
      })

      if (!match) continue
      matchedCount += 1

      // Cross-verify elemental grouping from ID prefix
      // Kuro ID convention: 11xx -> Glacio, 12xx -> Fusion, 13xx -> Electro,
      // 14xx -> Aero, 15xx -> Spectro, 16xx -> Havoc
      // Documented Kuro raw ID exceptions:
      // - Jinhsi (rawId 1304): assigned in 1300 block but plays Spectro
      // - Lumi (rawId 1504): assigned in 1500 block but plays Electro
      // - Chisa (rawId 1508): assigned in 1500 block but plays Havoc
      if (char.id === 'jinhsi') {
        expect(match.rawId).toBe(1304)
        expect(char.element).toBe('Spectro')
      } else if (char.id === 'lumi') {
        expect(match.rawId).toBe(1504)
        expect(char.element).toBe('Electro')
      } else if (char.id === 'chisa') {
        expect(match.rawId).toBe(1508)
        expect(char.element).toBe('Havoc')
      } else {
        const prefix = Math.floor(match.rawId / 100)
        const expectedElement = ELEMENT_PREFIX_MAP[prefix]
        expect(expectedElement, `Prefix ${prefix} for ${char.name} should map to known element`).toBeDefined()
        expect(char.element).toBe(expectedElement)
      }
    }

    expect(matchedCount).toBeGreaterThanOrEqual(50)
  })

  it('validates that all weapon recommendations in builds are verified and free of test artifacts', () => {
    const weaponMarkdown = fs.readFileSync(weaponMdPath, 'utf8')
    const upstreamWeapons = parseMarkdownTable(weaponMarkdown)
    const validWeaponNames = new Set([
      ...upstreamWeapons.map((w) => w.name.toLowerCase()),
      ...wuwaWeapons.map((w) => w.name.toLowerCase()),
    ])

    for (const [charId, build] of Object.entries(wuwaBuilds)) {
      for (const rec of build.bestWeapons) {
        const lowerName = rec.name.toLowerCase()

        // 1. Must NOT be an internal test/training artifact
        expect(lowerName.startsWith('test'), `Weapon "${rec.name}" for ${charId} cannot be a test item`).toBe(false)
        expect(lowerName.startsWith('training '), `Weapon "${rec.name}" for ${charId} cannot be a training item`).toBe(false)
        expect(lowerName.startsWith('tyro '), `Weapon "${rec.name}" for ${charId} cannot be a tyro item`).toBe(false)

        // 2. Verified weapon name must exist in verified weapons catalog or upstream Kuro IDs
        expect(
          validWeaponNames.has(lowerName),
          `Weapon "${rec.name}" in build ${charId} should be confirmed in verified weapons catalog`
        ).toBe(true)
      }
    }
  })

  it('validates all 61 builds and curated ascension material sets from confirmed sources', () => {
    expect(Object.keys(wuwaBuilds).length).toBe(61)

    let materialBuilds = 0
    for (const [charId, build] of Object.entries(wuwaBuilds)) {
      expect(build.evidenceTier).toBe('community-consensus')
      expect(build.bestWeapons.length, `bestWeapons for ${charId}`).toBeGreaterThan(0)
      expect(build.bestEchoSets.length, `bestEchoSets for ${charId}`).toBeGreaterThan(0)

      if (build.ascensionMaterials) {
        materialBuilds += 1
        const mat = build.ascensionMaterials
        expect(mat.bossMaterial.length, `bossMaterial for ${charId}`).toBeGreaterThan(0)
        expect(mat.specialty.length, `specialty for ${charId}`).toBeGreaterThan(0)
        expect(mat.forgeryMaterial.length, `forgeryMaterial for ${charId}`).toBeGreaterThan(0)
        expect(mat.weeklyBossMaterial.length, `weeklyBossMaterial for ${charId}`).toBeGreaterThan(0)
      }
    }

    expect(materialBuilds).toBe(60)
  })
})
