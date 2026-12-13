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

const ESCORT = Object.freeze({
  role: 'escort',
  hpMult: 0.72,
  attackDelta: -2,
  massMult: 0.82,
  radiusDelta: -1,
});

const SWARM = Object.freeze({
  role: 'escort',
  hpMult: 0.6,
  attackDelta: -3,
  massMult: 0.75,
  radiusDelta: -1,
});

const BOSS_ESCORT = Object.freeze({
  role: 'escort',
  hpMult: 0.56,
  attackDelta: -4,
  massMult: 0.75,
  radiusDelta: -2,
});

function unit(archetype, x, y, preset = null, extra = null) {
  return Object.freeze({
    archetype,
    x,
    y,
    ...(preset || {}),
    ...(extra || {}),
  });
}

export const SECTOR1_ENCOUNTERS = Object.freeze([
  Object.freeze({
    id: 's1-patrol',
    sector: 1,
    name: '외곽 정찰대',
    formation: '초반 정찰 · 2기',
    creditsReward: 32,
    enemies: [
      unit('stalker', 118, 138, null, { cycleOffset: 0 }),
      unit('lancer', 242, 118, null, { cycleOffset: 1 }),
    ],
    hazards: [{ type: 'barrel', x: 180, y: 128 }],
  }),
  Object.freeze({
    id: 's1-vanguard',
    sector: 1,
    name: '방벽 돌파조',
    formation: '전위 돌파 · 3기',
    creditsReward: 38,
    enemies: [
      unit('bulwark', 180, 104, null, { cycleOffset: 0 }),
      unit('stalker', 94, 174, null, { cycleOffset: 1 }),
      unit('splitter', 266, 174, null, { cycleOffset: 2 }),
    ],
    hazards: [
      { type: 'barrel', x: 138, y: 146 },
      { type: 'barrel', x: 222, y: 146 },
    ],
  }),
  Object.freeze({
    id: 's1-crossfire',
    sector: 1,
    name: '기함 교차 화망',
    formation: '기함+드론 편대 · 4기',
    creditsReward: 45,
    enemies: [
      unit('bulwark', 180, 92, null, { cycleOffset: 0 }),
      unit('stalker', 92, 158, ESCORT, { cycleOffset: 0 }),
      unit('splitter', 268, 158, ESCORT, { cycleOffset: 1 }),
      unit('lancer', 180, 210, ESCORT, { cycleOffset: 1 }),
    ],
    hazards: [{ type: 'barrel', x: 180, y: 152 }],
  }),
]);

export const SECTOR2_ENCOUNTERS = Object.freeze([
  Object.freeze({
    id: 's2-prism-net',
    sector: 2,
    name: '프리즘 정찰편대',
    formation: '프리즘 선봉 · 3기',
    creditsReward: 44,
    enemies: [
      unit('prism-weaver', 180, 96, null, { cycleOffset: 0 }),
      unit('rammer', 98, 172, null, { cycleOffset: 0 }),
      unit('lancer', 262, 172, null, { cycleOffset: 1 }),
    ],
    hazards: [
      { type: 'bumper', x: 134, y: 134 },
      { type: 'bumper', x: 226, y: 134 },
    ],
  }),
  Object.freeze({
    id: 's2-siphon-ring',
    sector: 2,
    name: '흡혈 포위 편대',
    formation: '중형+호위 드론 · 4기',
    creditsReward: 50,
    enemies: [
      unit('rammer', 180, 92, null, { cycleOffset: 0 }),
      unit('siphon', 90, 148, ESCORT, { cycleOffset: 0 }),
      unit('siphon', 270, 148, ESCORT, { cycleOffset: 1 }),
      unit('stalker', 180, 212, SWARM, { cycleOffset: 2 }),
    ],
    hazards: [
      { type: 'bumper', x: 180, y: 150 },
      { type: 'barrel', x: 110, y: 224 },
    ],
  }),
  Object.freeze({
    id: 's2-ricochet-hall',
    sector: 2,
    name: '프리즘 기함 함대',
    formation: '기함+드론 대편대 · 5기',
    creditsReward: 56,
    enemies: [
      unit('bulwark', 180, 84, null, { cycleOffset: 0 }),
      unit('prism-weaver', 86, 128, ESCORT, { cycleOffset: 0 }),
      unit('siphon', 274, 128, ESCORT, { cycleOffset: 1 }),
      unit('stalker', 114, 198, SWARM, { cycleOffset: 0 }),
      unit('splitter', 246, 198, SWARM, { cycleOffset: 1 }),
    ],
    hazards: [
      { type: 'bumper', x: 180, y: 148 },
      { type: 'bumper', x: 180, y: 240 },
    ],
  }),
]);

