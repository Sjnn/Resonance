import type { CharacterBuild } from '../../types'

/**
 * Wuthering Waves - Validated Community Builds & Combat Rotations
 *
 * All recommendations are documented community consensus from leading analysis teams:
 *  - Game8 (https://game8.co/games/Wuthering-Waves)
 *  - Prydwen.gg (https://www.prydwen.gg/wuthering-waves)
 *  - WuWa Akademiya (https://wuwa.akademiya.app)
 *
 * Evidence tier: 'community-consensus'
 * Last verified: 2026-11
 */

export const wuwaBuilds: Record<string, CharacterBuild> = {
  jiyan: {
    characterId: 'jiyan',
    characterName: 'Jiyan',
    roleSummary: 'Aero Main DPS specializing in Heavy Attack Qingloong lance sequences.',
    bestWeapons: [
      { name: 'Verdant Summit', rarity: 'S', isSignature: true, notes: 'Best in slot: +48% Heavy Attack DMG and Crit DMG scaling' },
      { name: 'Autumntrace', rarity: 'A', notes: 'Best 4-Star: Crit Rate sub-stat and stacking ATK% on Basic/Heavy attacks' },
      { name: 'Lustrous Razor', rarity: 'S', notes: '5-Star Standard: High base ATK and Energy Regen' },
      { name: 'Broadblade#41', rarity: 'A', notes: 'F2P craftable alternative with Energy Regen and healing' },
    ],
    bestEchoSets: [
      {
        setName: 'Sierra Gale (5pc)',
        description: '+10% Aero DMG, +30% Resonance Skill DMG for 15s after skill',
        mainEchoSkill: 'Feilian Beringal (4-Cost - grants Aero & Heavy Attack DMG buffs)',
      },
      {
        setName: 'Lingering Tunes (5pc)',
        description: '+10% ATK, ramps up to +20% ATK on field, +60% Outro Skill DMG',
        mainEchoSkill: 'Mech Abomination (4-Cost)',
      },
    ],
    statPriorities: {
      cost4: ['Crit Rate', 'Crit DMG'],
      cost3: ['Aero DMG%', 'Aero DMG%'],
      cost1: ['ATK%', 'ATK%'],
      substats: ['Crit Rate', 'Crit DMG', 'Heavy Attack DMG%', 'ATK%', 'Energy Regen (aim ~120%)'],
    },
    skillPriority: [
      'Resonance Liberation (Emerald Storm: Finale)',
      'Forte Circuit (Qingloong Mode)',
      'Resonance Skill (Windqueller)',
      'Intro Skill (Tactical Strike)',
      'Basic Attack',
    ],
    rotationGuide: {
      overview: 'Buffer teammates set up Outro buffs (Mortefi + Verina), then switch to Jiyan for full Qingloong Lance sequence.',
      steps: [
        'Intro Skill triggers upon swapping from sub-DPS (preferably Mortefi Outro buff).',
        'Cast Resonance Skill to gain Forte Gauge and trigger Sierra Gale 5pc.',
        'Activate Feilian Beringal Echo to gain +12% Aero DMG and +12% Heavy Attack DMG bonus.',
        'Cast Resonance Liberation: Emerald Storm to enter the Qingloong state.',
        'Perform continuous Heavy Attack Lance sequences while Forte Gauge drains.',
        'Cast remaining Resonance Skill charges before swapping with Outro Skill ready.',
      ],
    },
    ascensionMaterials: {
      bossMaterial: 'Roaring Grief',
      specialty: 'Coriolus',
      forgeryMaterial: 'Waveworn Residue',
      weeklyBossMaterial: 'Monument Bell',
    },
    evidenceTier: 'community-consensus',
    dataSource: 'Game8 / Prydwen / WuWa Akademiya / 2026-11',
    lastUpdated: '2026-10-23',
  },

  jinhsi: {
    characterId: 'jinhsi',
    characterName: 'Jinhsi',
    roleSummary: 'Spectro Main DPS delivering massive nuke damage via Incandescence-enhanced Resonance Skills.',
    bestWeapons: [
      { name: 'Ages of Harvest', rarity: 'S', isSignature: true, notes: 'Best in slot: Crit Rate, All-Attribute DMG, and +48% Resonance Skill DMG' },
      { name: 'Lustrous Razor', rarity: 'S', notes: '5-Star Standard: High base ATK and Energy Regen' },
      { name: 'Autumntrace', rarity: 'A', notes: '4-Star Battle Pass: Crit Rate sub-stat' },
      { name: 'Helios Cleaver', rarity: 'A', notes: '4-Star alternative with ATK% ramping' },
    ],
    bestEchoSets: [
      {
        setName: 'Celestial Light (5pc)',
        description: '+10% Spectro DMG, +40% Resonance Liberation DMG for 15s',
        mainEchoSkill: 'Jue (4-Cost - continuous Spectro strikes and Skill DMG deepen)',
      },
    ],
    statPriorities: {
      cost4: ['Crit Rate', 'Crit DMG'],
      cost3: ['Spectro DMG%', 'Spectro DMG%'],
      cost1: ['ATK%', 'ATK%'],
      substats: ['Crit Rate', 'Crit DMG', 'Resonance Skill DMG%', 'ATK%', 'Energy Regen (aim ~125%)'],
    },
    skillPriority: [
      'Resonance Skill (Illuminous Epiphany)',
      'Forte Circuit (Incandescence Gauge)',
      'Resonance Liberation (Purge of Light)',
      'Intro Skill (Loong Descent)',
      'Basic Attack',
    ],
    rotationGuide: {
      overview: 'Allies generate Incandescence stacks through coordinated elemental damage (Yinlin/Zhezhi/Verina), then Jinhsi unleashes Illuminous Epiphany.',
      steps: [
        'Allies deploy coordinated attacks and buffs (Verina Outro + Yinlin/Zhezhi Outro).',
        'Intro Skill into Jinhsi (triggers Incarnation state).',
        'Cast Basic Attack combo until fourth strike unlocks Resonance Skill: Crescent Divinity.',
        'Activate Jue Echo skill for sustained Spectro AoE.',
        'Cast Illuminous Epiphany (Resonance Skill) at max 50 Incandescence stacks for maximum multiplier.',
        'Cast Resonance Liberation: Purge of Light if available.',
        'Execute Outro Skill to transition back to support rotation.',
      ],
    },
    ascensionMaterials: {
      bossMaterial: 'Elegy Tacet Core',
      specialty: "Loong's Pearl",
      forgeryMaterial: 'Waveworn Residue',
      weeklyBossMaterial: "Sentinel's Dagger",
    },
    evidenceTier: 'community-consensus',
    dataSource: 'Game8 / Prydwen / WuWa Akademiya / 2026-11',
    lastUpdated: '2026-10-23',
  },

  changli: {
    characterId: 'changli',
    characterName: 'Changli',
    roleSummary: 'Fusion Dual-DPS / Burst Sub-DPS with fluid True Sight aerial combos.',
    bestWeapons: [
      { name: 'Blazing Brilliance', rarity: 'S', isSignature: true, notes: 'Best in slot: Crit DMG and stacking Resonance Skill DMG' },
      { name: 'Emerald of Genesis', rarity: 'S', notes: '5-Star Standard: Crit Rate, Energy Regen, and ATK%' },
      { name: 'Commando of Conviction', rarity: 'A', notes: '4-Star alternative with ATK% upon casting Intro Skill' },
      { name: 'Lumingloss', rarity: 'A', notes: '4-Star Battle Pass: Basic and Heavy Attack DMG bonus' },
    ],
    bestEchoSets: [
      {
        setName: 'Molten Rift (5pc)',
        description: '+10% Fusion DMG, +30% Resonance Liberation DMG for 15s',
        mainEchoSkill: 'Inferno Rider (4-Cost - Fusion DMG and Basic Attack bonus)',
      },
    ],
    statPriorities: {
      cost4: ['Crit Rate', 'Crit DMG'],
      cost3: ['Fusion DMG%', 'Fusion DMG%'],
      cost1: ['ATK%', 'ATK%'],
      substats: ['Crit Rate', 'Crit DMG', 'Resonance Skill DMG%', 'ATK%', 'Energy Regen (aim ~115-125%)'],
    },
    skillPriority: [
      'Forte Circuit (Flaming Sacrifice)',
      'Resonance Liberation (Radiance of Feathers)',
      'Resonance Skill (Tripartite Flames)',
      'Basic Attack',
      'Intro Skill',
    ],
    rotationGuide: {
      overview: 'Cycle Tripartite Flames and True Sight strikes to accumulate 4 Enflamement stacks, detonating Flaming Sacrifice before Outro.',
      steps: [
        'Intro Skill enters True Sight: Charge mode.',
        'Cast True Sight attack to gain 1 Enflamement stack.',
        'Cast Resonance Skill charge into True Sight: Conquest to gain second stack.',
        'Cast second Resonance Skill charge into True Sight: Charge for third stack.',
        'Cast Resonance Liberation to instantly gain max 4 Enflamement stacks.',
        'Execute Heavy Attack: Flaming Sacrifice for huge AoE burst.',
        'Summon Inferno Rider Echo and swap with Outro Skill (grants +20% Fusion DMG and +25% Resonance Liberation DMG).',
      ],
    },
    ascensionMaterials: {
      bossMaterial: 'Rage Tacet Core',
      specialty: 'Pavo Plum',
      forgeryMaterial: 'Metallic Drip',
      weeklyBossMaterial: "Sentinel's Dagger",
    },
    evidenceTier: 'community-consensus',
    dataSource: 'Game8 / Prydwen / WuWa Akademiya / 2026-11',
    lastUpdated: '2026-10-23',
  },

  calcharo: {
    characterId: 'calcharo',
    characterName: 'Calcharo',
    roleSummary: 'Electro Sustained DPS executing high-damage Death Messenger combos during Phantom Realm.',
    bestWeapons: [
      { name: 'Lustrous Razor', rarity: 'S', notes: '5-Star Standard: Ideal synergy with Resonance Liberation' },
      { name: 'Autumntrace', rarity: 'A', notes: '4-Star Battle Pass: Crit Rate and stacking ATK' },
      { name: 'Helios Cleaver', rarity: 'A', notes: '4-Star accessible option with ATK% scaling' },
    ],
    bestEchoSets: [
      {
        setName: 'Void Thunder (5pc)',
        description: '+10% Electro DMG, Heavy Attack and Resonance Skill DMG +30% for 15s',
        mainEchoSkill: 'Thundering Mephis or Tempest Mephis (4-Cost)',
      },
    ],
    statPriorities: {
      cost4: ['Crit Rate', 'Crit DMG'],
      cost3: ['Electro DMG%', 'Electro DMG%'],
      cost1: ['ATK%', 'ATK%'],
      substats: ['Crit Rate', 'Crit DMG', 'Resonance Liberation DMG%', 'ATK%', 'Energy Regen (aim ~120%)'],
    },
    skillPriority: [
      'Resonance Liberation (Phantom Realm)',
      'Forte Circuit (Death Messenger)',
      'Resonance Skill (Exemption)',
      'Basic Attack',
      'Intro Skill',
    ],
    rotationGuide: {
      overview: 'Receive Yinlin Outro buff, enter Phantom Realm, and execute 3 Death Messenger combos with dodge cancels.',
      steps: [
        'Intro Skill enters combat after Yinlin Outro buff (+20% Electro, +25% Liberation DMG).',
        'Cast Resonance Skill: Exemption x3 to generate Killing Intent stacks.',
        'Cast Tempest / Thundering Mephis Echo for Electro buffs.',
        'Activate Resonance Liberation: Phantom Realm.',
        'Perform Normal Attack combo into Death Messenger heavy strike (repeat up to 3 times).',
        'Exit on Outro Skill to rotate back to supports.',
      ],
    },
    ascensionMaterials: {
      bossMaterial: 'Thundering Mephis Core',
      specialty: 'Iris',
      forgeryMaterial: 'Waveworn Residue',
      weeklyBossMaterial: 'Monument Bell',
    },
    evidenceTier: 'community-consensus',
    dataSource: 'Game8 / Prydwen / WuWa Akademiya / 2026-11',
    lastUpdated: '2026-10-23',
  },

  encore: {
    characterId: 'encore',
    characterName: 'Encore',
    roleSummary: 'Fusion Main DPS alternating between ranged Wooly blasts and close-range Cosmos Rampage.',
    bestWeapons: [
      { name: 'Stringmaster', rarity: 'S', notes: '5-Star: High Crit Rate and All-Attribute DMG bonus' },
      { name: 'Cosmic Ripples', rarity: 'S', notes: '5-Star Standard: Energy Regen and Normal Attack DMG% stacking' },
      { name: 'Augment', rarity: 'A', notes: '4-Star Battle Pass: ATK% and Crit Rate upon Liberation' },
      { name: 'Jinzhou Keeper', rarity: 'A', notes: '4-Star accessible option with ATK and HP bonus' },
    ],
    bestEchoSets: [
      {
        setName: 'Molten Rift (5pc)',
        description: '+10% Fusion DMG, +30% Resonance Liberation DMG for 15s',
        mainEchoSkill: 'Inferno Rider (4-Cost - Fusion DMG amplify)',
      },
    ],
    statPriorities: {
      cost4: ['Crit Rate', 'Crit DMG'],
      cost3: ['Fusion DMG%', 'Fusion DMG%'],
      cost1: ['ATK%', 'ATK%'],
      substats: ['Crit Rate', 'Crit DMG', 'Basic Attack DMG%', 'Resonance Skill DMG%', 'ATK%'],
    },
    skillPriority: [
      'Basic Attack (Wooly Attack)',
      'Resonance Liberation (Cosmos: Rampage)',
      'Forte Circuit (Dissonance Gauge)',
      'Resonance Skill (Flaming Woolies)',
      'Intro Skill',
    ],
    rotationGuide: {
      overview: 'Activate Cosmos Rampage for enhanced strikes and execute swap-cancel on Cosmos Rupture heavy attack.',
      steps: [
        'Intro Skill triggers upon swapping from Sanhua or Changli.',
        'Cast Resonance Skill: Flaming Woolies for Fusion DMG over time.',
        'Activate Resonance Liberation: Cosmos: Rampage.',
        'Execute enhanced 4-strike normal attack sequences.',
        'At max Dissonance gauge, hold Heavy Attack for Cosmos Rupture (swap-cancelable during windup).',
        'Trigger Inferno Rider Echo and transition Outro.',
      ],
    },
    ascensionMaterials: {
      bossMaterial: 'Rage Tacet Core',
      specialty: 'Pecok Flower',
      forgeryMaterial: 'Helix',
      weeklyBossMaterial: 'Dreamless Feather',
    },
    evidenceTier: 'community-consensus',
    dataSource: 'Game8 / Prydwen / WuWa Akademiya / 2026-11',
    lastUpdated: '2026-10-23',
  },

  yinlin: {
    characterId: 'yinlin',
    characterName: 'Yinlin',
    roleSummary: 'Electro Sub-DPS and Coordinated Attacker providing Electro and Liberation DMG deepen buffs.',
    bestWeapons: [
      { name: 'Stringmaster', rarity: 'S', isSignature: true, notes: 'Best in slot: +36% Crit Rate, All-Attribute DMG, and off-field ATK%' },
      { name: 'Cosmic Ripples', rarity: 'S', notes: '5-Star Standard: Energy Regen and ATK' },
      { name: 'Augment', rarity: 'A', notes: '4-Star Battle Pass: Crit Rate and Liberation ATK boost' },
      { name: 'Variation', rarity: 'A', notes: '4-Star option for accelerated Concerto energy' },
    ],
    bestEchoSets: [
      {
        setName: 'Moonlit Clouds (5pc)',
        description: '+10% Energy Regen, Outro gives +22.5% ATK to next resonator for 15s',
        mainEchoSkill: 'Impermanence Heron (4-Cost - grants +12% All-DMG Amplify)',
      },
      {
        setName: 'Void Thunder (5pc)',
        description: '+10% Electro DMG, Heavy Attack and Skill DMG +30% for personal damage',
        mainEchoSkill: 'Tempest Mephis (4-Cost)',
      },
    ],
    statPriorities: {
      cost4: ['Crit Rate', 'Crit DMG'],
      cost3: ['Electro DMG%', 'Electro DMG% (or Energy Regen)'],
      cost1: ['ATK%', 'ATK%'],
      substats: ['Crit Rate', 'Crit DMG', 'ATK%', 'Energy Regen (aim ~125%)', 'Resonance Liberation DMG%'],
    },
    skillPriority: [
      'Forte Circuit (Chameleon Execution)',
      'Resonance Skill (Magnetic Roar)',
      'Resonance Liberation (Thundering Wrath)',
      'Basic Attack',
      'Intro Skill',
    ],
    rotationGuide: {
      overview: 'Apply Sinner\'s Mark, cast Liberation and Heron Echo, and Outro into Electro or Liberation-scaling Main DPS.',
      steps: [
        'Intro Skill hits enemy and triggers Zap puppet.',
        'Cast Resonance Skill: Magnetic Roar to mark enemies with Sinner\'s Mark.',
        'Cast Basic Attack combo to fill Judgment Points on Forte gauge.',
        'Execute Heavy Attack: Chameleon Execution to trigger Judgment strikes.',
        'Cast Resonance Liberation: Thundering Wrath.',
        'Summon Impermanence Heron Echo and perform Outro Skill into Calcharo or Xiangli Yao.',
      ],
    },
    ascensionMaterials: {
      bossMaterial: 'Group Abomination Core',
      specialty: 'Coriolus',
      forgeryMaterial: 'Helix',
      weeklyBossMaterial: 'Dreamless Feather',
    },
    evidenceTier: 'community-consensus',
    dataSource: 'Game8 / Prydwen / WuWa Akademiya / 2026-11',
    lastUpdated: '2026-10-23',
  },

  zhezhi: {
    characterId: 'zhezhi',
    characterName: 'Zhezhi',
    roleSummary: 'Glacio Sub-DPS providing Coordinated Glacio attacks and Resonance Skill DMG deepen buffs.',
    bestWeapons: [
      { name: 'Rime-Draped Sprouts', rarity: 'S', isSignature: true, notes: 'Best in slot: Crit DMG, ATK% and +52% Basic/Skill DMG' },
      { name: 'Stringmaster', rarity: 'S', notes: '5-Star alternative: Crit Rate and off-field ATK%' },
      { name: 'Cosmic Ripples', rarity: 'S', notes: '5-Star Standard: Energy Regen and ATK' },
      { name: 'Variation', rarity: 'A', notes: '4-Star accessible option for fast Concerto rotation' },
    ],
    bestEchoSets: [
      {
        setName: 'Moonlit Clouds (5pc)',
        description: '+10% Energy Regen, Outro grants +22.5% ATK to next character',
        mainEchoSkill: 'Impermanence Heron (4-Cost - +12% DMG deepen)',
      },
      {
        setName: 'Freezing Frost (5pc)',
        description: '+10% Glacio DMG, +30% Basic Attack DMG for personal sub-DPS',
        mainEchoSkill: 'Lumahoof (4-Cost)',
      },
    ],
    statPriorities: {
      cost4: ['Crit Rate', 'Crit DMG'],
      cost3: ['Glacio DMG%', 'Glacio DMG% (or Energy Regen)'],
      cost1: ['ATK%', 'ATK%'],
      substats: ['Energy Regen (aim ~130%)', 'Crit Rate', 'Crit DMG', 'ATK%', 'Resonance Skill DMG%'],
    },
    skillPriority: [
      'Forte Circuit (Phantasmic Imprints)',
      'Resonance Skill (Stroke of Genius)',
      'Resonance Liberation (Living Canvas)',
      'Intro Skill',
      'Basic Attack',
    ],
    rotationGuide: {
      overview: 'Place 3 Phantasmic Imprints with Skill, trigger Forte teleports, summon Living Canvas, and Outro into Jinhsi or Glacio DPS.',
      steps: [
        'Intro Skill deals Glacio DMG and creates initial Phantasmic Imprint.',
        'Cast Resonance Skill to deploy second and third Imprints.',
        'Cast Heavy Attack to consume Imprints for heavy AoE Glacio burst.',
        'Cast Resonance Liberation: Living Canvas for off-field coordinated Crane summons.',
        'Activate Impermanence Heron Echo and Outro into Jinhsi (+25% Resonance Skill DMG Deepen, +20% Glacio DMG Deepen).',
      ],
    },
    ascensionMaterials: {
      bossMaterial: 'Sound-Keeping Tacet Core',
      specialty: 'Lanternberry',
      forgeryMaterial: 'Helix',
      weeklyBossMaterial: 'Monument Bell',
    },
    evidenceTier: 'community-consensus',
    dataSource: 'Game8 / Prydwen / WuWa Akademiya / 2026-11',
    lastUpdated: '2026-10-23',
  },

  verina: {
    characterId: 'verina',
    characterName: 'Verina',
    roleSummary: 'Universal Spectro Healer providing +15% All-Type DMG deepen and +15% Team ATK.',
    bestWeapons: [
      { name: 'Variation', rarity: 'A', notes: 'Best in slot: Generates massive Concerto Energy on Resonance Skill' },
      { name: 'Cosmic Ripples', rarity: 'S', notes: '5-Star: High base ATK and Energy Regen' },
      { name: 'Comet Flare', rarity: 'A', notes: '4-Star: Healing bonus scaling on HP' },
      { name: 'Rectifier of Voyager', rarity: 'A', notes: '3-Star F2P Energy Regen backup' },
    ],
    bestEchoSets: [
      {
        setName: 'Rejuvenating Glow (5pc)',
        description: '+10% Healing Bonus, +15% ATK to all party members for 30s upon healing',
        mainEchoSkill: 'Bell-Borne Geochelone (4-Cost - Shield, 10% DMG amp, 50% DMG reduction)',
      },
    ],
    statPriorities: {
      cost4: ['Healing Bonus%'],
      cost3: ['Energy Regen', 'Energy Regen'],
      cost1: ['ATK%', 'ATK%'],
      substats: ['Energy Regen (aim ~160-180%)', 'ATK%', 'Flat ATK', 'DEF%'],
    },
    skillPriority: [
      'Forte Circuit (Photosynthesis Energy)',
      'Resonance Liberation (Arboreal Flourish)',
      'Resonance Skill (Sprout Bloom)',
      'Basic Attack',
      'Intro Skill',
    ],
    rotationGuide: {
      overview: 'Fast 3-second cycle to deploy Bell-Borne shield, trigger Arboreal Flourish, and Outro buff for the entire party.',
      steps: [
        'Intro Skill launches Verina into the air.',
        'Perform Mid-Air Attack string (3 hits) to consume Photosynthesis Energy and generate Concerto.',
        'Cast Resonance Skill: Sprout Bloom on landing.',
        'Cast Resonance Liberation: Arboreal Flourish to trigger party heal and mark enemies with Photosynthesis Mark.',
        'Activate Bell-Borne Geochelone Echo for shield and party DMG boost.',
        'Execute Outro Skill: Blossom (+15% All-Type DMG Deepen to all teammates for 30s).',
      ],
    },
    ascensionMaterials: {
      bossMaterial: 'Howler Core',
      specialty: 'Belle Poppy',
      forgeryMaterial: 'Helix',
      weeklyBossMaterial: 'Monument Bell',
    },
    evidenceTier: 'community-consensus',
    dataSource: 'Game8 / Prydwen / WuWa Akademiya / 2026-11',
    lastUpdated: '2026-10-23',
  },

  shorekeeper: {
    characterId: 'shorekeeper',
    characterName: 'Shorekeeper',
    roleSummary: 'Premier Universal Healer granting +12.5% Crit Rate, +25% Crit DMG, and Stellarealm domain support.',
    bestWeapons: [
      { name: 'Stellar Symphony', rarity: 'S', isSignature: true, notes: 'Best in slot: Energy Regen, HP%, and +14% team ATK buff' },
      { name: 'Variation', rarity: 'A', notes: '4-Star top tier: accelerated Concerto Energy generation' },
      { name: 'Rectifier of Voyager', rarity: 'A', notes: '3-Star Energy Regen budget weapon' },
    ],
    bestEchoSets: [
      {
        setName: 'Rejuvenating Glow (5pc)',
        description: '+10% Healing Bonus, +15% Team ATK upon heal for 30s',
        mainEchoSkill: 'Fallacy of No Return (4-Cost - Team Energy and ATK boost)',
      },
    ],
    statPriorities: {
      cost4: ['Healing Bonus%', 'Crit DMG'],
      cost3: ['Energy Regen', 'Energy Regen'],
      cost1: ['HP%', 'HP%'],
      substats: ['Energy Regen (aim ~230-250%)', 'HP%', 'Flat HP', 'DEF%'],
    },
    skillPriority: [
      'Resonance Liberation (End-Stella Realm)',
      'Forte Circuit (Astral Butterfly)',
      'Resonance Skill (Chaos Theory)',
      'Intro Skill',
      'Basic Attack',
    ],
    rotationGuide: {
      overview: 'Deploy Stellarealm domain, summon Fallacy of No Return, and transfer Crit Rate / Crit DMG buffs to Main DPS.',
      steps: [
        'Intro Skill enters and deploys domain foundation.',
        'Cast Resonance Skill: Chaos Theory to heal and generate Collapse Cores.',
        'Perform Basic Attack chain to morph into Astral Butterfly and fill Concerto.',
        'Activate Resonance Liberation: End-Stella Realm to expand party Crit Rate/DMG domain.',
        'Summon Fallacy of No Return Echo for team-wide Energy recovery.',
        'Swap out via Outro Skill: Binary Butterfly for instant team crit enhancements.',
      ],
    },
    ascensionMaterials: {
      bossMaterial: 'Topological Confinement',
      specialty: 'Nova',
      forgeryMaterial: 'Helix',
      weeklyBossMaterial: "Sentinel's Dagger",
    },
    evidenceTier: 'community-consensus',
    dataSource: 'Game8 / Prydwen / WuWa Akademiya / 2026-11',
    lastUpdated: '2026-10-23',
  },

  mortefi: {
    characterId: 'mortefi',
    characterName: 'Mortefi',
    roleSummary: 'Top-tier Fusion Sub-DPS providing Coordinated Attacks and +38% Heavy Attack DMG Deepen.',
    bestWeapons: [
      { name: 'Static Mist', rarity: 'S', notes: '5-Star Standard: Crit Rate, Energy Regen, and +10% ATK transfer upon Outro' },
      { name: 'Cadenza', rarity: 'A', notes: '4-Star top pick: Concerto Energy regen on Resonance Skill' },
      { name: 'Undying Flame', rarity: 'A', notes: '4-Star option: +20% Resonance Liberation DMG' },
    ],
    bestEchoSets: [
      {
        setName: 'Moonlit Clouds (5pc)',
        description: '+10% Energy Regen, Outro grants +22.5% ATK to next character',
        mainEchoSkill: 'Impermanence Heron (4-Cost - +12% DMG deepen)',
      },
    ],
    statPriorities: {
      cost4: ['Crit Rate', 'Crit DMG'],
      cost3: ['Fusion DMG%', 'Fusion DMG% (or Energy Regen)'],
      cost1: ['ATK%', 'ATK%'],
      substats: ['Energy Regen (aim ~135%)', 'Crit Rate', 'Crit DMG', 'ATK%', 'Resonance Liberation DMG%'],
    },
    skillPriority: [
      'Resonance Liberation (Violent Finale)',
      'Resonance Skill (Passionate Variation)',
      'Forte Circuit (Annoyance Stacks)',
      'Intro Skill',
      'Basic Attack',
    ],
    rotationGuide: {
      overview: 'Fast concerto rotation to cast Violent Finale and Heron, buffing Jiyan or Heavy Attack DPS by +38%.',
      steps: [
        'Intro Skill enters after healer rotation.',
        'Cast Resonance Skill: Passionate Variation x2 to fill Annoyance gauge.',
        'Cast Resonance Liberation: Violent Finale for off-field Coordinated Attacks.',
        'Summon Impermanence Heron Echo.',
        'Outro Skill triggers immediately into Jiyan (+38% Heavy Attack DMG Deepen for 14s).',
      ],
    },
    ascensionMaterials: {
      bossMaterial: 'Rage Tacet Core',
      specialty: 'Coriolus',
      forgeryMaterial: 'Phlogiston',
      weeklyBossMaterial: 'Monument Bell',
    },
    evidenceTier: 'community-consensus',
    dataSource: 'Game8 / Prydwen / WuWa Akademiya / 2026-11',
    lastUpdated: '2026-10-23',
  },

  sanhua: {
    characterId: 'sanhua',
    characterName: 'Sanhua',
    roleSummary: 'Lightning-fast 4-second Quickswap Sub-DPS with +38% Basic Attack DMG Deepen Outro.',
    bestWeapons: [
      { name: 'Emerald of Genesis', rarity: 'S', notes: '5-Star Standard: Crit Rate, Energy Regen, and ATK%' },
      { name: 'Commando of Conviction', rarity: 'A', notes: '4-Star: ATK% upon casting Intro Skill' },
      { name: 'Lunar Cutter', rarity: 'A', notes: '4-Star alternative with ATK stacks' },
    ],
    bestEchoSets: [
      {
        setName: 'Moonlit Clouds (5pc)',
        description: '+10% Energy Regen, Outro gives +22.5% ATK to next resonator',
        mainEchoSkill: 'Impermanence Heron (4-Cost - +12% All-DMG Amplify)',
      },
    ],
    statPriorities: {
      cost4: ['Crit Rate', 'Crit DMG'],
      cost3: ['Glacio DMG%', 'Glacio DMG%'],
      cost1: ['ATK%', 'ATK%'],
      substats: ['Crit Rate', 'Crit DMG', 'ATK%', 'Energy Regen (aim ~120%)', 'Basic Attack DMG%'],
    },
    skillPriority: [
      'Forte Circuit (Clarity Burst)',
      'Resonance Liberation (Glacial Bloom)',
      'Resonance Skill (Eternal Frost)',
      'Basic Attack',
      'Intro Skill',
    ],
    rotationGuide: {
      overview: 'Ultra-fast 4-second rotation: deploy ice prisms, detonate timing wheel, and Outro into Encore or Lingyang.',
      steps: [
        'Intro Skill creates Ice Thorn.',
        'Cast Resonance Skill: Eternal Frost to create Ice Glacier.',
        'Cast Resonance Liberation: Glacial Bloom to create Ice Prism.',
        'Hold Heavy Attack: Clarity Burst and release when reticle enters the ice zone to shatter all structures.',
        'Activate Impermanence Heron Echo.',
        'Outro Skill into Encore (+38% Basic Attack DMG Deepen).',
      ],
    },
    ascensionMaterials: {
      bossMaterial: 'Sound-Keeping Tacet Core',
      specialty: 'Wintry Bell',
      forgeryMaterial: 'Metallic Drip',
      weeklyBossMaterial: 'Monument Bell',
    },
    evidenceTier: 'community-consensus',
    dataSource: 'Game8 / Prydwen / WuWa Akademiya / 2026-11',
    lastUpdated: '2026-10-23',
  },

  baizhi: {
    characterId: 'baizhi',
    characterName: 'Baizhi',
    roleSummary: 'Accessible F2P Glacio Sustain providing HP-scaling heals and +15% ATK Euphonia buff.',
    bestWeapons: [
      { name: 'Variation', rarity: 'A', notes: 'Best in slot: Fast Concerto regeneration on Skill' },
      { name: 'Comet Flare', rarity: 'A', notes: '4-Star HP-scaling healing bonus weapon' },
      { name: 'Rectifier of Voyager', rarity: 'A', notes: '3-Star Energy Regen budget weapon' },
    ],
    bestEchoSets: [
      {
        setName: 'Rejuvenating Glow (5pc)',
        description: '+10% Healing Bonus, +15% Team ATK on heal for 30s',
        mainEchoSkill: 'Bell-Borne Geochelone (4-Cost - Shield, 10% DMG amp, 50% DMG reduction)',
      },
    ],
    statPriorities: {
      cost4: ['Healing Bonus%'],
      cost3: ['Energy Regen', 'Energy Regen'],
      cost1: ['HP%', 'HP%'],
      substats: ['Energy Regen (aim ~170-190%)', 'HP%', 'Flat HP', 'DEF%'],
    },
    skillPriority: [
      'Resonance Liberation (Momentary Union)',
      'Forte Circuit (Euphonia Stacks)',
      'Resonance Skill (Emergency Call)',
      'Basic Attack',
      'Intro Skill',
    ],
    rotationGuide: {
      overview: 'Summon You\'tan, generate Euphonia stacks, cast Liberation and Bell-Borne, leaving an ATK-boosting feather.',
      steps: [
        'Intro Skill enters and summons You\'tan.',
        'Cast Resonance Skill: Emergency Call to heal active member.',
        'Basic Attack string to accumulate 4 Euphonia stacks.',
        'Hold Heavy Attack to consume stacks for party heal.',
        'Cast Resonance Liberation: Momentary Union for continuous off-field healing.',
        'Activate Bell-Borne Geochelone Echo.',
        'Outro Skill leaves Euphonia feather granting +15% ATK to the next character.',
      ],
    },
    ascensionMaterials: {
      bossMaterial: 'Sound-Keeping Tacet Core',
      specialty: 'Lanternberry',
      forgeryMaterial: 'Helix',
      weeklyBossMaterial: 'Monument Bell',
    },
    evidenceTier: 'community-consensus',
    dataSource: 'Game8 / Prydwen / WuWa Akademiya / 2026-11',
    lastUpdated: '2026-10-23',
  },

  'rover-spectro': {
    characterId: 'rover-spectro',
    characterName: 'Rover (Spectro)',
    roleSummary: 'Versatile Spectro Burst DPS with time-slow field utility and Diminuendo slashes.',
    bestWeapons: [
      { name: 'Emerald of Genesis', rarity: 'S', notes: '5-Star Standard: Crit Rate, Energy Regen, and ATK%' },
      { name: 'Commando of Conviction', rarity: 'A', notes: '4-Star accessible option with ATK% boost' },
      { name: 'Sword#18', rarity: 'A', notes: '4-Star craftable weapon with Normal Attack bonus' },
    ],
    bestEchoSets: [
      {
        setName: 'Celestial Light (5pc)',
        description: '+10% Spectro DMG, +40% Liberation DMG for 15s',
        mainEchoSkill: 'Mourning Aix (4-Cost - Spectro and Liberation DMG boost)',
      },
    ],
    statPriorities: {
      cost4: ['Crit Rate', 'Crit DMG'],
      cost3: ['Spectro DMG%', 'Spectro DMG%'],
      cost1: ['ATK%', 'ATK%'],
      substats: ['Crit Rate', 'Crit DMG', 'ATK%', 'Resonance Liberation DMG%', 'Energy Regen'],
    },
    skillPriority: [
      'Resonance Liberation (A World Reborn)',
      'Forte Circuit (Resonance Energy)',
      'Resonance Skill (Resonating Slashes)',
      'Basic Attack',
      'Intro Skill',
    ],
    rotationGuide: {
      overview: 'Fill Diminuendo bar, execute heavy resonance slash, unleash Liberation, and time-slow enemies.',
      steps: [
        'Intro Skill enters dealing Spectro DMG.',
        'Cast Resonance Skill: Resonating Slashes.',
        'Basic Attack combo until Diminuendo energy is filled.',
        'Cast Heavy Attack: Resonance to trigger AoE Spectro burst.',
        'Cast Resonance Liberation: A World Reborn.',
        'Cast Mourning Aix Echo and Outro to sub-DPS.',
      ],
    },
    ascensionMaterials: {
      bossMaterial: 'Mysterious Code',
      specialty: 'Pecok Flower',
      forgeryMaterial: 'Metallic Drip',
      weeklyBossMaterial: 'Dreamless Feather',
    },
    evidenceTier: 'community-consensus',
    dataSource: 'Game8 / Prydwen / WuWa Akademiya / 2026-11',
    lastUpdated: '2026-10-23',
  },

  'rover-havoc': {
    characterId: 'rover-havoc',
    characterName: 'Rover (Havoc)',
    roleSummary: 'Top-tier Havoc Burst DPS with devastating Dark Surge scythe combos and Dreamless cancel.',
    bestWeapons: [
      { name: 'Emerald of Genesis', rarity: 'S', notes: '5-Star Standard: Crit Rate, Energy Regen, and ATK%' },
      { name: 'Commando of Conviction', rarity: 'A', notes: '4-Star option with ATK% upon Intro Skill' },
      { name: 'Lumingloss', rarity: 'A', notes: '4-Star Battle Pass: Basic Attack and Heavy Attack bonus' },
    ],
    bestEchoSets: [
      {
        setName: 'Sun-sinking Eclipse (5pc)',
        description: '+10% Havoc DMG, Basic & Heavy Attack DMG +10% stacking up to 4x after skill',
        mainEchoSkill: 'Dreamless (4-Cost - deals +50% extra DMG following Rover\'s Liberation)',
      },
    ],
    statPriorities: {
      cost4: ['Crit Rate', 'Crit DMG'],
      cost3: ['Havoc DMG%', 'Havoc DMG%'],
      cost1: ['ATK%', 'ATK%'],
      substats: ['Crit Rate', 'Crit DMG', 'ATK%', 'Resonance Liberation DMG%', 'Basic Attack DMG%'],
    },
    skillPriority: [
      'Forte Circuit (Dark Surge Mode)',
      'Resonance Liberation (Deadening Abyss)',
      'Resonance Skill (Wingblade)',
      'Basic Attack',
      'Intro Skill',
    ],
    rotationGuide: {
      overview: 'Enter Dark Surge mode, unleash Deadening Abyss, and animation-cancel into Dreamless for massive dual-burst.',
      steps: [
        'Intro Skill triggers upon swapping from Danjin or Sanhua.',
        'Cast Resonance Skill: Wingblade to gain Umbra gauge.',
        'Normal Attack combo until Umbra gauge is fully charged.',
        'Hold Heavy Attack to enter Dark Surge scythe state.',
        'Perform enhanced Dark Surge Normal Attack chain.',
        'Cast Resonance Liberation: Deadening Abyss.',
        'Immediately cast Dreamless Echo Skill to cancel Liberation animation and trigger +50% Dreamless bonus damage.',
        'Outro Skill transitions into supports.',
      ],
    },
    ascensionMaterials: {
      bossMaterial: 'Mysterious Code',
      specialty: 'Pecok Flower',
      forgeryMaterial: 'Metallic Drip',
      weeklyBossMaterial: 'Dreamless Feather',
    },
    evidenceTier: 'community-consensus',
    dataSource: 'Game8 / Prydwen / WuWa Akademiya / 2026-11',
    lastUpdated: '2026-10-23',
  },
}

/**
 * Verified resonators that do not yet have complete, verified build and rotation guides.
 * Builds for these characters must NOT be hallucinated or invented; they will be
 * added only when verified community consensus data becomes available.
 */
export const CHARACTERS_WITHOUT_BUILD: readonly string[] = [
  'camellya',
  'xiangli-yao',
  'lingyang',
  'jianxin',
  'danjin',
  'chixia',
  'yangyang',
  'taoqi',
  'aalto',
  'yuanwu',
  'youhu',
  'lumi',
] as const

/**
 * Checks whether a character currently has a validated build guide.
 * @param characterId Character unique slug/ID
 * @returns boolean
 */
export function hasBuild(characterId: string): boolean {
  return characterId in wuwaBuilds
}

