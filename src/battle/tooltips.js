export const EXEC_UI = Object.freeze({
  slingshot: Object.freeze({
    badge: '드래그 돌진',
    howTo: '카드를 선택한 뒤 아레나를 드래그해 돌진 발사',
  }),
  'aim-shot': Object.freeze({
    badge: '드래그 사격',
    howTo: '이동 없이 아레나를 드래그해 직선 방향으로 발사',
  }),
  instant: Object.freeze({
    badge: '탭 즉시사용',
    howTo: '카드를 한 번 탭하면 드래그 없이 즉시 효과 발동',
  }),
});

export const INTENT_INFO = Object.freeze({
  lunge: Object.freeze({ icon: '⚔', name: '돌격', help: '가까이 이동해 피해를 줍니다.' }),
  slam: Object.freeze({ icon: '⚔', name: '강타', help: '접근 후 강한 피해를 줍니다.' }),
  reposition: Object.freeze({ icon: '⚔', name: '이동공격', help: '위치를 옮기며 공격합니다.' }),
  snipe: Object.freeze({ icon: '🎯', name: '저격', help: '이동 없이 원거리 직선 피해를 줍니다.' }),
  guard: Object.freeze({ icon: '🛡', name: '방어', help: '공격하지 않고 자신에게 방어막을 올립니다.' }),
  'shield-all': Object.freeze({ icon: '🛡', name: '전원방어', help: '살아있는 모든 적에게 방어막을 씌웁니다.' }),
  drain: Object.freeze({ icon: '🩸', name: '흡혈', help: '체력 피해를 주면 그 절반만큼 적이 회복합니다.' }),
  'rift-pulse': Object.freeze({ icon: '🌀', name: '끌어당김', help: '피해를 주며 내 기체를 중앙으로 끌어당깁니다.' }),
});

const KEYWORD_DEFS = Object.freeze([
  {
    key: 'exhaust',
    term: '1회용(소멸)',
    match: (card) => Boolean(card.exhaust),
    text: '이번 전투에서 1번 쓰면 제외되며 다음 전투에 복구됩니다.',
  },
  {
    key: 'bank',
    term: '도탄(벽 반사)',
    match: (card) =>
      Boolean(card.params?.bonusBounces || card.params?.bankedDamageBonus || card.params?.bounceAoeDamage),
    text: '벽이나 범퍼에 튕긴 뒤 적중하면 돌진 피해가 크게 증폭됩니다.',
  },
  {
    key: 'knockback',
    term: '밀치기·충돌',
    match: (card) =>
      Boolean(
        (card.params?.knockbackMult && card.params.knockbackMult > 1) ||
          (card.params?.knockback && card.params.knockback >= 250) ||
          card.params?.collisionDamageBonus ||
          card.params?.collisionShieldBonus
      ),
    text: '밀려난 적이 벽(+5)이나 다른 적(+6)에 부딪히면 추가 충돌 피해가 터집니다.',
  },
  {
    key: 'mark',
    term: '표식',
    match: (card) => Boolean(card.params?.markOnHit || card.params?.markAll),
    text: '표시된 수치만큼 적에게 들어가는 다음 1회 피해를 추가합니다.',
  },
  {
    key: 'vulnerable',
    term: '취약',
    match: (card) => Boolean(card.params?.vulnerableOnHit || card.params?.vulnerableCenterRadius),
    text: '적이 받는 모든 타격·충돌 피해가 수치만큼 계속 늘어납니다.',
  },
  {
    key: 'ignoreShield',
    term: '방어 무시',
    match: (card) => Boolean(card.params?.ignoreShield),
    text: '적의 보라색 방어막을 무시하고 체력(HP)을 직접 깎습니다.',
  },
  {
    key: 'luck',
    term: '행운',
    match: (card) =>
      Boolean(card.params?.luckGain || card.params?.gambitChance || card.perfect?.luckGain),
    text: '행운 1당 확률 판정 성공률이 +1% 올라갑니다.',
  },
]);

export function formatIntentLabel(kind, value) {
  const info = INTENT_INFO[kind] || INTENT_INFO.lunge;
  const isShield = kind === 'guard' || kind === 'shield-all';
  return isShield ? `${info.icon} ${info.name} +${value}` : `${info.icon} ${info.name} ${value}`;
}

