import { CHASSIS_LIST, getChassisById } from '../data/chassis.js';
import { getFlawById, getQuirkById } from '../data/origin-pool.js';

export function getOriginElements() {
  return {
    originScreen: document.getElementById('origin-screen'),
    originSeed: document.getElementById('origin-seed'),
    originGrade: document.getElementById('origin-grade'),
    chassisTabs: document.getElementById('chassis-tabs'),
    chassisDesc: document.getElementById('origin-chassis-desc'),
    statsGrid: document.getElementById('origin-stats'),
    traitsList: document.getElementById('origin-traits'),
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

function formatDelta(val, suffix = '') {
  if (!val) return '';
  return `${val > 0 ? '+' : ''}${val}${suffix}`;
}

function renderStatCard(label, valueText, deltaVal, suffix = '') {
  const card = makeEl('div', 'stat-card');
  card.appendChild(makeEl('span', 'stat-k', label));
  const strong = makeEl('strong', 'stat-v', valueText);
  if (deltaVal) {
    const delta = makeEl(
      'span',
      `stat-delta ${deltaVal > 0 ? 'delta-pos' : 'delta-neg'}`,
      formatDelta(deltaVal, suffix)
    );
    strong.appendChild(delta);
  }
  card.appendChild(strong);
  return card;
}

function renderTraitCard(title, tag, summary, kindClass) {
  const card = makeEl('div', `trait-card ${kindClass}`.trim());
  const head = makeEl('div', 'trait-head');
  head.appendChild(makeEl('span', 'trait-name', title));
  head.appendChild(makeEl('span', 'trait-tag', tag));
  card.appendChild(head);
  card.appendChild(makeEl('div', 'trait-summary', summary));
  return card;
}

export function renderOriginScreen(els, draft, options) {
  const { rerollsLeft, selectedPactId, onSelectChassis, onSelectPact } = options;
  const chassis = getChassisById(draft.chassisId);

  els.originScreen.hidden = false;
  els.originSeed.textContent = `SEED ${draft.seed} · ROLL #${draft.rerollIndex + 1}`;
  els.originGrade.className = `grade-badge grade-${draft.grade}`;
  els.originGrade.textContent = `${draft.grade}급 편성`;

  els.chassisTabs.innerHTML = '';
  for (const c of CHASSIS_LIST) {
    const btn = makeEl('button', `chassis-tab ${c.id === draft.chassisId ? 'is-active' : ''}`);
    btn.type = 'button';
    btn.style.setProperty('--tab-accent', c.accent);
    btn.appendChild(makeEl('span', 'chassis-code', c.code));
    btn.appendChild(makeEl('span', 'chassis-name', c.name));
    btn.addEventListener('click', () => onSelectChassis(c.id));
    els.chassisTabs.appendChild(btn);
  }

  els.chassisDesc.innerHTML = '';
  const roleLine = makeEl('div');
  roleLine.appendChild(makeEl('strong', '', `${chassis.name} (${chassis.role})`));
  const passiveLine = makeEl('div', '', `고유 패시브 [${chassis.passiveName}]: ${chassis.passiveDesc}`);
  els.chassisDesc.appendChild(roleLine);
  els.chassisDesc.appendChild(passiveLine);

  const s = draft.stats;
  const d = draft.varianceDelta;
  els.statsGrid.innerHTML = '';
  els.statsGrid.appendChild(renderStatCard('MAX HP', String(s.maxHp), d.maxHp));
  els.statsGrid.appendChild(renderStatCard('DASH DMG', String(s.baseDashDamage), d.baseDashDamage));
  els.statsGrid.appendChild(renderStatCard('BOUNCE', `${s.maxBounces}회`, 0));
  els.statsGrid.appendChild(renderStatCard('ENERGY', `${s.energyMax} AP`, 0));
  els.statsGrid.appendChild(renderStatCard('LUCK', s.luck >= 0 ? `+${s.luck}` : String(s.luck), d.luck));
  els.statsGrid.appendChild(renderStatCard('TIMING', `${s.perfectWindowMs}ms`, d.perfectWindowMs, 'ms'));

  els.traitsList.innerHTML = '';
  for (const qId of draft.quirks) {
    const q = getQuirkById(qId);
    if (!q) continue;
    els.traitsList.appendChild(
      renderTraitCard(
        q.name,
        q.tier === 'rare' ? '희귀 특성' : '일반 특성',
        q.summary,
        q.tier === 'rare' ? 'is-rare' : ''
      )
    );
  }
  const flaw = getFlawById(draft.flawId);
  if (flaw) {
    els.traitsList.appendChild(renderTraitCard(flaw.name, '초기 결함', flaw.summary, 'is-flaw'));
  }

  els.btnReroll.disabled = rerollsLeft <= 0;
  els.btnReroll.textContent = rerollsLeft > 0 ? `재추첨 (${rerollsLeft}/1)` : '재추첨 완료 (0/1)';

  els.pactList.innerHTML = '';
  for (const pact of draft.pacts) {
    const selected = pact.id === selectedPactId;
    const btn = makeEl(
      'button',
      `pact-card kind-${pact.kind} ${selected ? 'is-selected' : ''}`.trim()
    );
    btn.type = 'button';

    const head = makeEl('div', 'pact-head');
    head.appendChild(makeEl('span', 'pact-title', pact.name));
    const chanceText =
      pact.kind === 'gambit'
        ? `${pact.tag} ${Math.round(pact.effectiveChance * 100)}%`
        : pact.tag;
    head.appendChild(makeEl('span', 'pact-chance', chanceText));

    btn.appendChild(head);
    btn.appendChild(makeEl('div', 'pact-desc', pact.desc));
    btn.addEventListener('click', () => onSelectPact(pact.id));
    els.pactList.appendChild(btn);
  }
}
