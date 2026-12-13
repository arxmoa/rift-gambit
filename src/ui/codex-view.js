import { getCodexProgress } from '../core/codex.js';
import { CARD_POOL } from '../data/cards.js';
import { CHASSIS_LIST } from '../data/chassis.js';
import { MULTI_ENDINGS } from '../data/endings.js';
import { RELIC_POOL } from '../data/relics.js';
import { STORY_CHAINS, getFlagLabel } from '../data/story-chains.js';

const TABS = Object.freeze([
  { id: 'endings', label: '엔딩/업적' },
  { id: 'relics', label: '유물' },
  { id: 'stories', label: '스토리' },
  { id: 'cards', label: '카드' },
]);

export function getCodexElements() {
  return {
    screen: document.getElementById('codex-screen'),
    overallPct: document.getElementById('codex-overall-pct'),
    statsGrid: document.getElementById('codex-stats-grid'),
    tabs: document.getElementById('codex-tabs'),
    list: document.getElementById('codex-list'),
    btnClose: document.getElementById('btn-codex-close'),
  };
}

function makeEl(tag, className, text = '') {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}

function makeItem({ title, tag, desc, locked = false, tone = '' }) {
  const cls = ['codex-item', locked ? 'is-locked' : tone].filter(Boolean).join(' ');
  const card = makeEl('div', cls);
  const head = makeEl('div', 'codex-item-head');
  head.appendChild(makeEl('span', 'codex-item-title', title));
  head.appendChild(makeEl('span', 'codex-item-tag', tag));
  card.appendChild(head);
  card.appendChild(makeEl('div', 'codex-item-desc', desc));
  return card;
}

function renderEndingsTab(container, codex, prog) {
  const ownedEndings = new Set(codex.endings);
  container.appendChild(makeEl('div', 'shop-section-label', `멀티 엔딩 (${prog.endings.count}/${prog.endings.total})`));
  for (const end of MULTI_ENDINGS) {
    const unlocked = ownedEndings.has(end.id);
    container.appendChild(
      makeItem({
        title: unlocked ? `${end.code} · ${end.title}` : `${end.code} · ??? (미해금)`,
        tag: unlocked ? '해금됨' : '잠김',
        desc: unlocked ? `${end.subtitle} — ${end.epilogue}` : '섹터 3 최종 보스 격파 후 해당 성향/스토리 조건을 달성하면 해금됩니다.',
        locked: !unlocked,
        tone: 'is-unlocked-gold',
      })
    );
  }

  container.appendChild(makeEl('div', 'shop-section-label', '기체별 클리어 기록'));
  for (const ch of CHASSIS_LIST) {
    const clears = codex.chassisClears[ch.id] || 0;
    container.appendChild(
      makeItem({
        title: `${ch.name} (${ch.code})`,
        tag: clears > 0 ? `${clears}회 클리어` : '미클리어',
        desc: `${ch.role} · 패시브 [${ch.passiveName}]`,
        locked: clears === 0,
      })
    );
  }

  container.appendChild(
    makeEl('div', 'shop-section-label', `영구 마일스톤 (${prog.milestones.count}/${prog.milestones.total})`)
  );
  for (const m of prog.milestones.items) {
    container.appendChild(
      makeItem({
        title: m.title,
        tag: m.unlocked ? '달성' : '미달성',
        desc: m.desc,
        locked: !m.unlocked,
        tone: 'is-unlocked-violet',
      })
    );
  }
}

function renderRelicsTab(container, codex) {
  const owned = new Set(codex.relics);
  for (const relic of RELIC_POOL) {
    const found = owned.has(relic.id);
    container.appendChild(
      makeItem({
        title: found ? relic.name : '??? (미발견 유물)',
        tag: found ? `${relic.rarity.toUpperCase()} · ${relic.price} CR` : '미발견',
        desc: found ? relic.summary : '상점, ? 사건, 연쇄 스토리에서 획득하면 기록됩니다.',
        locked: !found,
        tone: 'is-unlocked-gold',
      })
    );
  }
}

function renderStoriesTab(container, codex) {
  const done = new Set(codex.completedChains);
  const arcs = new Set(codex.storyArcs);

  for (const chain of STORY_CHAINS) {
    const completed = done.has(chain.id);
    const matchedArcs = [
      ...(chain.sequelSuccess.choices || []),
      ...(chain.sequelFail.choices || []),
    ]
      .flatMap((c) => [c.effect?.addFlag, c.onCrit?.addFlag, c.onSuccess?.addFlag, c.onFail?.addFlag])
      .filter((f) => f && arcs.has(f));
    const uniqueArcs = [...new Set(matchedArcs)];

    container.appendChild(
      makeItem({
        title: completed ? chain.name : `??? (${chain.name})`,
        tag: completed ? '체인 완료' : '미완료',
        desc:
          uniqueArcs.length > 0
            ? `달성 결말: ${uniqueArcs.map((f) => getFlagLabel(f)).join(' · ')}`
            : completed
              ? '초반 안전 분기로 종결되었습니다.'
              : '? 노드에서 발단 사건을 만나 확률 분기를 완료하세요.',
        locked: !completed,
        tone: 'is-unlocked-violet',
      })
    );
  }
}

function renderCardsTab(container, codex) {
  const seen = new Set(codex.cards);
  for (const card of CARD_POOL) {
    const found = seen.has(card.id);
    container.appendChild(
      makeItem({
        title: found ? card.name : '??? (미발견 카드)',
        tag: found ? `${card.cost} AP · ${card.owner.toUpperCase()}` : '미발견',
        desc: found ? `${card.desc}${card.perfectDesc ? ` / Perfect: ${card.perfectDesc}` : ''}` : '전투 보상, 상점, 사건에서 획득하면 도감에 등록됩니다.',
        locked: !found,
      })
    );
  }
}

export function renderCodexScreen(els, codex, activeTab, onSelectTab) {
  const prog = getCodexProgress(codex);
  els.screen.hidden = false;
  els.overallPct.textContent = `수집률 ${prog.overallPct}%`;

  els.statsGrid.innerHTML = '';
  const summary = [
    ['엔딩', `${prog.endings.count}/${prog.endings.total}`],
    ['유물', `${prog.relics.count}/${prog.relics.total}`],
    ['스토리', `${prog.chains.count}/${prog.chains.total}`],
    ['카드', `${prog.cards.count}/${prog.cards.total}`],
  ];
  for (const [k, v] of summary) {
    const box = makeEl('div', 'stat-card');
    box.appendChild(makeEl('span', 'stat-k', k));
    box.appendChild(makeEl('strong', 'stat-v', v));
    els.statsGrid.appendChild(box);
  }

  els.tabs.innerHTML = '';
  for (const t of TABS) {
    const btn = makeEl('button', `codex-tab ${t.id === activeTab ? 'is-active' : ''}`, t.label);
    btn.type = 'button';
    btn.addEventListener('click', () => onSelectTab(t.id));
    els.tabs.appendChild(btn);
  }

  els.list.innerHTML = '';
  if (activeTab === 'relics') renderRelicsTab(els.list, codex);
  else if (activeTab === 'stories') renderStoriesTab(els.list, codex);
  else if (activeTab === 'cards') renderCardsTab(els.list, codex);
  else renderEndingsTab(els.list, codex, prog);
}