export const SECTOR3_ENCOUNTERS = Object.freeze([
  Object.freeze({
    id: 's3-singularity-watch',
    sector: 3,
    name: '특이점 경계편대',
    formation: '중력+드론 편대 · 4기',
    creditsReward: 58,
    enemies: [
      unit('gravity-monk', 180, 86, null, { cycleOffset: 0 }),
      unit('void-stalker', 90, 148, SWARM, { cycleOffset: 0 }),
      unit('void-stalker', 270, 148, SWARM, { cycleOffset: 2 }),
      unit('splitter', 180, 214, SWARM, { cycleOffset: 2 }),
    ],
    hazards: [
      { type: 'gravity-core', x: 180, y: 152 },
      { type: 'barrel', x: 108, y: 226 },
    ],
  }),
  Object.freeze({
    id: 's3-abyss-choir',
    sector: 3,
    name: '심연 성가 함대',
    formation: '돌격 기함+4드론 · 5기',
    creditsReward: 64,
    enemies: [
      unit('rammer', 180, 86, null, { cycleOffset: 0 }),
      unit('gravity-monk', 86, 128, ESCORT, { cycleOffset: 0 }),
      unit('siphon', 274, 128, ESCORT, { cycleOffset: 1 }),
      unit('void-stalker', 114, 200, SWARM, { cycleOffset: 2 }),
      unit('stalker', 246, 200, SWARM, { cycleOffset: 0 }),
    ],
    hazards: [
      { type: 'gravity-core', x: 180, y: 154 },
      { type: 'bumper', x: 96, y: 244 },
    ],
  }),
  Object.freeze({
    id: 's3-event-horizon',
    sector: 3,
    name: '사건 지평선 대편대',
    formation: '쌍중력+5기 편대 · 5기',
    creditsReward: 68,
    enemies: [
      unit('prism-weaver', 180, 82, null, { cycleOffset: 0 }),
      unit('void-stalker', 80, 126, SWARM, { cycleOffset: 0 }),
      unit('void-stalker', 280, 126, SWARM, { cycleOffset: 1 }),
      unit('siphon', 122, 206, ESCORT, { cycleOffset: 1 }),
      unit('splitter', 238, 206, SWARM, { cycleOffset: 2 }),
    ],
    hazards: [
      { type: 'gravity-core', x: 126, y: 152 },
      { type: 'gravity-core', x: 234, y: 152 },
    ],
  }),
]);

