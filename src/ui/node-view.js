import { buildCardTooltip } from '../battle/tooltips.js';
import { getAscensionProfile } from '../core/endgame.js';
import { MIN_DECK_SIZE, SKIP_REWARD_CREDITS } from '../core/rewards.js';
import { evaluateChronicleProfile, resolveRunEnding } from '../core/story.js';
import { getCardById } from '../data/cards.js';
import { getChassisById } from '../data/chassis.js';
import { getEndingEmblemSvg, renderSvgInto } from '../data/key-visuals.js';
import { getFlagLabel } from '../data/story-chains.js';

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

function makeChoiceCard({ name, tag, desc, perfect, tooltip = '', tone = '', disabled = false, onClick }) {
  const btn = makeEl('button', `choice-card ${tone}`.trim());
  btn.type = 'button';
  btn.disabled = disabled;
  if (tooltip) btn.title = tooltip;
  const head = makeEl('div', 'choice-head');
  head.appendChild(makeEl('span', 'choice-name', name));
  head.appendChild(makeEl('span', 'choice-tag', tag));
  btn.appendChild(head);
  btn.appendChild(makeEl('div', 'choice-desc', desc));
  if (perfect) btn.appendChild(makeEl('div', 'choice-perfect', `★ 타이밍 보너스: ${perfect}`));
  if (onClick && !disabled) btn.addEventListener('click', onClick);
  return btn;
}

