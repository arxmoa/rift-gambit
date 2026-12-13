import { computeGambitChance } from '../core/origin.js';
import { MIN_DECK_SIZE, SKIP_REWARD_CREDITS } from '../core/rewards.js';
import { getCardById } from '../data/cards.js';
import { getChassisById } from '../data/chassis.js';

const EXEC_LABEL = Object.freeze({
  slingshot: '슬링샷',
  'aim-shot': '조준 사격',
  instant: '즉시 발동',
});

export function getNodeElements() {
  return {
    screen: document.getElementById('node-screen'),
    eyebrow: document.getElementById('node-eyebrow'),
    title: document.getElementById('node-title'),
    subtitle: document.getElementById('node-subtitle'),
    body: document.getElementById('node-body'),
    actions: document.getElementById('node-actions'),
  };
}

function makeEl(tag, className, text = '') {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}

function makeChoiceCard({ name, tag, desc, perfect, tone = '', disabled = false, onClick }) {
  const btn = makeEl('button', `choice-card ${tone}`.trim());
  btn.type = 'button';
  btn.disabled = disabled;
  const head = makeEl('div', 'choice-head');
  head.appendChild(makeEl('span', 'choice-name', name));
  head.appendChild(makeEl('span', 'choice-tag', tag));
  btn.appendChild(head);
  btn.appendChild(makeEl('div', 'choice-desc', desc));
  if (perfect) btn.appendChild(makeEl('div', 'choice-perfect', `Perfect: ${perfect}`));
  if (onClick && !disabled) btn.addEventListener('click', onClick);
  return btn;
}

export function renderRewardView(els, run, handlers) {
  const reward = run.pendingReward;
  els.screen.hidden = false;
  els.eyebrow.textContent = reward.isBossVictory ? 'SECTOR BOSS CLEARED' : 'BATTLE REWARD';
  els.title.textContent = reward.isBossVictory ? '보스 격파 전리품' : '전술 카드 보상 (3택 1)';
  els.subtitle.textContent = `${reward.encounterName} · +${reward.credits} CR 획득 · ${reward.turns}턴 · Perfect ${reward.perfectTimings}회`;

  els.body.innerHTML = '';
  for (const cardId of reward.cardChoices) {
    const card = getCardById(cardId);
    if (!card) continue;
    const tone = card.exec === 'aim-shot' ? 'tone-amber' : card.exec === 'instant' ? 'tone-emerald' : '';
    els.body.appendChild(
      makeChoiceCard({
        name: card.name,
        tag: `${card.cost} AP · ${EXEC_LABEL[card.exec] || card.exec}`,
        desc: card.desc,
        perfect: card.perfectDesc || '',
        tone,
        onClick: () => handlers.onPickCard(card.id),
      })
    );
  }

  els.actions.innerHTML = '';
  const skipBtn = makeEl('button', 'btn', `카드 스킵 (+${SKIP_REWARD_CREDITS} CR 전환)`);
  skipBtn.type = 'button';
  skipBtn.addEventListener('click', () => handlers.onSkip());
  els.actions.appendChild(skipBtn);
}

export function renderRestView(els, run, uiState, handlers) {
  const healAmt = Math.max(10, Math.round(run.pilot.maxHp * 0.35));
  const canPurge = run.deck.length > MIN_DECK_SIZE;

  els.screen.hidden = false;
  els.eyebrow.textContent = `SECTOR ${run.sector}-${run.floor} // REST SITE`;
  els.title.textContent = '정비 거점';
  els.subtitle.textContent = `현재 HP ${run.pilot.hp}/${run.pilot.maxHp} · 보유 덱 ${run.deck.length}장 · 1가지 정비를 선택하세요.`;

  els.body.innerHTML = '';
  els.actions.innerHTML = '';

  if (uiState.showPurgeList) {
    els.body.appendChild(makeEl('div', 'choice-desc', '제거할 카드 1장을 선택하세요.'));
    const grid = makeEl('div', 'purge-grid');
    run.deck.forEach((cardId, idx) => {
      const card = getCardById(cardId);
      const btn = makeChoiceCard({
        name: card ? card.name : cardId,
        tag: card ? `${card.cost} AP` : '-',
        desc: card ? card.desc : '',
        tone: 'tone-rose',
        onClick: () => handlers.onPurgeCard(idx),
      });
      grid.appendChild(btn);
    });
    els.body.appendChild(grid);

    const cancelBtn = makeEl('button', 'btn', '정비 선택으로 돌아가기');
    cancelBtn.type = 'button';
    cancelBtn.addEventListener('click', () => handlers.onTogglePurge(false));
    els.actions.appendChild(cancelBtn);
    return;
  }

  els.body.appendChild(
    makeChoiceCard({
      name: '긴급 수리',
      tag: `+${healAmt} HP`,
      desc: `최대 체력의 35%를 즉시 회복합니다. (${Math.min(run.pilot.maxHp, run.pilot.hp + healAmt)}/${run.pilot.maxHp})`,
      tone: 'tone-emerald',
      onClick: () => handlers.onHeal(),
    })
  );
  els.body.appendChild(
    makeChoiceCard({
      name: '프레임 보강',
      tag: '최대 HP +6',
      desc: `최대 체력과 현재 체력을 영구적으로 +6 증가시킵니다.`,
      tone: 'tone-amber',
      onClick: () => handlers.onReinforce(),
    })
  );
  els.body.appendChild(
    makeChoiceCard({
      name: '덱 정제 (카드 제거)',
      tag: canPurge ? '1장 제거' : '최소 4장 유지',
      desc: '불필요한 기본 카드를 제거해 덱 순환 밀도를 높입니다.',
      tone: 'tone-violet',
      disabled: !canPurge,
      onClick: () => handlers.onTogglePurge(true),
    })
  );
}

