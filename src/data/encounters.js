export const SECTOR_THEMES = Object.freeze({
  1: Object.freeze({
    sector: 1,
    name: '외곽 궤도망',
    hazardType: 'barrel',
    hazardName: '플라즈마 배럴',
    gimmickDesc: '충돌 시 폭발해 반경 내 적에게 11 피해와 강력한 넉백을 가합니다.',
    accent: '#fb923c',
  }),
  2: Object.freeze({
    sector: 2,
    name: '프리즘 격자대',
    hazardType: 'bumper',
    hazardName: '프리즘 범퍼',
    gimmickDesc: '대시 도탄 +1회 가속, 넉백된 적이 부딪히면 6 충격 피해와 함께 튕겨 나갑니다.',
    accent: '#22d3ee',
  }),
  3: Object.freeze({
    sector: 3,
    name: '심연 특이점',
    hazardType: 'gravity-core',
    hazardName: '중력 코어',
    gimmickDesc: '대시로 스치면 반경 내 적을 중심으로 끌어당기며 5 압궤 피해를 줍니다.',
    accent: '#a78bfa',
  }),
});

export const SECTOR1_ENCOUNTERS = Object.freeze([
  Object.freeze({
    id: 's1-patrol',
    sector: 1,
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
    sector: 1,
    name: '방벽 돌파조',
    creditsReward: 38,
    enemies: [
      { archetype: 'bulwark', x: 180, y: 125 },
      { archetype: 'lancer', x: 92, y: 98 },
      { archetype: 'splitter', x: 268, y: 110 },
    ],
    hazards: [
      { type: 'barrel', x: 122, y: 170 },
      { type: 'barrel', x: 238, y: 170 },
    ],
  }),
  Object.freeze({
    id: 's1-crossfire',
    sector: 1,
    name: '교차 사격망',
    creditsReward: 44,
    enemies: [
      { archetype: 'stalker', x: 96, y: 162 },
      { archetype: 'splitter', x: 264, y: 162 },
      { archetype: 'bulwark', x: 180, y: 96 },
      { archetype: 'lancer', x: 180, y: 188 },
    ],
    hazards: [{ type: 'barrel', x: 180, y: 142 }],
  }),
]);

export const SECTOR2_ENCOUNTERS = Object.freeze([
  Object.freeze({
    id: 's2-prism-net',
    sector: 2,
    name: '프리즘 직조 편대',
    creditsReward: 44,
    enemies: [
      { archetype: 'prism-weaver', x: 180, y: 102 },
      { archetype: 'rammer', x: 98, y: 166 },
      { archetype: 'lancer', x: 262, y: 166 },
    ],
    hazards: [
      { type: 'bumper', x: 132, y: 132 },
      { type: 'bumper', x: 228, y: 132 },
    ],
  }),
  Object.freeze({
    id: 's2-siphon-ring',
    sector: 2,
    name: '흡혈 공명대',
    creditsReward: 48,
    enemies: [
      { archetype: 'siphon', x: 105, y: 118 },
      { archetype: 'siphon', x: 255, y: 118 },
      { archetype: 'rammer', x: 180, y: 186 },
    ],
    hazards: [
      { type: 'bumper', x: 180, y: 128 },
      { type: 'barrel', x: 180, y: 232 },
    ],
  }),
  Object.freeze({
    id: 's2-ricochet-hall',
    sector: 2,
    name: '굴절 화망 회랑',
    creditsReward: 52,
    enemies: [
      { archetype: 'prism-weaver', x: 116, y: 100 },
      { archetype: 'bulwark', x: 244, y: 100 },
      { archetype: 'rammer', x: 116, y: 186 },
      { archetype: 'siphon', x: 244, y: 186 },
    ],
    hazards: [
      { type: 'bumper', x: 180, y: 144 },
      { type: 'bumper', x: 180, y: 238 },
    ],
  }),
]);

export const SECTOR3_ENCOUNTERS = Object.freeze([
  Object.freeze({
    id: 's3-singularity-watch',
    sector: 3,
    name: '특이점 경계조',
    creditsReward: 56,
    enemies: [
      { archetype: 'void-stalker', x: 102, y: 130 },
      { archetype: 'void-stalker', x: 258, y: 130 },
      { archetype: 'gravity-monk', x: 180, y: 92 },
    ],
    hazards: [
      { type: 'gravity-core', x: 180, y: 162 },
      { type: 'barrel', x: 116, y: 210 },
    ],
  }),
  Object.freeze({
    id: 's3-abyss-choir',
    sector: 3,
    name: '심연 성가대',
    creditsReward: 60,
    enemies: [
      { archetype: 'gravity-monk', x: 112, y: 104 },
      { archetype: 'gravity-monk', x: 248, y: 104 },
      { archetype: 'siphon', x: 180, y: 192 },
      { archetype: 'rammer', x: 180, y: 126 },
    ],
    hazards: [
      { type: 'gravity-core', x: 180, y: 158 },
      { type: 'bumper', x: 96, y: 218 },
    ],
  }),
  Object.freeze({
    id: 's3-event-horizon',
    sector: 3,
    name: '사건 지평선 매복',
    creditsReward: 64,
    enemies: [
      { archetype: 'void-stalker', x: 94, y: 114 },
      { archetype: 'void-stalker', x: 266, y: 114 },
      { archetype: 'prism-weaver', x: 180, y: 96 },
      { archetype: 'siphon', x: 180, y: 196 },
    ],
    hazards: [
      { type: 'gravity-core', x: 132, y: 154 },
      { type: 'gravity-core', x: 228, y: 154 },
    ],
  }),
]);

