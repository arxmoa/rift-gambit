import { BATTLE_PHASES, getSelectedCardDef } from '../battle/engine.js';
import { buildCardTooltip, summarizeTurnThreats } from '../battle/tooltips.js';
import { getCardById } from '../data/cards.js';

const EXEC_SHORT = Object.freeze({
  slingshot: '↗ 돌진',
  'aim-shot': '◎ 사격',
  instant: '⚡ 즉시',
});

function makeEl(tag, className, text = '') {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}

function renderIntentBar(el, state) {
  const threat = summarizeTurnThreats(state);
  el.innerHTML = '';
  el.classList.toggle('is-danger', threat.netHpLoss > 0);
  el.classList.toggle('is-safe', threat.incomingTotal > 0 && threat.netHpLoss === 0);
  el.appendChild(makeEl('div', 'intent-summary-line', threat.summaryText));
  if (threat.detailNotes.length > 0) {
    el.appendChild(makeEl('div', 'intent-detail-line', threat.detailNotes.join(' · ')));
  }
}

function renderSelectedCardTip(el, state, timingAssist) {
  const activeCard = getSelectedCardDef(state);
  if (state.phase !== BATTLE_PHASES.PLAYER_TURN || !activeCard) {
    el.hidden = true;
    return;
  }

  const tip = buildCardTooltip(activeCard, state);
  el.hidden = false;
  el.innerHTML = '';
  const lead = `[${activeCard.name}] ${tip.estimateText || tip.badge}`;
  const detail =
    tip.keywords.length > 0
      ? `${tip.keywords[0].term}: ${tip.keywords[0].text}`
      : timingAssist && tip.perfectText
        ? tip.perfectText
        : tip.howTo;
  el.appendChild(makeEl('span', 'card-tip-main', lead));
  el.appendChild(makeEl('span', 'card-tip-sub', detail));
}

function renderHand(els, state, timingAssist, onSelectCard) {
  els.hand.innerHTML = '';
  if (!state) return;
  const canAct = state.phase === BATTLE_PHASES.PLAYER_TURN;

  for (const inst of state.deck.hand) {
    const def = getCardById(inst.cardId);
    if (!def) continue;
    const tip = buildCardTooltip(def, state);
    const selected = state.selectedCardUid === inst.uid;
    const affordable = canAct && state.player.energy >= def.cost;
    const rarity = def.rarity || 'common';

    const btn = makeEl(
      'button',
      `hand-card exec-${def.exec} rarity-${rarity} ${selected ? 'is-selected' : ''}`.trim()
    );
    btn.type = 'button';
    btn.disabled = !affordable;
    btn.title = tip.titleAttr;

    const head = makeEl('div', 'hand-card-head');
    const titleWrap = makeEl('div', 'hand-card-title-wrap');
    titleWrap.appendChild(makeEl('span', 'card-ap-orb', String(def.cost)));
    titleWrap.appendChild(makeEl('span', 'hand-card-name', def.name));
    head.appendChild(titleWrap);
    head.appendChild(makeEl('span', 'hand-card-tag', EXEC_SHORT[def.exec] || tip.badge));

    btn.appendChild(head);

    if (tip.estimateText) {
      const estNum = tip.estimateText.replace('직접 적중 시 ', '');
      btn.appendChild(makeEl('div', 'hand-card-est', estNum));
    }

    btn.appendChild(makeEl('div', 'hand-card-desc', def.desc));
    if (timingAssist && def.perfectDesc) {
      btn.appendChild(makeEl('div', 'hand-card-perfect', `★ ${def.perfectDesc}`));
    }

    btn.addEventListener('click', () => onSelectCard(inst.uid, def));
    els.hand.appendChild(btn);
  }
}

