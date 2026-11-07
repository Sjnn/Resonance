import fs from 'fs'
import path from 'path'
import {
  generateCharacterSvg,
  generateWeaponSvg,
  generateBossSvg,
  generateEchoSvg,
  charactersDir,
  weaponsDir,
  bossesDir,
  echoesDir,
} from './generate-asset-pack.mjs'

// Import current weapons, bosses, echoes
import { wuwaWeapons } from '../src/engine/adapters/wuwa/weapons.ts'
import { wuwaBosses } from '../src/engine/adapters/wuwa/bosses.ts'
import { wuwaEchoSets } from '../src/engine/adapters/wuwa/echoes.ts'

// Full playable character roster
const allCharacters = [
  { id: 'jiyan', name: 'Jiyan', element: 'Aero', rarity: 'S' },
  { id: 'jinhsi', name: 'Jinhsi', element: 'Spectro', rarity: 'S' },
  { id: 'changli', name: 'Changli', element: 'Fusion', rarity: 'S' },
  { id: 'calcharo', name: 'Calcharo', element: 'Electro', rarity: 'S' },
  { id: 'encore', name: 'Encore', element: 'Fusion', rarity: 'S' },
  { id: 'yinlin', name: 'Yinlin', element: 'Electro', rarity: 'S' },
  { id: 'zhezhi', name: 'Zhezhi', element: 'Glacio', rarity: 'S' },
  { id: 'verina', name: 'Verina', element: 'Spectro', rarity: 'S' },
  { id: 'shorekeeper', name: 'Shorekeeper', element: 'Spectro', rarity: 'S' },
  { id: 'camellya', name: 'Camellya', element: 'Havoc', rarity: 'S' },
  { id: 'xiangli-yao', name: 'Xiangli Yao', element: 'Electro', rarity: 'S' },
  { id: 'lingyang', name: 'Lingyang', element: 'Glacio', rarity: 'S' },
  { id: 'jianxin', name: 'Jianxin', element: 'Aero', rarity: 'S' },
  { id: 'rover-spectro', name: 'Rover (Spectro)', element: 'Spectro', rarity: 'S' },
  { id: 'rover-havoc', name: 'Rover (Havoc)', element: 'Havoc', rarity: 'S' },
  { id: 'mortefi', name: 'Mortefi', element: 'Fusion', rarity: 'A' },
  { id: 'sanhua', name: 'Sanhua', element: 'Glacio', rarity: 'A' },
  { id: 'baizhi', name: 'Baizhi', element: 'Glacio', rarity: 'A' },
  { id: 'danjin', name: 'Danjin', element: 'Havoc', rarity: 'A' },
  { id: 'chixia', name: 'Chixia', element: 'Fusion', rarity: 'A' },
  { id: 'yangyang', name: 'Yangyang', element: 'Aero', rarity: 'A' },
  { id: 'taoqi', name: 'Taoqi', element: 'Havoc', rarity: 'A' },
  { id: 'aalto', name: 'Aalto', element: 'Aero', rarity: 'A' },
  { id: 'yuanwu', name: 'Yuanwu', element: 'Electro', rarity: 'A' },
  { id: 'youhu', name: 'Youhu', element: 'Glacio', rarity: 'A' },
  { id: 'lumi', name: 'Lumi', element: 'Electro', rarity: 'A' },
  { id: 'carlotta', name: 'Carlotta', element: 'Glacio', rarity: 'S' },
  { id: 'roccia', name: 'Roccia', element: 'Havoc', rarity: 'S' },
  { id: 'phoebe', name: 'Phoebe', element: 'Spectro', rarity: 'S' },
  { id: 'brant', name: 'Brant', element: 'Fusion', rarity: 'S' },
]

console.log('--- Provisioning Wuthering Waves Asset Pack ---')

// 1. Characters
let charCount = 0
for (const char of allCharacters) {
  const svg = generateCharacterSvg(char.id, char.name, char.element, char.rarity)
  const svgPath = path.join(charactersDir, `${char.id}.svg`)
  fs.writeFileSync(svgPath, svg, 'utf8')
  charCount++
}
console.log(`✓ Provisioned ${charCount} character SVGs in ${charactersDir}`)

// 2. Weapons
let wepCount = 0
for (const wep of wuwaWeapons) {
  const svg = generateWeaponSvg(wep.id, wep.name, wep.type, wep.rarity || 'A')
  const svgPath = path.join(weaponsDir, `${wep.id}.svg`)
  fs.writeFileSync(svgPath, svg, 'utf8')
  wepCount++
}
console.log(`✓ Provisioned ${wepCount} weapon SVGs in ${weaponsDir}`)

// 3. Bosses
let bossCount = 0
for (const boss of wuwaBosses) {
  const svg = generateBossSvg(boss.id, boss.name, boss.weaknesses)
  const svgPath = path.join(bossesDir, `${boss.id}.svg`)
  fs.writeFileSync(svgPath, svg, 'utf8')
  bossCount++
}
console.log(`✓ Provisioned ${bossCount} boss SVGs in ${bossesDir}`)

// 4. Echoes
let echoCount = 0
for (const echo of wuwaEchoSets) {
  const svg = generateEchoSvg(echo.id, echo.name, echo.twoPieceBonus)
  const svgPath = path.join(echoesDir, `${echo.id}.svg`)
  fs.writeFileSync(svgPath, svg, 'utf8')
  echoCount++
}
console.log(`✓ Provisioned ${echoCount} echo set SVGs in ${echoesDir}`)

console.log('All image assets successfully generated!')
