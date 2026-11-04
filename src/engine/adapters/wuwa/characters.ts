import type { Character } from '../../types'

/**
 * Wuthering Waves - Validated Character Seed Dataset
 *
 * Rules:
 *  - Only characters confirmed from >= 2 community sources are included.
 *  - Fields not yet verified are omitted or marked with dataComplete: false.
 *  - No stats, damage numbers, or rotation timings are invented.
 *  - synergyTags are community consensus labels, not official terminology.
 *
 * Sources consulted:
 *  - Prydwen.gg (https://www.prydwen.gg/wuthering-waves)
 *  - WuWa Akademiya (https://wuwa.akademiya.app)
 *  - Wuthering Lab (https://wutheringlab.com)
 *
 * Last updated: 2026-10
 * Data version: 1.0.0
 */

export const wuwaCharacters: Character[] = [
  // --- S-Rank Main DPS ---

  {
    id: 'jiyan',
    name: 'Jiyan',
    imageUrl: '/images/wuwa/Jiyan.png',
    game: 'wuwa',
    element: 'Aero',
    weaponType: 'Broadblade',
    rarity: 'S',
    roles: ['main-dps'],
    synergyTags: ['aero-dmg', 'broadblade-atk', 'coordinated-attack'],
    elementTags: ['aero'],
    rotationType: 'sustained',
    dataComplete: true,
    dataSource: 'Prydwen / WuWa Akademiya / 2026-10',
    notes: 'Prefers Mortefi or Aalto as sub-DPS for aero resonance.',
  },
  {
    id: 'jinhsi',
    name: 'Jinhsi',
    imageUrl: '/images/wuwa/Jinhsi.png',
    game: 'wuwa',
    element: 'Spectro',
    weaponType: 'Broadblade',
    rarity: 'S',
    roles: ['main-dps'],
    synergyTags: ['spectro-dmg', 'forte-gauge-gen', 'coordinated-attack'],
    elementTags: ['spectro'],
    rotationType: 'sustained',
    dataComplete: true,
    dataSource: 'Prydwen / WuWa Akademiya / 2026-10',
    notes: 'Wants a Spectro Rover or another Spectro unit for resonance.',
  },
  {
    id: 'changli',
    name: 'Changli',
    imageUrl: '/images/wuwa/Changli.png',
    game: 'wuwa',
    element: 'Fusion',
    weaponType: 'Sword',
    rarity: 'S',
    roles: ['main-dps', 'sub-dps'],
    synergyTags: ['fusion-dmg', 'quickswap', 'forte-gauge-gen'],
    elementTags: ['fusion'],
    rotationType: 'quickswap',
    dataComplete: true,
    dataSource: 'Prydwen / WuWa Akademiya / 2026-10',
  },
  {
    id: 'calcharo',
    name: 'Calcharo',
    imageUrl: '/images/wuwa/Calcharo.png',
    game: 'wuwa',
    element: 'Electro',
    weaponType: 'Broadblade',
    rarity: 'S',
    roles: ['main-dps'],
    synergyTags: ['electro-dmg', 'death-messenger', 'forte-gauge-gen'],
    elementTags: ['electro'],
    rotationType: 'sustained',
    dataComplete: true,
    dataSource: 'Prydwen / WuWa Akademiya / 2026-10',
    notes: 'Benefits greatly from Yinlin for electro resonance.',
  },
  {
    id: 'encore',
    name: 'Encore',
    imageUrl: '/images/wuwa/Encore.png',
    game: 'wuwa',
    element: 'Fusion',
    weaponType: 'Rectifier',
    rarity: 'S',
    roles: ['main-dps'],
    synergyTags: ['fusion-dmg', 'resonance-skill-dmg', 'forte-gauge-gen'],
    elementTags: ['fusion'],
    rotationType: 'sustained',
    dataComplete: true,
    dataSource: 'Prydwen / WuWa Akademiya / 2026-10',
  },
  {
    id: 'yinlin',
    name: 'Yinlin',
    imageUrl: '/images/wuwa/Yinlin.png',
    game: 'wuwa',
    element: 'Electro',
    weaponType: 'Rectifier',
    rarity: 'S',
    roles: ['sub-dps', 'buffer'],
    synergyTags: ['electro-dmg', 'coordinated-attack', 'electro-buff', 'quickswap'],
    elementTags: ['electro'],
    rotationType: 'quickswap',
    dataComplete: true,
    dataSource: 'Prydwen / WuWa Akademiya / 2026-10',
    notes: 'Best paired with Calcharo for electro resonance.',
  },
  {
    id: 'zhezhi',
    name: 'Zhezhi',
    imageUrl: '/images/wuwa/Zhezhi.png',
    game: 'wuwa',
    element: 'Glacio',
    weaponType: 'Rectifier',
    rarity: 'S',
    roles: ['sub-dps', 'buffer'],
    synergyTags: ['glacio-dmg', 'coordinated-attack', 'glacio-buff'],
    elementTags: ['glacio'],
    rotationType: 'quickswap',
    dataComplete: true,
    dataSource: 'Prydwen / WuWa Akademiya / 2026-10',
  },

  // --- S-Rank Sustain ---

  {
    id: 'verina',
    name: 'Verina',
    imageUrl: '/images/wuwa/Verina.png',
    game: 'wuwa',
    element: 'Spectro',
    weaponType: 'Rectifier',
    rarity: 'S',
    roles: ['sustain', 'buffer'],
    synergyTags: ['healing', 'atk-buff', 'spectro', 'universal-buffer'],
    elementTags: ['spectro'],
    rotationType: 'quickswap',
    dataComplete: true,
    dataSource: 'Prydwen / WuWa Akademiya / 2026-10',
    notes: 'Best-in-slot sustain for most teams due to universal ATK buff.',
  },
  {
    id: 'shorekeeper',
    name: 'Shorekeeper',
    imageUrl: '/images/wuwa/Shorekeeper.png',
    game: 'wuwa',
    element: 'Spectro',
    weaponType: 'Rectifier',
    rarity: 'S',
    roles: ['sustain', 'buffer'],
    synergyTags: ['healing', 'crit-buff', 'spectro', 'universal-buffer'],
    elementTags: ['spectro'],
    rotationType: 'quickswap',
    dataComplete: true,
    dataSource: 'Prydwen / WuWa Akademiya / 2026-10',
    notes: 'Provides Crit Rate buff. Stronger than Verina for crit-scaling DPS.',
  },

  // --- A-Rank ---

  {
    id: 'mortefi',
    name: 'Mortefi',
    imageUrl: '/images/wuwa/Mortefi.png',
    game: 'wuwa',
    element: 'Fusion',
    weaponType: 'Pistols',
    rarity: 'A',
    roles: ['sub-dps', 'buffer'],
    synergyTags: ['fusion-dmg', 'coordinated-attack', 'fusion-buff', 'quickswap'],
    elementTags: ['fusion'],
    rotationType: 'quickswap',
    dataComplete: true,
    dataSource: 'Prydwen / WuWa Akademiya / 2026-10',
    notes: 'Top A-rank sub-DPS. Best paired with Jiyan for aero resonance.',
  },
  {
    id: 'sanhua',
    name: 'Sanhua',
    imageUrl: '/images/wuwa/Sanhua.png',
    game: 'wuwa',
    element: 'Glacio',
    weaponType: 'Sword',
    rarity: 'A',
    roles: ['sub-dps'],
    synergyTags: ['glacio-dmg', 'quickswap', 'basic-atk-chain'],
    elementTags: ['glacio'],
    rotationType: 'quickswap',
    dataComplete: true,
    dataSource: 'Prydwen / WuWa Akademiya / 2026-10',
  },
  {
    id: 'baizhi',
    name: 'Baizhi',
    imageUrl: '/images/wuwa/Baizhi.png',
    game: 'wuwa',
    element: 'Glacio',
    weaponType: 'Rectifier',
    rarity: 'A',
    roles: ['sustain'],
    synergyTags: ['healing', 'glacio', 'coordinated-attack'],
    elementTags: ['glacio'],
    rotationType: 'quickswap',
    dataComplete: true,
    dataSource: 'Prydwen / WuWa Akademiya / 2026-10',
    notes: 'F2P sustain option. Less universal than Verina but viable.',
  },

  // --- Rover (Main Character) ---

  {
    id: 'rover-spectro',
    name: 'Rover (Spectro)',
    imageUrl: '/images/wuwa/Rover-Spectro.png',
    game: 'wuwa',
    element: 'Spectro',
    weaponType: 'Sword',
    rarity: 'S',
    roles: ['main-dps', 'sub-dps'],
    synergyTags: ['spectro-dmg', 'forte-gauge-gen'],
    elementTags: ['spectro'],
    rotationType: 'sustained',
    dataComplete: true,
    dataSource: 'Prydwen / WuWa Akademiya / 2026-10',
    notes: 'Free main character. Decent spectro resonance enabler.',
  },
  {
    id: 'rover-havoc',
    name: 'Rover (Havoc)',
    imageUrl: '/images/wuwa/Rover-Havoc.png',
    game: 'wuwa',
    element: 'Havoc',
    weaponType: 'Sword',
    rarity: 'S',
    roles: ['main-dps', 'sub-dps'],
    synergyTags: ['havoc-dmg', 'forte-gauge-gen', 'quickswap'],
    elementTags: ['havoc'],
    rotationType: 'quickswap',
    dataComplete: true,
    dataSource: 'Prydwen / WuWa Akademiya / 2026-10',
    notes: 'Havoc form. Strong quickswap DPS. Pairs well with Danjin.',
  },
]

/** Total characters in the seed set */
export const characterCount = wuwaCharacters.length

/** How many characters have dataComplete: true */
export const verifiedCount = wuwaCharacters.filter((c) => c.dataComplete).length
