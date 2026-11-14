import type { Character, CharacterBuild } from './types'

export function createFallbackBuild(character: Character): CharacterBuild {
  return character.build ?? {
    characterId: character.id,
    characterName: character.name,
    roleSummary: 'Template guide pending verified community data.',
    bestWeapons: [{
      name: 'Pending verification',
      rarity: 'A',
      notes: 'No verified weapon recommendation is available yet.',
    }],
    bestEchoSets: [{
      setName: 'Pending verification',
      description: 'No verified Echo Sonata recommendation is available yet.',
    }],
    statPriorities: {
      cost4: ['Pending verification'],
      cost3: ['Pending verification'],
      cost1: ['Pending verification'],
      substats: ['Pending verification'],
    },
    skillPriority: ['Pending verification'],
    rotationGuide: {
      overview: 'Rotation guidance will be added after the character data is verified.',
      steps: ['Use this template as a placeholder until a sourced guide is available.'],
    },
    evidenceTier: 'placeholder',
    dataSource: 'Awaiting verified community data',
    lastUpdated: 'Pending',
  }
}
