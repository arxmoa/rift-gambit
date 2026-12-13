import { getPilotCharacter } from '../data/characters.js';
import { CHASSIS_LIST, getChassisById } from '../data/chassis.js';
import { getFlawById, getQuirkById } from '../data/origin-pool.js';
import { renderPortraitInto } from '../data/portraits.js';

export function getOriginElements() {
  return {
    originScreen: document.getElementById('origin-screen'),
    seedLabel: document.getElementById('origin-seed'),
    gradeBadge: document.getElementById('origin-grade'),
    chassisTabs: document.getElementById('chassis-tabs'),
    chassisDesc: document.getElementById('origin-chassis-desc'),
    statsGrid: document.getElementById('origin-stats'),
    traitList: document.getElementById('origin-traits'),
    btnReroll: document.getElementById('btn-reroll-origin'),
    pactList: document.getElementById('pact-list'),
    btnConfirm: document.getElementById('btn-confirm-origin'),
    btnBack: document.getElementById('btn-origin-back'),
  };
}

function makeEl(tag, className, text = '') {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}

export function renderOriginScreen(els, draft, options = {}) {
  const { rerollsLeft = 0, selectedPactId = null, storyMode = false, onSelectChassis, onSelectPact } = options;
  const chassis = getChassisById(draft.chassisId) || CHASSIS_LIST[0];
  const pilot = getPilotCharacter(chassis.id);

  els.originScreen.hidden = false;
  els.seedLabel.textContent = storyMode ? '스토리 모드 · 주인공 선택' : `SEED ${draft.seed} · A${draft.ascension || 0}`;
  els.gradeBadge.textContent = `${draft.grade}급`;
  els.gradeBadge.className = `grade-badge grade-${draft.grade}`;

  els.chassisTabs.innerHTML = '';
  for (const ch of CHASSIS_LIST) {
    const pc = getPilotCharacter(ch.id);
    const btn = makeEl('button', `chassis-tab ${ch.id === chassis.id ? 'is-active' : ''}`.trim());
    btn.type = 'button';
    const miniAvatar = makeEl('span', 'pilot-tab-avatar');
    renderPortraitInto(miniAvatar, pc.id, pc.avatarGlyph);
    btn.appendChild(miniAvatar);
    btn.appendChild(makeEl('strong', '', pc.pilotName));
    btn.appendChild(makeEl('span', '', ch.name));
    btn.addEventListener('click', () => {
      if (typeof onSelectChassis === 'function') onSelectChassis(ch.id);
    });
    els.chassisTabs.appendChild(btn);
  }

  els.chassisDesc.innerHTML = '';
  const storyBox = makeEl('div', 'pilot-story-box');
  const topRow = makeEl('div', 'pilot-story-top');
  const avatar = makeEl('div', 'pilot-story-avatar');
  renderPortraitInto(avatar, pilot.id, pilot.avatarGlyph);

  const info = makeEl('div', 'pilot-story-info');
  const head = makeEl('div', 'pilot-story-head');
  head.appendChild(makeEl('span', '', `${pilot.callsign} — ${pilot.role}`));
  info.appendChild(head);
  info.appendChild(makeEl('div', 'pilot-story-quote', pilot.tagline));

  topRow.appendChild(avatar);
  topRow.appendChild(info);
  storyBox.appendChild(topRow);
  storyBox.appendChild(makeEl('div', 'pilot-story-bio', pilot.backstory));
  storyBox.appendChild(makeEl('div', 'pilot-story-bio', `핵심 강점: ${pilot.simpleTrait}`));
  els.chassisDesc.appendChild(storyBox);

  els.statsGrid.innerHTML = '';
  const statPairs = storyMode
    ? [
        ['체력', `${draft.stats.maxHp}`],
        ['기본 공격', `${draft.stats.baseDashDamage}`],
        ['행운', draft.stats.luck >= 0 ? `+${draft.stats.luck}` : String(draft.stats.luck)],
        ['초기 자금', `${draft.stats.credits} CR`],
      ]
    : [
        ['최대 HP', `${draft.stats.maxHp}`],
        ['돌진 피해', `${draft.stats.baseDashDamage}`],
        ['도탄 / AP', `${draft.stats.maxBounces}회 / ${draft.stats.energyMax}`],
        ['행운 / 자금', `${draft.stats.luck >= 0 ? `+${draft.stats.luck}` : draft.stats.luck} / ${draft.stats.credits} CR`],
      ];
  for (const [k, v] of statPairs) {
    const card = makeEl('div', 'stat-card');
    card.appendChild(makeEl('span', 'stat-k', k));
    card.appendChild(makeEl('strong', 'stat-v', v));
    els.statsGrid.appendChild(card);
  }

  els.traitList.innerHTML = '';
  for (const qId of draft.quirks) {
    const q = getQuirkById(qId);
    if (!q) continue;
    const item = makeEl('div', 'trait-card is-quirk');
    item.appendChild(makeEl('strong', '', `특성 · ${q.name}`));
    item.appendChild(makeEl('span', '', q.summary));
    els.traitList.appendChild(item);
  }
  const flaw = getFlawById(draft.flawId);
  if (flaw) {
    const item = makeEl('div', 'trait-card is-flaw');
    item.appendChild(makeEl('strong', '', `약점 · ${flaw.name}`));
    item.appendChild(makeEl('span', '', flaw.summary));
    els.traitList.appendChild(item);
  }

  els.btnReroll.disabled = rerollsLeft <= 0;
  els.btnReroll.textContent = rerollsLeft > 0 ? `특성 다시 굴리기 (${rerollsLeft}/1)` : '다시 굴리기 완료';

  els.pactList.innerHTML = '';
  for (const pact of draft.pacts) {
    const isSelected = pact.id === selectedPactId;
    const btn = makeEl('button', `pact-card kind-${pact.kind} ${isSelected ? 'is-selected' : ''}`.trim());
    btn.type = 'button';

    const tagText =
      pact.kind === 'safe'
        ? '확정 지원'
        : pact.kind === 'tradeoff'
          ? '대가 거래'
          : `성공 ${Math.round((pact.effectiveChance || pact.baseChance) * 100)}%`;
    const pHead = makeEl('div', 'pact-head');
    pHead.appendChild(makeEl('strong', '', pact.name));
    pHead.appendChild(makeEl('span', 'pact-tag', tagText));
    btn.appendChild(pHead);
    btn.appendChild(makeEl('div', 'pact-desc', pact.desc));
    btn.addEventListener('click', () => {
      if (typeof onSelectPact === 'function') onSelectPact(pact.id);
    });
    els.pactList.appendChild(btn);
  }

  els.btnConfirm.textContent = `${pilot.pilotName} 출격 → 서막 이야기 시작`;
}
