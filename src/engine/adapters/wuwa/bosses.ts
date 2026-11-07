import type { Boss, EndgameMode } from '../../types'

/**
 * Wuthering Waves - Boss & Endgame Mode Data
 *
 * Weakness/resistance tags and tactics are community-verified from in-game observation.
 * Sources: Game8 / Prydwen.gg / WuWa Akademiya / In-game testing / 2026-11
 */

export const wuwaBosses: Boss[] = [
  {
    id: 'crownless',
    name: 'Crownless',
    imageUrl: '/images/wuwa/bosses/crownless.svg',
    game: 'wuwa',
    endgameModes: ['tower-of-adversity', 'depths-of-illusive-realm'],
    weaknesses: ['spectro', 'glacio'],
    resistances: ['havoc'],
    description: 'Relentless humanoid boss featuring aggressive spear thrusts, teleporting downward plunges, and winged Havoc sweeps.',
    tactics: [
      'Parry window opens during his glowing spear charge sequence.',
      'Highly resistant to Havoc damage - avoid bringing Havoc Rover or Danjin as primary DPS.',
      'Vulnerable to Spectro and Glacio; Jinhsi, Sanhua, and Verina break his vibration shield rapidly.',
      'When he sprouts wings in Phase 2, dodge sideways to avoid the high-velocity overhead dive.',
    ],
    dataSource: 'In-game / Game8 / Prydwen / 2026-11',
  },
  {
    id: 'dreamless',
    name: 'Dreamless',
    imageUrl: '/images/wuwa/bosses/dreamless.svg',
    game: 'wuwa',
    endgameModes: ['tower-of-adversity', 'depths-of-illusive-realm'],
    weaknesses: ['spectro', 'fusion'],
    resistances: ['havoc'],
    description: 'Colossal angelic arbiter wielding sweeping Havoc laser beams, dimensional rifts, and floating mirror projectiles.',
    tactics: [
      'Weak against Spectro and Fusion damage; Changli, Jinhsi, and Encore deal amplified damage.',
      'Save high-burst Liberations for when Dreamless crashes to the ground in a downed state.',
      'Watch for the red telegraph circle indicating her full-arena shockwave burst.',
      'Her Havoc laser barrage can be avoided by staying close underneath her model.',
    ],
    dataSource: 'In-game / Game8 / Prydwen / 2026-11',
  },
  {
    id: 'thundering-mephis',
    name: 'Thundering Mephis',
    imageUrl: '/images/wuwa/bosses/thundering-mephis.svg',
    game: 'wuwa',
    endgameModes: ['tower-of-adversity'],
    weaknesses: ['glacio', 'aero'],
    resistances: ['electro'],
    description: 'Rapid, agile Electro phantom with dual blades capable of creating clone afterimages and lightning pillars.',
    tactics: [
      'Vulnerable to Glacio and Aero; Jiyan, Sanhua, and Zhezhi are top-tier counter choices.',
      'Resistant to Electro - avoid Calcharo, Yinlin, and Xiangli Yao as primary carries.',
      'Parry the second strike of his spinning dual-slash combo to stagger him instantly.',
      'When he summons shadow clones, maintain distance until he finishes the coordinated slam.',
    ],
    dataSource: 'In-game / Game8 / Prydwen / 2026-11',
  },
  {
    id: 'inferno-rider',
    name: 'Inferno Rider',
    imageUrl: '/images/wuwa/bosses/inferno-rider.svg',
    game: 'wuwa',
    endgameModes: ['tower-of-adversity'],
    weaknesses: ['glacio', 'electro'],
    resistances: ['fusion'],
    description: 'Fast mounted boss wielding a fiery greatsword, performing high-speed motorcycle charges and flame shockwaves.',
    tactics: [
      'Weak against Glacio and Electro; Sanhua, Baizhi, Yinlin, and Calcharo excel here.',
      'Heavily resists Fusion damage - Encore and Changli deal significantly reduced damage.',
      'Dodge diagonally through his straight motorcycle charge to punish his recovery frames.',
      'In Phase 3, he dismounts and gains wider sword swing arcs that require precise parrying.',
    ],
    dataSource: 'In-game / Game8 / Prydwen / 2026-11',
  },
  {
    id: 'fallacy-of-no-return',
    name: 'Fallacy of No Return',
    imageUrl: '/images/wuwa/bosses/fallacy-of-no-return.svg',
    game: 'wuwa',
    endgameModes: ['tower-of-adversity'],
    weaknesses: ['electro', 'spectro'],
    resistances: [],
    description: 'Dimensional boundary sentinel manipulating temporal stasis fields, cosmic pillars, and gravity shifts.',
    tactics: [
      'Weak against Electro and Spectro; ideal for Yinlin, Calcharo, Jinhsi, and Shorekeeper.',
      'No elemental resistances, making universal teams viable.',
      'When the gravity field slows movement, use aerial dodge or grapple hook to reposition.',
      'Breaking the hovering boundary anchors cancels his ultimate dimensional explosion.',
    ],
    dataSource: 'In-game / Game8 / Prydwen / 2026-11',
  },
]

export const wuwaEndgameModes: EndgameMode[] = [
  {
    id: 'tower-of-adversity',
    name: 'Tower of Adversity',
    game: 'wuwa',
    description:
      'Two-sided endgame challenge requiring two separate teams to clear different floors with Vigor consumption.',
    maxTeams: 2,
    allowsOverlap: false,
  },
  {
    id: 'depths-of-illusive-realm',
    name: 'Depths of Illusive Realm',
    game: 'wuwa',
    description: 'Roguelite endgame mode featuring character blessing upgrades and Metaphor artifacts.',
    maxTeams: 1,
    allowsOverlap: true,
  },
]
