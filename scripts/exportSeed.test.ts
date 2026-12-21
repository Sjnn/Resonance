import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'
import { wuwaCharacters } from '../src/engine/adapters/wuwa/characters'
import { wuwaWeapons } from '../src/engine/adapters/wuwa/weapons'
import { wuwaEchoSets } from '../src/engine/adapters/wuwa/echoes'
import { wuwaBosses, wuwaEndgameModes } from '../src/engine/adapters/wuwa/bosses'
import { wuwaBuilds } from '../src/engine/adapters/wuwa/builds'

describe('Seed Snapshot Validator (Read-Only)', () => {
  it('validates verified seed snapshot for offline-first usage without modifying files', () => {
    const root = process.cwd()
    const dataPath = path.join(root, 'data', 'seed-snapshot.json')
    const electronPath = path.join(root, 'electron', 'seed-snapshot.json')

    expect(fs.existsSync(dataPath)).toBe(true)
    expect(fs.existsSync(electronPath)).toBe(true)

    const dataContent = JSON.parse(fs.readFileSync(dataPath, 'utf8'))
    const electronContent = JSON.parse(fs.readFileSync(electronPath, 'utf8'))

    expect(dataContent.version).toBe('1.0.0-seed')
    expect(dataContent.game).toBe('wuwa')
    expect(dataContent.entities.characters).toBe(61)
    expect(dataContent.entities.weapons).toBe(87)
    expect(dataContent.entities.echoes).toBe(36)
    expect(dataContent.entities.bosses).toBe(38)
    expect(dataContent.entities.builds).toBe(Object.keys(wuwaBuilds).length)

    expect(dataContent.data.characters.length).toBe(wuwaCharacters.length)
    expect(dataContent.data.weapons.length).toBe(wuwaWeapons.length)
    expect(dataContent.data.echoes.length).toBe(wuwaEchoSets.length)
    expect(dataContent.data.bosses.length).toBe(wuwaBosses.length)
    expect(dataContent.data.endgameModes.length).toBe(wuwaEndgameModes.length)

    // Electron snapshot must match data snapshot
    expect(electronContent.version).toBe(dataContent.version)
    expect(electronContent.entities).toEqual(dataContent.entities)
    expect(electronContent.data.characters.length).toBe(dataContent.data.characters.length)
    expect(electronContent.data.weapons.length).toBe(dataContent.data.weapons.length)
    expect(electronContent.data.echoes.length).toBe(dataContent.data.echoes.length)
    expect(electronContent.data.bosses.length).toBe(dataContent.data.bosses.length)
    expect(electronContent).toEqual(dataContent)
  })
})
