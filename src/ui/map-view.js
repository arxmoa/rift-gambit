import { resolveBossMutation } from '../core/boss-mutation.js';
import { MAP_ROWS, NODE_META, getMapNodeById, getSelectableNodeIds } from '../core/map-gen.js';
import { getChapterGoal } from '../core/narrative.js';
import { evaluateChronicleProfile } from '../core/story.js';
import { getCharacter, getPilotCharacter } from '../data/characters.js';
import { getCurseById } from '../data/curses.js';
import { getSectorTheme } from '../data/enemies.js';
import { getFlawById, getQuirkById } from '../data/origin-pool.js';
import { renderPortraitInto } from '../data/portraits.js';
import { getRelicById } from '../data/relics.js';
import { getMapChatter } from '../data/story-epilogues.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const COL_X_PCT = [19, 50, 81];

export function getMapElements() {
  return {
    screen: document.getElementById('map-screen'),
    sectorPill: document.getElementById('map-sector-pill'),
    seedLabel: document.getElementById('map-seed-label'),
    storyCard: document.getElementById('map-story-card'),
    sectorTheme: document.getElementById('map-sector-theme'),
    hp: document.getElementById('map-hp'),
    credits: document.getElementById('map-credits'),
    luck: document.getElementById('map-luck'),
    deckCount: document.getElementById('map-deck-count'),
    pilotLine: document.getElementById('map-pilot-line'),
    badges: document.getElementById('map-badges'),
    alignOrder: document.getElementById('map-align-order'),
    alignChaos: document.getElementById('map-align-chaos'),
    alignRift: document.getElementById('map-align-rift'),
    chronicleStatus: document.getElementById('map-chronicle-status'),
    canvasWrap: document.getElementById('map-canvas-wrap'),
    edgesSvg: document.getElementById('map-edges-svg'),
    nodesLayer: document.getElementById('map-nodes-layer'),
    chronicle: document.getElementById('map-chronicle'),
    btnTitle: document.getElementById('btn-map-title'),
    btnAbandon: document.getElementById('btn-map-abandon'),
  };
}

function getNodePosPct(node) {
  const x = COL_X_PCT[node.col] ?? 50;
  const t = node.row / Math.max(1, MAP_ROWS - 1);
  const y = 90 - t * 80;
  return { x, y };
}

function addChip(container, text, cls = '', tooltip = '') {
  const el = document.createElement('span');
  el.className = `run-chip ${cls}`.trim();
  el.textContent = text;
  if (tooltip) el.title = tooltip;
  container.appendChild(el);
}

function renderStoryCard(container, run) {
  const chapter = getChapterGoal(run);
  const chatter = getMapChatter(run);
  const speaker = getCharacter(chatter.speaker);
  container.innerHTML = '';

  const head = document.createElement('div');
  head.className = 'map-chapter-head';
  const titleEl = document.createElement('strong');
  titleEl.className = 'map-chapter-title';
  titleEl.textContent = chapter.actLabel;
  head.appendChild(titleEl);
  container.appendChild(head);

  const goalEl = document.createElement('div');
  goalEl.className = 'map-chapter-goal';
  goalEl.textContent = chapter.goal;
  container.appendChild(goalEl);

  const row = document.createElement('div');
  row.className = 'map-chatter-row';
  const glyph = document.createElement('span');
  glyph.className = 'chatter-glyph';
  renderPortraitInto(glyph, speaker.id, speaker.avatarGlyph);
  glyph.style.setProperty('--char-accent', speaker.accent);

  const textWrap = document.createElement('div');
  textWrap.className = 'chatter-text';
  const nameEl = document.createElement('span');
  nameEl.className = 'chatter-name';
  nameEl.style.color = speaker.accent;
  nameEl.textContent = `${speaker.pilotName}:`;
  textWrap.appendChild(nameEl);
  textWrap.appendChild(document.createTextNode(`"${chatter.text}"`));

  row.appendChild(glyph);
  row.appendChild(textWrap);
  container.appendChild(row);
}

function renderChronicleStatus(container, run) {
  const profile = evaluateChronicleProfile(run);
  const mutation = resolveBossMutation(run, run.sector);
  container.innerHTML = '';

  const head = document.createElement('div');
  head.className = 'chronicle-head';
  const routeEl = document.createElement('strong');
  routeEl.className = `route-tone-${profile.route.tone}`;
  routeEl.textContent = `이야기 항로: ${profile.route.title}`;
  const tierEl = document.createElement('span');
  tierEl.className = 'chronicle-tier';
  tierEl.textContent = `연쇄 사건 ${profile.completedChains.length}/10`;
  head.appendChild(routeEl);
  head.appendChild(tierEl);
  container.appendChild(head);

  if (!run.storyMode) {
    const mutEl = document.createElement('div');
    mutEl.className = 'chronicle-tier';
    const flagSuffix = mutation.flagNotes.length > 0 ? ` · 플래그 ${mutation.flagNotes.length}건` : '';
    mutEl.textContent = `보스 변이 예고: [${mutation.badge}] ${mutation.name}${flagSuffix}`;
    container.appendChild(mutEl);
  }

  if (profile.activeChains.length > 0) {
    const strip = document.createElement('div');
    strip.className = 'badge-strip';
    for (const c of profile.activeChains) {
      addChip(
        strip,
        `진행 중 이야기: ${c.name}`,
        c.branch === 'success' ? 'is-relic' : 'is-curse'
      );
    }
    container.appendChild(strip);
  }
}

