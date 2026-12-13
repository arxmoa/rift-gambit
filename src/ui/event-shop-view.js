import { buildCardTooltip } from '../battle/tooltips.js';
import { canSelectEventChoice, computeEventOdds } from '../core/gambit.js';
import { MIN_DECK_SIZE } from '../core/rewards.js';
import { getCardById } from '../data/cards.js';
import { getPilotCharacter } from '../data/characters.js';
import { getCurseById } from '../data/curses.js';
import { getRelicById } from '../data/relics.js';

function makeEl(tag, className, text = '') {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}

function makeChoiceCard({ name, tag, desc, subNote = '', tooltip = '', tone = '', disabled = false, onClick }) {
  const btn = makeEl('button', `choice-card ${tone}`.trim());
  btn.type = 'button';
  btn.disabled = disabled;
  if (tooltip) btn.title = tooltip;
  const head = makeEl('div', 'choice-head');
  head.appendChild(makeEl('span', 'choice-name', name));
  head.appendChild(makeEl('span', 'choice-tag', tag));
  btn.appendChild(head);
  btn.appendChild(makeEl('div', 'choice-desc', desc));
  if (subNote) btn.appendChild(makeEl('div', 'choice-perfect', subNote));
  if (onClick && !disabled) btn.addEventListener('click', onClick);
  return btn;
}

export function renderEventView(els, run, event, onSelectChoice) {
  const pilot = getPilotCharacter(run.pilot?.chassisId);
  els.screen.hidden = false;
  if (event.chainId && event.stage === 2) {
    const branchText = event.branch === 'success' ? '이전 [성공] 분기 후속 이야기' : '이전 [불행] 분기 후속 이야기';
    els.eyebrow.textContent = `연쇄 이야기 제2장 // ${branchText}`;
  } else if (event.chainId && event.stage === 1) {
    els.eyebrow.textContent = `연쇄 이야기 발단 // 제${run.sector}막`;
  } else {
    els.eyebrow.textContent = `제${run.sector}막 ${run.floor}층 // 미지의 조우`;
  }

  els.title.textContent = event.title;
  els.subtitle.textContent = event.prompt;

  els.body.innerHTML = '';
  const reaction =
    event.chainId && event.stage === 2
      ? `◈ 노바: "지난번 선택의 여파가 여기까지 이어졌습니다, ${pilot.pilotName}. 이번 결말이 항해 기록에 남습니다."`
      : `${pilot.avatarGlyph} ${pilot.pilotName}: "잠깐, 흥미로운 반응이 잡혔어. 어떻게 대응할지 정해보자." (체력 ${run.pilot.hp}/${run.pilot.maxHp} · ${run.economy.credits} CR)`;
  els.body.appendChild(makeEl('div', 'event-reaction', reaction));

  for (const choice of event.choices) {
    const check = canSelectEventChoice(run, choice);
    let tag = '확정 100%';
    let tone = 'tone-emerald';
    let subNote = check.ok ? '' : check.reason;

    if (choice.kind === 'gambit') {
      const odds = computeEventOdds(run, choice);
      const sPct = Math.round(odds.successChance * 100);
      const cPct = Math.round(odds.critChance * 100);
      tag = `성공 ${sPct}% (대성공 ${cPct}%)`;
      tone = 'tone-violet';
      if (check.ok && odds.hookLogs.length > 0) {
        subNote = `확률 보정: ${odds.hookLogs.join(', ')}`;
      }
    } else if (choice.kind === 'tradeoff') {
      tag = '거래 / 대가';
      tone = 'tone-amber';
    }

    els.body.appendChild(
      makeChoiceCard({
        name: choice.label,
        tag,
        desc: choice.desc,
        subNote,
        tone,
        disabled: !check.ok,
        onClick: () => onSelectChoice(choice.id),
      })
    );
  }

  els.actions.innerHTML = '';
}

export function renderEventOutcomeView(els, outcome, onContinue) {
  els.screen.hidden = false;
  els.eyebrow.textContent = `이야기 결과 // ${outcome.eventTitle}`;
  els.title.textContent = outcome.tierTitle;
  els.subtitle.textContent = outcome.text;

  els.body.innerHTML = '';
  const bannerCls =
    outcome.tier === 'crit'
      ? 'outcome-banner is-victory'
      : outcome.tier === 'fail'
        ? 'outcome-banner is-defeat'
        : 'outcome-banner';
  els.body.appendChild(makeEl('div', bannerCls, outcome.summary));

  if (outcome.flagLabels && outcome.flagLabels.length > 0) {
    const suffix = outcome.storyOpened
      ? ' — 이후 [?] 노드에서 후속 이야기가 이어집니다.'
      : '';
    els.body.appendChild(
      makeEl('div', 'story-flag-banner', `크로니클 기록: [${outcome.flagLabels.join(', ')}]${suffix}`)
    );
  }

  if (outcome.odds) {
    const sPct = Math.round(outcome.odds.successChance * 100);
    const cPct = Math.round(outcome.odds.critChance * 100);
    els.body.appendChild(
      makeEl('div', 'choice-desc', `판정 확률: 성공 ${sPct}% (대성공 ${cPct}%) · 불행 ${100 - sPct}%`)
    );
  }

  els.actions.innerHTML = '';
  const btn = makeEl(
    'button',
    'btn btn-primary',
    outcome.triggerBattle ? '강제 교전 돌입!' : '항해 맵으로 계속'
  );
  btn.type = 'button';
  btn.addEventListener('click', onContinue);
  els.actions.appendChild(btn);
}