export function syncBattleHud(els, state, opts) {
  if (!state) return;
  const { timingAssist, aimMode, onSelectCard } = opts;
  const p = state.player;

  els.title.textContent = state.encounterName;
  els.turn.textContent = `${state.turn}턴`;
  els.hp.textContent = `${p.hp}/${p.maxHp}`;

  if (els.hpFill) {
    const pct = Math.max(0, Math.min(100, (p.hp / Math.max(1, p.maxHp)) * 100));
    els.hpFill.style.width = `${pct}%`;
    els.hpFill.classList.toggle('is-low', pct <= 30);
    els.hpFill.classList.toggle('is-mid', pct > 30 && pct <= 60);
  }

  els.shield.textContent = `🛡 ${p.shield}`;
  els.shield.title = '이번 턴 적 공격 피해를 대신 흡수합니다 (다음 턴 초기화)';
  els.shield.classList.toggle('has-shield', p.shield > 0);
  els.piles.textContent = `${state.sectorTheme?.name || 'S1'} · 뽑 ${state.deck.drawPile.length} · 버 ${state.deck.discardPile.length} · 제 ${state.deck.exhaustPile.length}`;

  const mut = state.bossMutation;
  if (mut && (mut.id !== 'standard' || mut.flagNotes.length > 0)) {
    els.mutationBanner.hidden = false;
    const flagsText = mut.flagNotes.length > 0 ? ` // ${mut.flagNotes.join(' · ')}` : '';
    els.mutationBanner.textContent = `[${mut.badge}] ${mut.name}: ${mut.desc}${flagsText}`;
  } else {
    els.mutationBanner.hidden = true;
  }

  els.ap.innerHTML = '';
  els.ap.title = `현재 행동력(AP) ${p.energy}/${p.energyMax} — 매 턴 자동 회복`;
  for (let i = 0; i < p.energyMax; i += 1) {
    els.ap.appendChild(makeEl('span', `ap-pip ${i < p.energy ? 'is-on' : ''}`));
  }

  renderIntentBar(els.intentBar, state);
  renderSelectedCardTip(els.cardTip, state, timingAssist);

  const latestLog = state.logs[state.logs.length - 1] || '';
  els.log.textContent = state.phase === BATTLE_PHASES.ENEMY_TURN ? '적 편대 행동 중...' : latestLog;

  const canAct = state.phase === BATTLE_PHASES.PLAYER_TURN;
  els.btnEndTurn.disabled = !canAct;
  els.btnTiming.textContent = timingAssist ? '타이밍: ON' : '타이밍: OFF';
  els.btnTiming.title = 'ON: 적중/방어 순간 원탭 보너스 (실패 무페널티) · OFF: 순수 턴제';
  els.btnTiming.classList.toggle('is-active-toggle', timingAssist);
  els.btnAimMode.textContent = aimMode === 'pull' ? '조준: 당기기' : '조준: 밀기';
  els.btnAimMode.title = '당기기: 새총처럼 반대 방향 발사 / 밀기: 손가락 방향으로 발사';

  renderHand(els, state, timingAssist, onSelectCard);

  const finished = state.phase === BATTLE_PHASES.VICTORY || state.phase === BATTLE_PHASES.DEFEAT;
  els.resultBox.hidden = !finished;
  if (finished) {
    const win = state.phase === BATTLE_PHASES.VICTORY;
    els.resultTitle.textContent = win ? '교전 승리!' : '기체 대파 (GAME OVER)';
    els.resultTitle.className = `battle-result-title ${win ? 'is-win' : 'is-loss'}`;
    const m = state.metrics;
    els.resultMeta.textContent = win
      ? `${state.turn}턴 · 타이밍 ${m.perfectTimings} · 도탄 ${m.bankShots} · 연쇄 ${m.chainHits} · +${state.creditsReward} CR`
      : `${state.turn}턴 생존 · 누적 피해 ${m.totalDamageDealt}`;
    els.btnContinue.textContent = win ? '보상 수령 → 맵 복귀' : '엔딩 리포트 확인';
  }
}
