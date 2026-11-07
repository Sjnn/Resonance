import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'
import { wuwaCharacters } from '../src/engine/adapters/wuwa/characters'
import { wuwaWeapons } from '../src/engine/adapters/wuwa/weapons'
import { wuwaEchoSets } from '../src/engine/adapters/wuwa/echoes'
import { wuwaBosses, wuwaEndgameModes } from '../src/engine/adapters/wuwa/bosses'
import { wuwaBuilds } from '../src/engine/adapters/wuwa/builds'

describe('Seed Snapshot Exporter', () => {
  it('exports verified seed snapshot for offline-first usage', () => {
    const root = process.cwd()
    const snapshot = {
      version: '1.0.0-seed',
      game: 'wuwa',
      exportedAt: new Date().toISOString(),
      entities: {
        characters: wuwaCharacters.length,
        weapons: wuwaWeapons.length,
        echoes: wuwaEchoSets.length,
        bosses: wuwaBosses.length,
        builds: Object.keys(wuwaBuilds).length,
      },
      data: {
        characters: wuwaCharacters,
        weapons: wuwaWeapons,
        echoes: wuwaEchoSets,
        bosses: wuwaBosses,
        endgameModes: wuwaEndgameModes,
        builds: wuwaBuilds,
      },
    }

    expect(snapshot.entities.characters).toBe(30)
    expect(snapshot.entities.weapons).toBe(123)
    expect(snapshot.entities.echoes).toBe(9)
    expect(snapshot.entities.bosses).toBe(5)

    const serialized = JSON.stringify(snapshot, null, 2)

    // Write to data/seed-snapshot.json
    const dataPath = path.join(root, 'data', 'seed-snapshot.json')
    fs.writeFileSync(dataPath, serialized, 'utf8')
    expect(fs.existsSync(dataPath)).toBe(true)

    // Write to electron/seed-snapshot.json
    const electronPath = path.join(root, 'electron', 'seed-snapshot.json')
    fs.writeFileSync(electronPath, serialized, 'utf8')
    expect(fs.existsSync(electronPath)).toBe(true)
  })
})
