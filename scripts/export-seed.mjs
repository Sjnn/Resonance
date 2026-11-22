import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { wuwaCharacters } from '../src/engine/adapters/wuwa/characters.ts'
import { wuwaWeapons } from '../src/engine/adapters/wuwa/weapons.ts'
import { wuwaEchoSets } from '../src/engine/adapters/wuwa/echoes.ts'
import { wuwaBosses, wuwaEndgameModes } from '../src/engine/adapters/wuwa/bosses.ts'
import { wuwaBuilds } from '../src/engine/adapters/wuwa/builds.ts'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')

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

const serialized = JSON.stringify(snapshot, null, 2)

const dataPath = path.join(root, 'data', 'seed-snapshot.json')
fs.writeFileSync(dataPath, serialized, 'utf8')

const electronPath = path.join(root, 'electron', 'seed-snapshot.json')
fs.writeFileSync(electronPath, serialized, 'utf8')

console.log(`Exported seed snapshot with ${snapshot.entities.characters} characters, ${snapshot.entities.weapons} weapons, ${snapshot.entities.echoes} echoes, ${snapshot.entities.bosses} bosses to data/ and electron/.`)
