export const ENEMY_ARCHETYPES = Object.freeze({
  stalker: Object.freeze({
    id: 'stalker',
    name: '추적 드론',
    shape: 'diamond',
    maxHp: 26,
    radius: 16,
    mass: 1.0,
    color: '#f472b6',
    attackDamage: 8,
    guardGain: 0,
    moveRange: 64,
    intentCycle: ['lunge', 'lunge', 'reposition'],
  }),
  lancer: Object.freeze({
    id: 'lancer',
    name: '저격 랜서',
    shape: 'triangle',
    maxHp: 22,
    radius: 15,
    mass: 0.9,
    color: '#fbbf24',
    attackDamage: 10,
    guardGain: 4,
    moveRange: 44,
    intentCycle: ['snipe', 'guard', 'snipe'],
  }),
  bulwark: Object.freeze({
    id: 'bulwark',
    name: '중장갑 파수병',
    shape: 'hexagon',
    maxHp: 38,
    radius: 20,
    mass: 1.55,
    color: '#a78bfa',
    attackDamage: 13,
    guardGain: 7,
    moveRange: 36,
    intentCycle: ['guard', 'slam', 'slam'],
  }),
});

export const HAZARD_SPECS = Object.freeze({
  barrel: Object.freeze({
    type: 'barrel',
    name: '플라즈마 배럴',
    radius: 14,
    blastRadius: 96,
    blastDamage: 11,
    blastKnockback: 420,
    color: '#fb923c',
  }),
});

export const SECTOR1_ENCOUNTERS = Object.freeze([
  Object.freeze({
    id: 's1-patrol',
    name: '외곽 정찰대',
    creditsReward: 32,
    enemies: [
      { archetype: 'stalker', x: 110, y: 120 },
      { archetype: 'lancer', x: 255, y: 108 },
      { archetype: 'stalker', x: 185, y: 175 },
    ],
    hazards: [
      { type: 'barrel', x: 180, y: 115 },
    ],
  }),
  Object.freeze({
    id: 's1-vanguard',
    name: '방벽 돌파조',
    creditsReward: 38,
    enemies: [
      { archetype: 'bulwark', x: 180, y: 125 },
      { archetype: 'lancer', x: 92, y: 98 },
      { archetype: 'lancer', x: 268, y: 98 },
    ],
    hazards: [
      { type: 'barrel', x: 122, y: 170 },
      { type: 'barrel', x: 238, y: 170 },
    ],
  }),
  Object.freeze({
    id: 's1-crossfire',
    name: '교차 사격망',
    creditsReward: 44,
    enemies: [
      { archetype: 'stalker', x: 96, y: 162 },
      { archetype: 'stalker', x: 264, y: 162 },
      { archetype: 'bulwark', x: 180, y: 96 },
      { archetype: 'lancer', x: 180, y: 188 },
    ],
    hazards: [
      { type: 'barrel', x: 180, y: 142 },
    ],
  }),
]);

export function getEnemyArchetype(id) {
  return ENEMY_ARCHETYPES[id] || ENEMY_ARCHETYPES.stalker;
}
