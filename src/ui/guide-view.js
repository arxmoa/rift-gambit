import { getCardById } from '../data/cards.js';
import { GUIDE_TABS, searchGuideEntries } from '../data/guide.js';
import { getRelicById } from '../data/relics.js';

export function getGuideElements() {
  return {
    modal: document.getElementById('guide-modal'),
    backdrop: document.getElementById('guide-backdrop'),
    btnClose: document.getElementById('btn-guide-close'),
    btnDone: document.getElementById('btn-guide-done'),
    btnBgm: document.getElementById('btn-guide-bgm'),
    btnSfx: document.getElementById('btn-guide-sfx'),
    search: document.getElementById('guide-search'),
    tabs: document.getElementById('guide-tabs'),
    count: document.getElementById('guide-count'),
    list: document.getElementById('guide-list'),
    triggers: [
      { el: document.getElementById('btn-open-guide'), tab: 'basics' },
      { el: document.getElementById('btn-origin-guide'), tab: 'effects' },
      { el: document.getElementById('btn-map-guide'), tab: 'tips' },
      { el: document.getElementById('btn-node-guide'), tab: 'lookup' },
      { el: document.getElementById('btn-battle-guide'), tab: 'glossary' },
    ],
  };
}

function makeEl(tag, className, text = '') {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}

function buildGuideCard(item) {
  const card = makeEl('article', `guide-card cat-${item.category || '입문'}`);
  const head = makeEl('div', 'guide-card-head');
  head.appendChild(makeEl('strong', 'guide-card-title', item.title));
  head.appendChild(makeEl('span', 'guide-card-tag', item.tag || item.category));
  card.appendChild(head);

  if (item.summary) {
    card.appendChild(makeEl('div', 'guide-card-summary', item.summary));
  }

  if (Array.isArray(item.cardIds) || Array.isArray(item.relicIds)) {
    const chips = makeEl('div', 'guide-chips');
    for (const cId of item.cardIds || []) {
      const c = getCardById(cId);
      const chip = makeEl('span', 'guide-chip', `카드: ${c ? c.name : cId}`);
      if (c) chip.title = `${c.cost} AP · ${c.desc}`;
      chips.appendChild(chip);
    }
    for (const rId of item.relicIds || []) {
      const r = getRelicById(rId);
      const chip = makeEl('span', 'guide-chip is-relic', `유물: ${r ? r.name : rId}`);
      if (r) chip.title = r.summary;
      chips.appendChild(chip);
    }
    card.appendChild(chips);
  }

  if (Array.isArray(item.points) && item.points.length > 0) {
    const ul = makeEl('ul', 'guide-points');
    for (const p of item.points) {
      ul.appendChild(makeEl('li', '', p));
    }
    card.appendChild(ul);
  }

  return card;
}

export function createGuideController(els, options = {}) {
  const onTap = typeof options.onTap === 'function' ? options.onTap : () => {};
  const getAudioState = typeof options.getAudioState === 'function' ? options.getAudioState : () => ({ bgmMuted: false, sfxMuted: false });
  const onToggleBgm = typeof options.onToggleBgm === 'function' ? options.onToggleBgm : () => {};
  const onToggleSfx = typeof options.onToggleSfx === 'function' ? options.onToggleSfx : () => {};
  let activeTab = 'basics';
  let query = '';

  function syncAudioButtons() {
    const st = getAudioState();
    if (els.btnBgm) els.btnBgm.textContent = st.bgmMuted ? 'BGM: OFF' : 'BGM: ON';
    if (els.btnSfx) els.btnSfx.textContent = st.sfxMuted ? '효과음: OFF' : '효과음: ON';
  }

  function renderTabs() {
    els.tabs.innerHTML = '';
    for (const tab of GUIDE_TABS) {
      const isSelected = !query && activeTab === tab.id;
      const btn = makeEl('button', `guide-tab ${isSelected ? 'is-active' : ''}`.trim(), tab.label);
      btn.type = 'button';
      btn.addEventListener('click', () => {
        onTap();
        activeTab = tab.id;
        if (query) {
          query = '';
          els.search.value = '';
        }
        render();
      });
      els.tabs.appendChild(btn);
    }
  }

  function renderList() {
    const items = searchGuideEntries(query, activeTab);
    els.count.textContent = query
      ? `전체 검색 결과: ${items.length}건`
      : `${GUIDE_TABS.find((t) => t.id === activeTab)?.label || '가이드'} · ${items.length}개 항목`;

    els.list.innerHTML = '';
    if (items.length === 0) {
      els.list.appendChild(
        makeEl('div', 'guide-empty', '일치하는 용어나 공략이 없습니다. 다른 키워드(예: 도탄, 표식, 볼트, 진엔딩)로 검색해 보세요.')
      );
      return;
    }

    for (const item of items) {
      els.list.appendChild(buildGuideCard(item));
    }
    els.list.scrollTop = 0;
  }

  function render() {
    syncAudioButtons();
    renderTabs();
    renderList();
  }

  function open(preferredTab = null) {
    if (preferredTab && GUIDE_TABS.some((t) => t.id === preferredTab)) {
      activeTab = preferredTab;
    }
    query = '';
    els.search.value = '';
    els.modal.hidden = false;
    render();
  }

  function close() {
    els.modal.hidden = true;
  }

  els.search.addEventListener('input', () => {
    query = els.search.value.trim();
    render();
  });

  if (els.btnBgm) {
    els.btnBgm.addEventListener('click', () => {
      onToggleBgm();
      syncAudioButtons();
    });
  }
  if (els.btnSfx) {
    els.btnSfx.addEventListener('click', () => {
      onToggleSfx();
      syncAudioButtons();
    });
  }

  els.backdrop.addEventListener('click', () => { onTap(); close(); });
  els.btnClose.addEventListener('click', () => { onTap(); close(); });
  els.btnDone.addEventListener('click', () => { onTap(); close(); });

  for (const trig of els.triggers) {
    if (!trig.el) continue;
    trig.el.addEventListener('click', () => {
      onTap();
      open(trig.tab);
    });
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !els.modal.hidden) close();
  });

  return { open, close, syncAudioButtons };
}