export function describeEnemyIntent(intent) {
  if (!intent) return '';
  const info = INTENT_INFO[intent.kind] || INTENT_INFO.lunge;
  return `${info.name}: ${info.help}`;
}

export function estimateSlingshotDamage(card, state) {
  if (!card || card.exec !== 'slingshot' || !state?.player) return null;
  const p = state.player;
  const pm = card.params || {};
  const nextBonus = state.turnFlags?.nextDashBonus || 0;
  const shieldAfter = p.shield + (pm.shieldBeforeDash || 0);
  const shieldBonus = pm.shieldDamageRatio ? Math.round(shieldAfter * pm.shieldDamageRatio) : 0;
  const base =
    (p.baseDashDamage + (pm.damageFlat || 0) + nextBonus) * (pm.damageMult || 1) + shieldBonus;
  return Math.max(1, Math.round(base));
}

export function extractCardKeywords(card) {
  if (!card) return [];
  const out = [];
  for (const def of KEYWORD_DEFS) {
    if (def.match(card)) {
      out.push({ term: def.term, text: def.text });
    }
  }
  return out;
}

export function buildCardTooltip(card, state = null) {
  if (!card) {
    return {
      badge: '',
      howTo: '',
      estimateText: '',
      perfectText: '',
      keywords: [],
      titleAttr: '',
    };
  }

  const execInfo = EXEC_UI[card.exec] || EXEC_UI.instant;
  const est = estimateSlingshotDamage(card, state);
  const estimateText = est !== null ? `직접 적중 시 예상 피해 약 ${est}` : '';
  const perfectText = card.perfectDesc ? `타이밍 성공 보너스: ${card.perfectDesc}` : '';
  const keywords = extractCardKeywords(card);

  const lines = [
    `${card.name} (${card.cost} AP · ${execInfo.badge})`,
    card.desc,
    estimateText,
    perfectText,
    `사용법: ${execInfo.howTo}`,
    ...keywords.map((k) => `• ${k.term}: ${k.text}`),
  ].filter(Boolean);

  return {
    badge: execInfo.badge,
    howTo: execInfo.howTo,
    estimateText,
    perfectText,
    keywords,
    titleAttr: lines.join('\n'),
  };
}

export function summarizeTurnThreats(state) {
  if (!state || !Array.isArray(state.enemies)) {
    return { incomingTotal: 0, netHpLoss: 0, summaryText: '', detailNotes: [] };
  }

  let incomingTotal = 0;
  let attackers = 0;
  const specialKinds = new Set();

  for (const e of state.enemies) {
    if (e.hp <= 0 || !e.intent) continue;
    const k = e.intent.kind;
    if (k === 'guard' || k === 'shield-all') {
      if (k === 'shield-all') specialKinds.add(k);
    } else {
      incomingTotal += e.intent.value || 0;
      attackers += 1;
      if (k === 'drain' || k === 'rift-pulse' || k === 'snipe') {
        specialKinds.add(k);
      }
    }
  }

  const shield = state.player?.shield || 0;
  const netHpLoss = Math.max(0, incomingTotal - shield);

  let summaryText = '이번 턴 적 공격 없음 (방어 준비 중)';
  if (incomingTotal > 0) {
    if (netHpLoss === 0) {
      summaryText = `적 ${attackers}체 예정 공격 ${incomingTotal} → 현재 방어막(${shield})으로 완전 방어!`;
    } else if (shield > 0) {
      summaryText = `적 ${attackers}체 예정 공격 ${incomingTotal} (방어 ${shield} 적용 → 예상 체력 피해 -${netHpLoss})`;
    } else {
      summaryText = `적 ${attackers}체 예정 공격 ${incomingTotal} → 예상 체력 피해 -${netHpLoss}`;
    }
  }

  const detailNotes = [...specialKinds].map((k) => {
    const info = INTENT_INFO[k];
    return `${info.icon} ${info.name}: ${info.help}`;
  });

  return { incomingTotal, netHpLoss, summaryText, detailNotes };
}
