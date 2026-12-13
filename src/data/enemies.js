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
  reaver: Object.freeze({
    id: 'reaver',
    name: '정예 약탈기',
    shape: 'diamond',
    maxHp: 46,
    radius: 19,
    mass: 1.35,
    color: '#f97316',
    attackDamage: 14,
    guardGain: 6,
    moveRange: 72,
    intentCycle: ['lunge', 'snipe', 'guard'],
  }),
  warden: Object.freeze({
    id: 'warden',
    name: '섹터 감시자',
    shape: 'hexagon',
    maxHp: 78,
    radius: 24,
    mass: 2.1,
    color: '#fb7185',
    attackDamage: 15,
    guardGain: 10,
    moveRange: 42,
    intentCycle: ['slam', 'guard', 'snipe', 'slam'],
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
    hazards: [{ type: 'barrel', x: 180, y: 115 }],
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
    hazards: [{ type: 'barrel', x: 180, y: 142 }],
  }),
]);

export const ELITE_ENCOUNTERS = Object.freeze([
  Object.freeze({
    id: 'elite-hunters',
    name: '정예 사냥꾼 편대',
    creditsReward: 62,
    enemies: [
      { archetype: 'reaver', x: 180, y: 122 },
      { archetype: 'lancer', x: 94, y: 118 },
      { archetype: 'stalker', x: 266, y: 150 },
    ],
    hazards: [
      { type: 'barrel', x: 128, y: 168 },
      { type: 'barrel', x: 232, y: 118 },
    ],
  }),
  Object.freeze({
    id: 'elite-bastion',
    name: '정예 철벽 수비대',
    creditsReward: 68,
    enemies: [
      { archetype: 'reaver', x: 115, y: 125 },
      { archetype: 'bulwark', x: 245, y: 125 },
      { archetype: 'lancer', x: 180, y: 182 },
    ],
    hazards: [{ type: 'barrel', x: 180, y: 126 }],
  }),
]);

export const BOSS_ENCOUNTERS = Object.freeze([
  Object.freeze({
    id: 'boss-s1-warden',
    name: 'BOSS // 궤도 감시자 알파',
    creditsReward: 95,
    enemies: [
      { archetype: 'warden', x: 180, y: 118 },
      { archetype: 'lancer', x: 92, y: 158 },
      { archetype: 'stalker', x: 268, y: 158 },
    ],
    hazards: [
      { type: 'barrel', x: 122, y: 116 },
      { type: 'barrel', x: 238, y: 116 },
    ],
  }),
  Object.freeze({
    id: 'boss-s2-warden',
    name: 'BOSS // 균열 집행관 베타',
    creditsReward: 115,
    enemies: [
      { archetype: 'warden', x: 180, y: 112 },
      { archetype: 'reaver', x: 96, y: 154 },
      { archetype: 'bulwark', x: 264, y: 154 },
    ],
    hazards: [
      { type: 'barrel', x: 180, y: 176 },
      { type: 'barrel', x: 108, y: 96 },
    ],
  }),
  Object.freeze({
    id: 'boss-s3-warden',
    name: 'BOSS // 심연 중추 오메가',
    creditsReward: 140,
    enemies: [
      { archetype: 'warden', x: 180, y: 110 },
      { archetype: 'reaver', x: 94, y: 142 },
      { archetype: 'reaver', x: 266, y: 142 },
    ],
    hazards: [
      { type: 'barrel', x: 126, y: 184 },
      { type: 'barrel', x: 234, y: 184 },
    ],
  }),
]);

export function getEnemyArchetype(id) {
  return ENEMY_ARCHETYPES[id] || ENEMY_ARCHETYPES.stalker;
}

export function pickEncounterForNode(nodeType, sector = 1, floor = 0, explicitIndex = null) {
  if (nodeType === 'boss') {
    const idx = Math.max(0, Math.min(BOSS_ENCOUNTERS.length - 1, sector - 1));
    return BOSS_ENCOUNTERS[idx];
  }
  if (nodeType === 'elite') {
    const idx = (sector + floor) % ELITE_ENCOUNTERS.length;
    return ELITE_ENCOUNTERS[idx];
  }
  const idx = Number.isInteger(explicitIndex)
    ? explicitIndex % SECTOR1_ENCOUNTERS.length
    : (floor + sector - 1) % SECTOR1_ENCOUNTERS.length;
  return SECTOR1_ENCOUNTERS[idx];
}
