import { evaluateChronicleProfile, hasStoryFlag } from './story.js';

const BASE_MUTATIONS = Object.freeze({
  standard: Object.freeze({
    id: 'standard',
    axis: 'balanced',
    name: '표준 감시 프로토콜',
    badge: '표준 패턴',
    desc: '성향 편향 없음 · 기본 보스 패턴 유지',
    hpMult: 1.0,
    attackBonus: 0,
    startShield: 0,
    bonusCredits: 0,
    intentCycle: null,
    extraHazard: null,
  }),
  'order-protocol': Object.freeze({
    id: 'order-protocol',
    axis: 'order',
    name: '철벽 제압 프로토콜',
    badge: '질서 변이',
    desc: '보스 시작 방어막 +14 · 전체 방벽 패턴 강화 (+25 CR)',
    hpMult: 1.05,
    attackBonus: 0,
    startShield: 14,
    bonusCredits: 25,
    intentCycle: ['shield-all', 'slam', 'guard', 'snipe'],
    extraHazard: null,
  }),
  'chaos-overdrive': Object.freeze({
    id: 'chaos-overdrive',
    axis: 'chaos',
    name: '과출력 광폭화',
    badge: '혼돈 변이',
    desc: '보스 HP -10% · 공격 +3 · 광폭 포격 + 폭발 배럴 추가 (+35 CR)',
    hpMult: 0.9,
    attackBonus: 3,
    startShield: 0,
    bonusCredits: 35,
    intentCycle: ['slam', 'snipe', 'lunge', 'slam'],
    extraHazard: { type: 'barrel', x: 180, y: 230 },
  }),
  'rift-singularity': Object.freeze({
    id: 'rift-singularity',
    axis: 'rift',
    name: '심연 특이점 각성',
    badge: '심연 변이',
    desc: '보스 HP +15% · 공격 +2 · 심연 파동/흡수 + 중력 코어 추가 (+45 CR)',
    hpMult: 1.15,
    attackBonus: 2,
    startShield: 6,
    bonusCredits: 45,
    intentCycle: ['rift-pulse', 'drain', 'slam', 'rift-pulse'],
    extraHazard: { type: 'gravity-core', x: 180, y: 224 },
  }),
});

export function resolveBossMutation(run, sector = run?.sector || 1) {
  const profile = evaluateChronicleProfile(run || {});
  const a = run?.alignment || { order: 0, chaos: 0, rift: 0 };

  let base = BASE_MUTATIONS.standard;
  if (profile.dominantAxis === 'order' && a.order >= 3) {
    base = BASE_MUTATIONS['order-protocol'];
  } else if (profile.dominantAxis === 'chaos' && a.chaos >= 3) {
    base = BASE_MUTATIONS['chaos-overdrive'];
  } else if (profile.dominantAxis === 'rift' && a.rift >= 3) {
    base = BASE_MUTATIONS['rift-singularity'];
  }

  let hpMult = base.hpMult;
  let attackBonus = base.attackBonus;
  let startShield = base.startShield;
  let bonusCredits = base.bonusCredits;
  let playerStartShield = 0;
  let playerStartEnergy = 0;
  let playerDashBonus = 0;
  let openingGuard = false;
  const flagNotes = [];

  if (hasStoryFlag(run, 'warden_key_intact') || hasStoryFlag(run, 'arc_warden_breach')) {
    hpMult -= 0.12;
    startShield = 0;
    flagNotes.push('마스터 키 약화 (보스 HP -12%, 초기 방어 해제)');
  }
  if (hasStoryFlag(run, 'warden_key_alarm') || hasStoryFlag(run, 'arc_warden_hunted')) {
    attackBonus += 2;
    bonusCredits += 30;
    flagNotes.push('감시망 경보 (보스 공격 +2, 현상금 +30 CR)');
  }
  if (hasStoryFlag(run, 'arc_ghost_ally') || hasStoryFlag(run, 'arc_ai_partner')) {
    playerStartShield += 10;
    playerStartEnergy += 1;
    flagNotes.push('동맹 지원 (1턴 방어 +10, 에너지 +1 AP)');
  }
  if (
    hasStoryFlag(run, 'arc_ghost_abyss') ||
    hasStoryFlag(run, 'arc_ai_overlord') ||
    hasStoryFlag(run, 'arc_twin_unity')
  ) {
    playerDashBonus += 2;
    attackBonus += 2;
    flagNotes.push('심연 공명 (플레이어 돌진 +2, 보스 공격 +2)');
  }
  if (hasStoryFlag(run, 'arc_oracle_sight') || hasStoryFlag(run, 'arc_oracle_paradox')) {
    openingGuard = true;
    flagNotes.push('예지의 틈 (보스 1턴 공격 지연)');
  }

  return {
    id: base.id,
    sector,
    axis: base.axis,
    name: base.name,
    badge: base.badge,
    desc: base.desc,
    hpMult: Math.max(0.65, hpMult),
    attackBonus,
    startShield,
    bonusCredits,
    intentCycle: base.intentCycle,
    extraHazard: base.extraHazard,
    playerStartShield,
    playerStartEnergy,
    playerDashBonus,
    openingGuard,
    flagNotes,
  };
}