export function renderRewardView(els, run, handlers) {
  const reward = run.pendingReward;
  els.screen.hidden = false;
  els.eyebrow.textContent = reward.isBossVictory ? 'SECTOR BOSS CLEARED' : 'BATTLE REWARD';
  els.title.textContent = reward.isBossVictory ? '보스 격파 전리품' : '전술 카드 보상 (3택 1)';
  els.subtitle.textContent = run.storyMode
    ? `${reward.encounterName} · +${reward.credits} CR 획득 · ${reward.turns}턴 · 핵심 카드 3택`
    : `${reward.encounterName} · +${reward.credits} CR 획득 · ${reward.turns}턴 · 타이밍 ${reward.perfectTimings}회`;

  els.body.innerHTML = '';
  for (const cardId of reward.cardChoices) {
    const card = getCardById(cardId);
    if (!card) continue;
    const tip = buildCardTooltip(card);
    const tone = card.exec === 'aim-shot' ? 'tone-amber' : card.exec === 'instant' ? 'tone-emerald' : '';
    els.body.appendChild(
      makeChoiceCard({
        name: card.name,
        tag: `${card.cost} AP · ${tip.badge}`,
        desc: card.desc,
        perfect: run.storyMode ? '' : card.perfectDesc || '',
        tooltip: tip.titleAttr,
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
  const asc = getAscensionProfile(run.ascension || 0);
  const healAmt = Math.max(10, Math.round(run.pilot.maxHp * asc.restHealRatio));
  const healPct = Math.round(asc.restHealRatio * 100);
  const canPurge = run.deck.length > MIN_DECK_SIZE;

  els.screen.hidden = false;
  els.eyebrow.textContent = `SECTOR ${run.sector}-${run.floor} // REST SITE`;
  els.title.textContent = '정비 거점';
  els.subtitle.textContent = `현재 체력 ${run.pilot.hp}/${run.pilot.maxHp} · 보유 덱 ${run.deck.length}장 · 1가지 정비를 선택하세요.`;

  els.body.innerHTML = '';
  els.actions.innerHTML = '';

  if (uiState.showPurgeList) {
    els.body.appendChild(makeEl('div', 'choice-desc', '제거할 카드 1장을 선택하세요.'));
    const grid = makeEl('div', 'purge-grid');
    run.deck.forEach((cardId, idx) => {
      const card = getCardById(cardId);
      const tip = card ? buildCardTooltip(card) : null;
      const btn = makeChoiceCard({
        name: card ? card.name : cardId,
        tag: card ? `${card.cost} AP` : '-',
        desc: card ? card.desc : '',
        tooltip: tip ? tip.titleAttr : '',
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
      desc: `최대 체력의 ${healPct}%를 즉시 회복합니다. (${Math.min(run.pilot.maxHp, run.pilot.hp + healAmt)}/${run.pilot.maxHp})`,
      tone: 'tone-emerald',
      onClick: () => handlers.onHeal(),
    })
  );
  els.body.appendChild(
    makeChoiceCard({
      name: '프레임 보강',
      tag: '최대 HP +6',
      desc: '최대 체력과 현재 체력을 영구적으로 +6 증가시킵니다.',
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

export function renderOutcomeView(els, run, handlers) {
  const win = run.phase === 'VICTORY';
  const ch = getChassisById(run.pilot.chassisId);
  const profile = evaluateChronicleProfile(run);
  const ending = resolveRunEnding(run);

  els.screen.hidden = false;
  els.eyebrow.textContent = `${ending.code} // ${win ? 'CHRONICLE ENDING' : 'SIGNAL LOST'} // A${run.ascension || 0}`;
  els.title.textContent = ending.title;
  els.subtitle.textContent = `SEED ${run.seed} · ${ch ? ch.name : '-'} (${run.pilot.originGrade || '-'}급) · ${ending.subtitle}`;

  els.body.innerHTML = '';
  const emblemWrap = makeEl('div', 'outcome-emblem-wrap');
  const emblemBox = makeEl('div', `outcome-emblem tone-${ending.tone || 'neutral'}`);
  renderSvgInto(emblemBox, getEndingEmblemSvg(ending));
  emblemWrap.appendChild(emblemBox);
  els.body.appendChild(emblemWrap);

  const banner = makeEl('div', `outcome-banner ${win ? 'is-victory' : 'is-defeat'}`, ending.epilogue);
  els.body.appendChild(banner);

  if (profile.storyArcFlags.length > 0) {
    els.body.appendChild(
      makeEl(
        'div',
        'story-flag-banner',
        `달성 연쇄 스토리 (${profile.storyArcFlags.length}건): ${profile.storyArcFlags.map((f) => getFlagLabel(f)).join(' · ')}`
      )
    );
  }

  const grid = makeEl('div', 'summary-grid');
  const reach = run.endless ? `심연 D${run.endlessDepth} (S${run.sector}-${run.floor})` : `S${run.sector}-${run.floor}`;
  const pairs = [
    ['엔딩 / 승천', `${ending.code} · A${run.ascension || 0}`],
    ['도달 구간', reach],
    ['승리 교전', `${run.stats.battlesWon}회 (${run.stats.turns}턴)`],
    ['타이밍 / 도탄', `${run.stats.perfectTimings} / ${run.stats.bankShots}`],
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

  const shareToast = makeEl('div', 'toast-msg', '');
  shareToast.hidden = true;
  els.body.appendChild(shareToast);

  els.actions.innerHTML = '';
  if (win && typeof handlers.onEnterEndless === 'function') {
    const endlessBtn = makeEl('button', 'btn btn-primary', '무한 심연 돌입 (SECTOR 4 · DEPTH 1 → ∞)');
    endlessBtn.type = 'button';
    endlessBtn.addEventListener('click', () => handlers.onEnterEndless());
    els.actions.appendChild(endlessBtn);
  }

  const shareRow = makeEl('div', 'share-row');
  const posterBtn = makeEl('button', 'btn', '결과 포스터 PNG');
  posterBtn.type = 'button';
  posterBtn.addEventListener('click', async () => {
    if (typeof handlers.onSharePoster !== 'function') return;
    const msg = await handlers.onSharePoster(run, ending);
    if (msg) {
      shareToast.textContent = msg;
      shareToast.hidden = false;
    }
  });
  const seedBtn = makeEl('button', 'btn', '?seed= 링크 복사');
  seedBtn.type = 'button';
  seedBtn.addEventListener('click', async () => {
    if (typeof handlers.onCopySeed !== 'function') return;
    const msg = await handlers.onCopySeed(run);
    if (msg) {
      shareToast.textContent = msg;
      shareToast.hidden = false;
    }
  });
  shareRow.appendChild(posterBtn);
  shareRow.appendChild(seedBtn);
  els.actions.appendChild(shareRow);

  const retryBtn = makeEl('button', win ? 'btn' : 'btn btn-primary', '새 시드로 다시 출격');
  retryBtn.type = 'button';
  retryBtn.addEventListener('click', () => handlers.onNewRun());
  const homeBtn = makeEl('button', 'btn', '타이틀로');
  homeBtn.type = 'button';
  homeBtn.addEventListener('click', () => handlers.onTitle());
  els.actions.appendChild(retryBtn);
  els.actions.appendChild(homeBtn);
}
