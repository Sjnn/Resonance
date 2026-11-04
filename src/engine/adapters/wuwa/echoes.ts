import type { EquipmentSet } from '../../types'

/**
 * Wuthering Waves — Echo Sets (Sonata Effects)
 *
 * Source: In-game observation + Prydwen.gg · WuWa Akademiya
 * These are game-mechanic tier: bonuses are directly readable in-game.
 *
 * Data version: 1.0.0 · 2026-10
 */
export const wuwaEchoSets: EquipmentSet[] = [
  {
    id: 'sierra-gale',
    name: 'Sierra Gale',
    game: 'wuwa',
    twoPieceBonus: 'Aero DMG +10%',
    fullSetBonus:
      'Resonance Skill DMG +30% for 15s after using Resonance Skill. Stacks up to 1 time.',
    dataSource: 'In-game · Prydwen · 2026-10',
  },
  {
    id: 'molten-rift',
    name: 'Molten Rift',
    game: 'wuwa',
    twoPieceBonus: 'Fusion DMG +10%',
    fullSetBonus: 'Resonance Liberation DMG +30% for 15s after using Resonance Liberation.',
    dataSource: 'In-game · Prydwen · 2026-10',
  },
  {
    id: 'void-thunder',
    name: 'Void Thunder',
    game: 'wuwa',
    twoPieceBonus: 'Electro DMG +10%',
    fullSetBonus:
      'Heavy Attack and Resonance Skill DMG +30% for 15s after using Resonance Skill or Heavy Attack.',
    dataSource: 'In-game · Prydwen · 2026-10',
  },
  {
    id: 'freezing-frost',
    name: 'Freezing Frost',
    game: 'wuwa',
    twoPieceBonus: 'Glacio DMG +10%',
    fullSetBonus: 'Basic Attack DMG +10% after using Resonance Skill. Stacks up to 3 times.',
    dataSource: 'In-game · Prydwen · 2026-10',
  },
  {
    id: 'celestial-light',
    name: 'Celestial Light',
    game: 'wuwa',
    twoPieceBonus: 'Spectro DMG +10%',
    fullSetBonus:
      'Resonance Liberation DMG +40% for 15s after using Resonance Liberation. Stacks up to 1 time.',
    dataSource: 'In-game · Prydwen · 2026-10',
  },
  {
    id: 'sun-sinking-eclipse',
    name: "Sun-sinking Eclipse",
    game: 'wuwa',
    twoPieceBonus: 'Havoc DMG +10%',
    fullSetBonus:
      'Basic Attack and Heavy Attack DMG +10% after using Resonance Skill. Stacks up to 4 times.',
    dataSource: 'In-game · Prydwen · 2026-10',
  },
  {
    id: 'lingering-tunes',
    name: 'Lingering Tunes',
    game: 'wuwa',
    twoPieceBonus: 'ATK +10%',
    fullSetBonus:
      'ATK increases by 5% every 1.5s while on the field, up to 4 stacks. Outro Skill DMG +60%.',
    dataSource: 'In-game · Prydwen · 2026-10',
  },
  {
    id: 'rejuvenating-glow',
    name: 'Rejuvenating Glow',
    game: 'wuwa',
    twoPieceBonus: 'Healing Bonus +10%',
    fullSetBonus: 'Increases all party members ATK by 15% for 30s after healing a party member.',
    dataSource: 'In-game · Prydwen · 2026-10',
  },
  {
    id: 'moonlit-clouds',
    name: 'Moonlit Clouds',
    game: 'wuwa',
    twoPieceBonus: 'Energy Regen +10%',
    fullSetBonus:
      "After using Outro Skill, increases the ATK of the next Resonator by 22.5% for 15s.",
    dataSource: 'In-game · Prydwen · 2026-10',
  },
]