export function renderShopView(els, run, stock, boughtIds, handlers) {
  els.screen.hidden = false;
  els.eyebrow.textContent = `SECTOR ${run.sector}-${run.floor} // BLACK MARKET`;
  els.title.textContent = '암시장 상점';
  els.subtitle.textContent = `보유 크레딧: ${run.economy.credits} CR · HP ${run.pilot.hp}/${run.pilot.maxHp}`;

  els.body.innerHTML = '';
  for (const item of stock) {
    const card = getCardById(item.cardId);
    if (!card) continue;
    const sold = boughtIds.has(item.cardId);
    els.body.appendChild(
      makeChoiceCard({
        name: sold ? `${card.name} (구매 완료)` : card.name,
        tag: `${item.price} CR`,
        desc: card.desc,
        perfect: card.perfectDesc || '',
        tone: 'tone-amber',
        disabled: sold || run.economy.credits < item.price,
        onClick: () => handlers.onBuyCard(item),
      })
    );
  }

  const healSold = boughtIds.has('__heal__');
  els.body.appendChild(
    makeChoiceCard({
      name: healSold ? '긴급 수복 킷 (구매 완료)' : '긴급 수복 킷',
      tag: '35 CR',
      desc: 'HP +15 회복',
      tone: 'tone-emerald',
      disabled: healSold || run.economy.credits < 35 || run.pilot.hp >= run.pilot.maxHp,
      onClick: () => handlers.onBuyHeal(),
    })
  );

  els.actions.innerHTML = '';
  const leaveBtn = makeEl('button', 'btn btn-primary', '상점 나가기 → 맵 복귀');
  leaveBtn.type = 'button';
  leaveBtn.addEventListener('click', () => handlers.onLeave());
  els.actions.appendChild(leaveBtn);
}

export function renderQuickEventView(els, run, handlers) {
  const pct = Math.round(computeGambitChance(0.65, run.pilot.luck) * 100);
  els.screen.hidden = false;
  els.eyebrow.textContent = `SECTOR ${run.sector}-${run.floor} // UNKNOWN SIGNAL`;
  els.title.textContent = '미지 차원 신호 (?)';
  els.subtitle.textContent = '버려진 전술 비콘이 불안정한 주파수로 응답하고 있습니다. (SL-06에서 15종 사건 풀로 확장 예정)';

  els.body.innerHTML = '';
  els.body.appendChild(
    makeChoiceCard({
      name: '안전 회수 프로토콜',
      tag: '확정 100%',
      desc: '크레딧 +28 CR · 질서 +1',
      tone: 'tone-emerald',
      onClick: () => handlers.onResolve('safe'),
    })
  );
  els.body.appendChild(
    makeChoiceCard({
      name: '암호 코어 강제 해독',
      tag: `성공 ${pct}%`,
      desc: '성공: 전술 카드 1장 + 35 CR + 혼돈 +1 / 불행: HP -8 + 심연 +1',
      tone: 'tone-violet',
      onClick: () => handlers.onResolve('gambit'),
    })
  );
  els.actions.innerHTML = '';
}

export function renderOutcomeView(els, run, handlers) {
  const win = run.phase === 'VICTORY';
  const ch = getChassisById(run.pilot.chassisId);
  els.screen.hidden = false;
  els.eyebrow.textContent = win ? 'RUN COMPLETED // VICTORY' : 'SIGNAL LOST // DEFEAT';
  els.title.textContent = win ? '차원 균열 제압 성공!' : '탐색 실패 (GAME OVER)';
  els.subtitle.textContent = `SEED ${run.seed} · ${ch ? ch.name : '-'} (${run.pilot.originGrade || '-'}급)`;

  els.body.innerHTML = '';
  const banner = makeEl(
    'div',
    `outcome-banner ${win ? 'is-victory' : 'is-defeat'}`,
    win
      ? `전체 ${run.maxSectors}개 섹터의 보스를 모두 격파했습니다!`
      : `섹터 ${run.sector}-${run.floor}에서 기체가 파괴되었습니다.`
  );
  els.body.appendChild(banner);

  const grid = makeEl('div', 'summary-grid');
  const pairs = [
    ['도달 구간', `S${run.sector}-${run.floor}`],
    ['승리 교전', `${run.stats.battlesWon}회`],
    ['총 턴 수', `${run.stats.turns}턴`],
    ['Perfect / 도탄', `${run.stats.perfectTimings} / ${run.stats.bankShots}`],
    ['확률 도박', `${run.stats.gambitsWon}승 ${run.stats.gambitsLost}패`],
    ['성향 (질/혼/심)', `${run.alignment.order} / ${run.alignment.chaos} / ${run.alignment.rift}`],
  ];
  for (const [k, v] of pairs) {
    const box = makeEl('div', 'stat-card');
    box.appendChild(makeEl('span', 'stat-k', k));
    box.appendChild(makeEl('strong', 'stat-v', v));
    grid.appendChild(box);
  }
  els.body.appendChild(grid);

  els.actions.innerHTML = '';
  const retryBtn = makeEl('button', 'btn btn-primary', '새 시드로 다시 출격');
  retryBtn.type = 'button';
  retryBtn.addEventListener('click', () => handlers.onNewRun());
  const homeBtn = makeEl('button', 'btn', '타이틀로');
  homeBtn.type = 'button';
  homeBtn.addEventListener('click', () => handlers.onTitle());
  els.actions.appendChild(retryBtn);
  els.actions.appendChild(homeBtn);
}