export const ELITE_ENCOUNTERS = Object.freeze([
  Object.freeze({
    id: 'elite-s1-hunters',
    sector: 1,
    name: '정예 사냥꾼 편대',
    formation: '정예 기함+2호위 · 3기',
    creditsReward: 64,
    enemies: [
      unit('reaver', 180, 114, null, { cycleOffset: 0 }),
      unit('lancer', 88, 138, ESCORT, { cycleOffset: 1 }),
      unit('splitter', 272, 162, ESCORT, { cycleOffset: 2 }),
    ],
    hazards: [
      { type: 'barrel', x: 126, y: 182 },
      { type: 'barrel', x: 234, y: 114 },
    ],
  }),
  Object.freeze({
    id: 'elite-s2-aegis',
    sector: 2,
    name: '정예 프리즘 수호함대',
    formation: '정예 기함+3호위 · 4기',
    creditsReward: 76,
    enemies: [
      unit('aegis-elite', 180, 98, null, { cycleOffset: 0 }),
      unit('prism-weaver', 86, 134, ESCORT, { cycleOffset: 0 }),
      unit('rammer', 274, 134, ESCORT, { cycleOffset: 1 }),
      unit('stalker', 180, 208, SWARM, { cycleOffset: 2 }),
    ],
    hazards: [
      { type: 'bumper', x: 118, y: 194 },
      { type: 'bumper', x: 242, y: 194 },
    ],
  }),
  Object.freeze({
    id: 'elite-s3-executor',
    sector: 3,
    name: '정예 심연 집행함대',
    formation: '정예 기함+3호위 · 4기',
    creditsReward: 90,
    enemies: [
      unit('abyss-executor', 180, 96, null, { cycleOffset: 0 }),
      unit('gravity-monk', 84, 146, ESCORT, { cycleOffset: 0 }),
      unit('void-stalker', 276, 146, SWARM, { cycleOffset: 2 }),
      unit('splitter', 180, 220, SWARM, { cycleOffset: 2 }),
    ],
    hazards: [
      { type: 'gravity-core', x: 180, y: 162 },
      { type: 'barrel', x: 112, y: 92 },
    ],
  }),
]);

export const BOSS_ENCOUNTERS = Object.freeze([
  Object.freeze({
    id: 'boss-s1-warden',
    sector: 1,
    name: 'BOSS // 궤도 감시자 알파',
    formation: '보스 기함+2호위 · 3기',
    creditsReward: 95,
    enemies: [
      unit('warden', 180, 108, null, { cycleOffset: 0 }),
      unit('lancer', 82, 174, ESCORT, { cycleOffset: 1 }),
      unit('stalker', 278, 174, ESCORT, { cycleOffset: 2 }),
    ],
    hazards: [
      { type: 'barrel', x: 108, y: 108 },
      { type: 'barrel', x: 252, y: 108 },
    ],
  }),
  Object.freeze({
    id: 'boss-s2-arbiter',
    sector: 2,
    name: 'BOSS // 프리즘 심판관 베타',
    formation: '보스 기함+3호위 · 4기',
    creditsReward: 120,
    enemies: [
      unit('prism-arbiter', 180, 100, null, { cycleOffset: 0 }),
      unit('prism-weaver', 80, 146, SWARM, { cycleOffset: 0 }),
      unit('stalker', 280, 146, SWARM, { cycleOffset: 0 }),
      unit('splitter', 180, 254, SWARM, { cycleOffset: 2 }),
    ],
    hazards: [
      { type: 'bumper', x: 102, y: 206 },
      { type: 'bumper', x: 258, y: 206 },
      { type: 'barrel', x: 180, y: 166 },
    ],
  }),
  Object.freeze({
    id: 'boss-s3-sovereign',
    sector: 3,
    name: 'BOSS // 심연 군주 오메가',
    formation: '보스 기함+4호위 · 5기',
    creditsReward: 150,
    enemies: [
      unit('abyss-sovereign', 180, 96, null, { cycleOffset: 0 }),
      unit('gravity-monk', 78, 134, BOSS_ESCORT, { cycleOffset: 0 }),
      unit('siphon', 282, 134, BOSS_ESCORT, { cycleOffset: 1 }),
      unit('void-stalker', 112, 212, BOSS_ESCORT, { cycleOffset: 2 }),
      unit('void-stalker', 248, 212, BOSS_ESCORT, { cycleOffset: 2 }),
    ],
    hazards: [
      { type: 'gravity-core', x: 180, y: 168 },
      { type: 'bumper', x: 82, y: 246 },
      { type: 'barrel', x: 278, y: 246 },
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
  if (Number.isInteger(explicitIndex)) {
    return bySector[Math.abs(explicitIndex) % bySector.length];
  }
  const f = Math.max(0, Number(floor) || 0);
  const idx = f <= 1 ? 0 : f <= 3 ? 1 : 2;
  return bySector[Math.min(idx, bySector.length - 1)];
}