export function renderShopView(els, run, session, handlers) {
  const { inventory, boughtKeys, showPurgeDeck } = session;
  els.screen.hidden = false;
  els.eyebrow.textContent = `제${run.sector}막 ${run.floor}층 // 암시장 보급소`;
  els.title.textContent = '암시장 상점';
  els.subtitle.textContent = `보유 크레딧 ${run.economy.credits} CR · 체력 ${run.pilot.hp}/${run.pilot.maxHp} · 저주 ${run.curses.length}개`;

  els.body.innerHTML = '';
  els.actions.innerHTML = '';

  if (showPurgeDeck) {
    els.body.appendChild(
      makeEl('div', 'choice-desc', `제거할 카드 1장을 선택하세요. (-${inventory.deckPurgePrice} CR)`)
    );
    const grid = makeEl('div', 'purge-grid');
    run.deck.forEach((cardId, idx) => {
      const card = getCardById(cardId);
      const tip = card ? buildCardTooltip(card) : null;
      grid.appendChild(
        makeChoiceCard({
          name: card ? card.name : cardId,
          tag: card ? `${card.cost} AP` : '-',
          desc: card ? card.desc : '',
          tooltip: tip ? tip.titleAttr : '',
          tone: 'tone-rose',
          onClick: () => handlers.onPurgeDeckCard(idx),
        })
      );
    });
    els.body.appendChild(grid);
    const backBtn = makeEl('button', 'btn', '상점 진열대로 돌아가기');
    backBtn.type = 'button';
    backBtn.addEventListener('click', () => handlers.onToggleDeckPurge(false));
    els.actions.appendChild(backBtn);
    return;
  }

  els.body.appendChild(makeEl('div', 'shop-section-label', '유물 진열대'));
  for (const item of inventory.relics) {
    const relic = getRelicById(item.relicId);
    if (!relic) continue;
    const key = `relic:${item.relicId}`;
    const sold = boughtKeys.has(key) || run.relics.includes(relic.id);
    els.body.appendChild(
      makeChoiceCard({
        name: sold ? `${relic.name} (보유/매진)` : relic.name,
        tag: `${item.price} CR`,
        desc: relic.summary,
        tone: 'tone-violet',
        disabled: sold || run.economy.credits < item.price,
        onClick: () => handlers.onBuy({ kind: 'relic', ...item }, key),
      })
    );
  }

  els.body.appendChild(makeEl('div', 'shop-section-label', '전술 카드'));
  for (const item of inventory.cards) {
    const card = getCardById(item.cardId);
    if (!card) continue;
    const tip = buildCardTooltip(card);
    const key = `card:${item.cardId}`;
    const sold = boughtKeys.has(key);
    els.body.appendChild(
      makeChoiceCard({
        name: sold ? `${card.name} (구매 완료)` : `${card.name} (${card.cost} AP · ${tip.badge})`,
        tag: `${item.price} CR`,
        desc: card.desc,
        subNote: !run.storyMode && card.perfectDesc ? `★ 타이밍 보너스: ${card.perfectDesc}` : '',
        tooltip: tip.titleAttr,
        tone: 'tone-amber',
        disabled: sold || run.economy.credits < item.price,
        onClick: () => handlers.onBuy({ kind: 'card', ...item }, key),
      })
    );
  }

  els.body.appendChild(makeEl('div', 'shop-section-label', '강화 · 정비 · 정화'));
  const upg = inventory.upgrade;
  const upgKey = `upg:${upg.id}`;
  const upgSold = boughtKeys.has(upgKey);
  els.body.appendChild(
    makeChoiceCard({
      name: upgSold ? `${upg.name} (적용 완료)` : upg.name,
      tag: `${upg.price} CR`,
      desc: upg.desc,
      tone: 'tone-amber',
      disabled: upgSold || run.economy.credits < upg.price,
      onClick: () => handlers.onBuy({ kind: 'upgrade', upgradeId: upg.id }, upgKey),
    })
  );

  const healSold = boughtKeys.has('heal');
  els.body.appendChild(
    makeChoiceCard({
      name: healSold ? '긴급 수복 킷 (구매 완료)' : '긴급 수복 킷',
      tag: `${inventory.heal.price} CR`,
      desc: `체력 +${inventory.heal.amount} 즉시 회복`,
      tone: 'tone-emerald',
      disabled: healSold || run.economy.credits < inventory.heal.price || run.pilot.hp >= run.pilot.maxHp,
      onClick: () => handlers.onBuy({ kind: 'heal' }, 'heal'),
    })
  );

  const purgeDeckDone = boughtKeys.has('purge-deck');
  const canPurgeDeck = run.deck.length > MIN_DECK_SIZE && run.economy.credits >= inventory.deckPurgePrice;
  els.body.appendChild(
    makeChoiceCard({
      name: purgeDeckDone ? '덱 카드 제거 (이용 완료)' : '덱 카드 제거',
      tag: `${inventory.deckPurgePrice} CR`,
      desc: '불필요한 카드 1장을 덱에서 영구 제거합니다.',
      disabled: purgeDeckDone || !canPurgeDeck,
      onClick: () => handlers.onToggleDeckPurge(true),
    })
  );

  for (const curseId of run.curses) {
    const curse = getCurseById(curseId);
    if (!curse) continue;
    els.body.appendChild(
      makeChoiceCard({
        name: `저주 정화: ${curse.name}`,
        tag: `${curse.purgeCost} CR`,
        desc: `제거 효과: ${curse.summary}`,
        tone: 'tone-rose',
        disabled: run.economy.credits < curse.purgeCost,
        onClick: () => handlers.onBuy({ kind: 'purge-curse', curseId }, `curse:${curseId}`),
      })
    );
  }

  const leaveBtn = makeEl('button', 'btn btn-primary', '상점 나가기 → 맵 복귀');
  leaveBtn.type = 'button';
  leaveBtn.addEventListener('click', handlers.onLeave);
  els.actions.appendChild(leaveBtn);
}
