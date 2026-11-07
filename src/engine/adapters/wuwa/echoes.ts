import type { EquipmentSet } from '../../types'

/**
 * Wuthering Waves — Echo Sets (Sonata Effects)
 *
 * Source: In-game observation + Game8 + Prydwen.gg · WuWa Akademiya
 * These are game-mechanic tier: bonuses are directly readable in-game.
 *
 * Data version: 1.1.0 · 2026-11
 */
export const wuwaEchoSets: EquipmentSet[] = [
  {
    id: 'sierra-gale',
    name: 'Sierra Gale',
    imageUrl: '/images/wuwa/echoes/sierra-gale.svg',
    game: 'wuwa',
    twoPieceBonus: 'Aero DMG +10%',
    fullSetBonus:
      'Resonance Skill DMG +30% for 15s after using Resonance Skill. Stacks up to 1 time.',
    dataSource: 'In-game · Game8 · Prydwen · 2026-11',
  },
  {
    id: 'molten-rift',
    name: 'Molten Rift',
    imageUrl: '/images/wuwa/echoes/molten-rift.svg',
    game: 'wuwa',
    twoPieceBonus: 'Fusion DMG +10%',
    fullSetBonus: 'Resonance Liberation DMG +30% for 15s after using Resonance Liberation.',
    dataSource: 'In-game · Game8 · Prydwen · 2026-11',
  },
  {
    id: 'void-thunder',
    name: 'Void Thunder',
    imageUrl: '/images/wuwa/echoes/void-thunder.svg',
    game: 'wuwa',
    twoPieceBonus: 'Electro DMG +10%',
    fullSetBonus:
      'Heavy Attack and Resonance Skill DMG +30% for 15s after using Resonance Skill or Heavy Attack.',
    dataSource: 'In-game · Game8 · Prydwen · 2026-11',
  },
  {
    id: 'freezing-frost',
    name: 'Freezing Frost',
    imageUrl: '/images/wuwa/echoes/freezing-frost.svg',
    game: 'wuwa',
    twoPieceBonus: 'Glacio DMG +10%',
    fullSetBonus: 'Basic Attack DMG +10% after using Resonance Skill. Stacks up to 3 times.',
    dataSource: 'In-game · Game8 · Prydwen · 2026-11',
  },
  {
    id: 'celestial-light',
    name: 'Celestial Light',
    imageUrl: '/images/wuwa/echoes/celestial-light.svg',
    game: 'wuwa',
    twoPieceBonus: 'Spectro DMG +10%',
    fullSetBonus:
      'Resonance Liberation DMG +40% for 15s after using Resonance Liberation. Stacks up to 1 time.',
    dataSource: 'In-game · Game8 · Prydwen · 2026-11',
  },
  {
    id: 'sun-sinking-eclipse',
    name: "Sun-sinking Eclipse",
    imageUrl: '/images/wuwa/echoes/sun-sinking-eclipse.svg',
    game: 'wuwa',
    twoPieceBonus: 'Havoc DMG +10%',
    fullSetBonus:
      'Basic Attack and Heavy Attack DMG +10% after using Resonance Skill. Stacks up to 4 times.',
    dataSource: 'In-game · Game8 · Prydwen · 2026-11',
  },
  {
    id: 'lingering-tunes',
    name: 'Lingering Tunes',
    imageUrl: '/images/wuwa/echoes/lingering-tunes.svg',
    game: 'wuwa',
    twoPieceBonus: 'ATK +10%',
    fullSetBonus:
      'ATK increases by 5% every 1.5s while on the field, up to 4 stacks. Outro Skill DMG +60%.',
    dataSource: 'In-game · Game8 · Prydwen · 2026-11',
  },
  {
    id: 'rejuvenating-glow',
    name: 'Rejuvenating Glow',
    imageUrl: '/images/wuwa/echoes/rejuvenating-glow.svg',
    game: 'wuwa',
    twoPieceBonus: 'Healing Bonus +10%',
    fullSetBonus: 'Increases all party members ATK by 15% for 30s after healing a party member.',
    dataSource: 'In-game · Game8 · Prydwen · 2026-11',
  },
  {
    id: 'moonlit-clouds',
    name: 'Moonlit Clouds',
    imageUrl: '/images/wuwa/echoes/moonlit-clouds.svg',
    game: 'wuwa',
    twoPieceBonus: 'Energy Regen +10%',
    fullSetBonus:
      "After using Outro Skill, increases the ATK of the next Resonator by 22.5% for 15s.",
    dataSource: 'In-game · Game8 · Prydwen · 2026-11',
  },
]