export const ELITE_ENCOUNTERS = Object.freeze([
  Object.freeze({
    id: 'elite-s1-hunters',
    sector: 1,
    name: '정예 사냥꾼 편대',
    creditsReward: 62,
    enemies: [
      { archetype: 'reaver', x: 180, y: 122 },
      { archetype: 'lancer', x: 94, y: 118 },
      { archetype: 'splitter', x: 266, y: 150 },
    ],
    hazards: [
      { type: 'barrel', x: 128, y: 168 },
      { type: 'barrel', x: 232, y: 118 },
    ],
  }),
  Object.freeze({
    id: 'elite-s2-aegis',
    sector: 2,
    name: '정예 프리즘 수호기갑',
    creditsReward: 74,
    enemies: [
      { archetype: 'aegis-elite', x: 180, y: 118 },
      { archetype: 'prism-weaver', x: 98, y: 146 },
      { archetype: 'rammer', x: 262, y: 146 },
    ],
    hazards: [
      { type: 'bumper', x: 126, y: 196 },
      { type: 'bumper', x: 234, y: 196 },
    ],
  }),
  Object.freeze({
    id: 'elite-s3-executor',
    sector: 3,
    name: '정예 심연 집행 편대',
    creditsReward: 88,
    enemies: [
      { archetype: 'abyss-executor', x: 180, y: 114 },
      { archetype: 'gravity-monk', x: 96, y: 152 },
      { archetype: 'void-stalker', x: 264, y: 152 },
    ],
    hazards: [
      { type: 'gravity-core', x: 180, y: 174 },
      { type: 'barrel', x: 118, y: 102 },
    ],
  }),
]);

export const BOSS_ENCOUNTERS = Object.freeze([
  Object.freeze({
    id: 'boss-s1-warden',
    sector: 1,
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
    id: 'boss-s2-arbiter',
    sector: 2,
    name: 'BOSS // 프리즘 심판관 베타',
    creditsReward: 120,
    enemies: [
      { archetype: 'prism-arbiter', x: 180, y: 112 },
      { archetype: 'prism-weaver', x: 94, y: 156 },
      { archetype: 'rammer', x: 266, y: 156 },
    ],
    hazards: [
      { type: 'bumper', x: 118, y: 204 },
      { type: 'bumper', x: 242, y: 204 },
      { type: 'barrel', x: 180, y: 174 },
    ],
  }),
  Object.freeze({
    id: 'boss-s3-sovereign',
    sector: 3,
    name: 'BOSS // 심연 군주 오메가',
    creditsReward: 150,
    enemies: [
      { archetype: 'abyss-sovereign', x: 180, y: 108 },
      { archetype: 'gravity-monk', x: 92, y: 148 },
      { archetype: 'void-stalker', x: 268, y: 148 },
    ],
    hazards: [
      { type: 'gravity-core', x: 180, y: 184 },
      { type: 'bumper', x: 106, y: 214 },
      { type: 'barrel', x: 254, y: 214 },
    ],
  }),
]);

export function getSectorTheme(sector = 1) {
  const s = ((Math.max(1, Number(sector) || 1) - 1) % 3) + 1;
  return SECTOR_THEMES[s] || SECTOR_THEMES[1];
}

export function pickEncounterForNode(nodeType, sector = 1, floor = 0, explicitIndex = null) {
  const s = ((Math.max(1, Number(sector) || 1) - 1) % 3) + 1;
  if (nodeType === 'boss') {
    return BOSS_ENCOUNTERS[s - 1] || BOSS_ENCOUNTERS[0];
  }
  if (nodeType === 'elite') {
    return ELITE_ENCOUNTERS[s - 1] || ELITE_ENCOUNTERS[0];
  }
  const bySector = s === 3 ? SECTOR3_ENCOUNTERS : s === 2 ? SECTOR2_ENCOUNTERS : SECTOR1_ENCOUNTERS;
  const idx = Number.isInteger(explicitIndex)
    ? explicitIndex % bySector.length
    : Math.max(0, floor) % bySector.length;
  return bySector[idx];
}