export function renderMapScreen(els, run, onSelectNode) {
  const theme = getSectorTheme(run.sector);
  const pilot = getPilotCharacter(run.pilot.chassisId);
  els.screen.hidden = false;

  const modeTag = run.storyMode ? '스토리 · ' : run.ascension > 0 ? `A${run.ascension} · ` : '';
  const sectorLabel = run.endless
    ? `${modeTag}무한 심연 D${run.endlessDepth} · ${run.floor}/${MAP_ROWS}층`
    : `${modeTag}제${run.sector}막 · ${run.floor}/${MAP_ROWS}층`;
  els.sectorPill.textContent = sectorLabel;
  els.seedLabel.textContent = run.storyMode ? pilot.pilotName : `SEED ${run.seed}`;

  renderStoryCard(els.storyCard, run);
  els.sectorTheme.textContent = `${theme.name} // 전장 지형: ${theme.hazardName}`;
  els.sectorTheme.style.setProperty('--sector-accent', theme.accent);

  els.hp.textContent = `${run.pilot.hp}/${run.pilot.maxHp}`;
  els.credits.textContent = `${run.economy.credits} CR`;
  els.luck.textContent = run.pilot.luck >= 0 ? `+${run.pilot.luck}` : String(run.pilot.luck);
  els.deckCount.textContent = `${run.deck.length}장`;

  els.pilotLine.textContent = `${pilot.avatarGlyph} ${pilot.callsign} · 기본 돌진 ${run.pilot.baseDashDamage} · 유물 ${run.relics.length}종`;

  els.badges.innerHTML = '';
  for (const rId of run.relics) {
    const r = getRelicById(rId);
    addChip(els.badges, `유물:${r ? r.name : rId}`, 'is-relic', r ? r.summary : '');
  }
  for (const cId of run.curses) {
    const c = getCurseById(cId);
    addChip(els.badges, `저주:${c ? c.name : cId}`, 'is-curse', c ? c.summary : '');
  }
  if (!run.storyMode) {
    for (const qId of run.pilot.quirks) {
      const q = getQuirkById(qId);
      if (q) addChip(els.badges, q.name, '', q.summary);
    }
    if (run.pilot.flaw) {
      const f = getFlawById(run.pilot.flaw);
      if (f) addChip(els.badges, `약점:${f.name}`, 'is-curse', f.summary);
    }
  }

  els.alignOrder.textContent = `질서 ${run.alignment.order}`;
  els.alignChaos.textContent = `혼돈 ${run.alignment.chaos}`;
  els.alignRift.textContent = `심연 ${run.alignment.rift}`;
  renderChronicleStatus(els.chronicleStatus, run);

  const map = run.map;
  const selectableSet = new Set(getSelectableNodeIds(map));
  const visitedSet = new Set(map.visitedIds || []);

  els.edgesSvg.innerHTML = '';
  els.edgesSvg.setAttribute('viewBox', '0 0 100 100');
  els.edgesSvg.setAttribute('preserveAspectRatio', 'none');

  for (const node of map.nodes) {
    const p1 = getNodePosPct(node);
    for (const nextId of node.nextIds) {
      const target = getMapNodeById(map, nextId);
      if (!target) continue;
      const p2 = getNodePosPct(target);
      const line = document.createElementNS(SVG_NS, 'line');
      line.setAttribute('x1', String(p1.x));
      line.setAttribute('y1', String(p1.y));
      line.setAttribute('x2', String(p2.x));
      line.setAttribute('y2', String(p2.y));

      let edgeClass = 'map-edge';
      if (visitedSet.has(node.id) && visitedSet.has(target.id)) {
        edgeClass += ' is-visited';
      } else if (map.currentNodeId === node.id && selectableSet.has(target.id)) {
        edgeClass += ' is-selectable';
      }
      line.setAttribute('class', edgeClass);
      els.edgesSvg.appendChild(line);
    }
  }

  els.nodesLayer.innerHTML = '';
  for (const node of map.nodes) {
    const pos = getNodePosPct(node);
    const meta = NODE_META[node.type] || NODE_META.battle;
    const isCurrent = map.currentNodeId === node.id;
    const isVisited = visitedSet.has(node.id);
    const isSelectable = selectableSet.has(node.id);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = [
      'map-node',
      `type-${node.type}`,
      isCurrent ? 'is-current' : '',
      isVisited && !isCurrent ? 'is-visited' : '',
      isSelectable ? 'is-selectable' : '',
    ]
      .filter(Boolean)
      .join(' ');
    btn.style.left = `${pos.x}%`;
    btn.style.top = `${pos.y}%`;
    btn.disabled = !isSelectable;
    btn.setAttribute('aria-label', `${node.row + 1}층 ${meta.label}`);

    const icon = document.createElement('span');
    icon.className = 'map-node-icon';
    icon.textContent = meta.icon;
    const label = document.createElement('span');
    label.className = 'map-node-label';
    label.textContent = meta.short;
    btn.appendChild(icon);
    btn.appendChild(label);

    if (isSelectable) btn.addEventListener('click', () => onSelectNode(node.id));
    els.nodesLayer.appendChild(btn);
  }

  els.chronicle.innerHTML = '';
  const recent = run.chronicle.slice(-4).reverse();
  for (const item of recent) {
    const li = document.createElement('li');
    li.textContent = `[${item.tag}] ${item.text}`;
    els.chronicle.appendChild(li);
  }
}
