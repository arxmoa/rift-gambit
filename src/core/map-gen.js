import { collectRunHookSources } from './hook-sources.js';
import { HOOK_EVENTS, runHook } from './hooks.js';
import { createRng } from './rng.js';
import { PHASES, addChronicleEntry, transitionPhase } from './run-state.js';

export const MAP_ROWS = 7;
export const MAP_COLS = 3;

export const NODE_TYPES = Object.freeze({
  BATTLE: 'battle',
  ELITE: 'elite',
  EVENT: 'event',
  SHOP: 'shop',
  REST: 'rest',
  BOSS: 'boss',
});

export const NODE_META = Object.freeze({
  battle: Object.freeze({ label: '교전', short: '전투', icon: '⚔', phase: PHASES.BATTLE }),
  elite: Object.freeze({ label: '정예 교전', short: '엘리트', icon: '★', phase: PHASES.BATTLE }),
  event: Object.freeze({ label: '미지 신호', short: '사건 ?', icon: '?', phase: PHASES.EVENT }),
  shop: Object.freeze({ label: '암시장 상점', short: '상점', icon: '$', phase: PHASES.SHOP }),
  rest: Object.freeze({ label: '정비 거점', short: '휴식', icon: '+', phase: PHASES.REST }),
  boss: Object.freeze({ label: '섹터 보스', short: '보스', icon: '☠', phase: PHASES.BATTLE }),
});

function pickColumnsForRow(rng, row) {
  if (row === 0) return [0, 1, 2];
  if (row === MAP_ROWS - 1) return [1];
  if (row === MAP_ROWS - 2) return rng.chance(0.55) ? [0, 1, 2] : [0, 2];
  return rng.pick([
    [0, 1, 2],
    [0, 1, 2],
    [0, 1],
    [1, 2],
    [0, 2],
  ]);
}

function assignTypesForRow(rng, row, count) {
  if (row === 0) return Array(count).fill(NODE_TYPES.BATTLE);
  if (row === MAP_ROWS - 1) return [NODE_TYPES.BOSS];
  if (row === MAP_ROWS - 2) return Array(count).fill(NODE_TYPES.REST);

  if (row === 1) {
    const types = [NODE_TYPES.BATTLE, NODE_TYPES.EVENT];
    while (types.length < count) {
      types.push(rng.chance(0.55) ? NODE_TYPES.BATTLE : NODE_TYPES.EVENT);
    }
    return rng.shuffle(types).slice(0, count);
  }
  if (row === 2) {
    const types = [NODE_TYPES.EVENT, NODE_TYPES.BATTLE];
    while (types.length < count) {
      types.push(rng.chance(0.45) ? NODE_TYPES.ELITE : NODE_TYPES.EVENT);
    }
    return rng.shuffle(types).slice(0, count);
  }
  if (row === 3) {
    const types = [NODE_TYPES.SHOP, NODE_TYPES.ELITE];
    while (types.length < count) {
      types.push(rng.chance(0.5) ? NODE_TYPES.EVENT : NODE_TYPES.BATTLE);
    }
    return rng.shuffle(types).slice(0, count);
  }

  const pool = [
    { type: NODE_TYPES.BATTLE, weight: 35 },
    { type: NODE_TYPES.EVENT, weight: 35 },
    { type: NODE_TYPES.ELITE, weight: 20 },
    { type: NODE_TYPES.SHOP, weight: 10 },
  ];
  return Array.from({ length: count }, () => rng.weightedPick(pool).type);
}

function connectRows(rng, upperNodes, lowerNodes) {
  const incomingCount = new Map(lowerNodes.map((n) => [n.id, 0]));

  for (const src of upperNodes) {
    const sorted = [...lowerNodes].sort(
      (a, b) => Math.abs(a.col - src.col) - Math.abs(b.col - src.col)
    );
    const near = sorted.filter((n) => Math.abs(n.col - src.col) <= 1);
    const candidates = near.length > 0 ? near : [sorted[0]];

    const primary = candidates[0];
    src.nextIds.push(primary.id);
    incomingCount.set(primary.id, (incomingCount.get(primary.id) || 0) + 1);

    if (candidates.length > 1 && rng.chance(0.6)) {
      const secondary = candidates[1];
      if (!src.nextIds.includes(secondary.id)) {
        src.nextIds.push(secondary.id);
        incomingCount.set(secondary.id, (incomingCount.get(secondary.id) || 0) + 1);
      }
    }
  }

  for (const dst of lowerNodes) {
    if ((incomingCount.get(dst.id) || 0) > 0) continue;
    const closestParent = [...upperNodes].sort(
      (a, b) => Math.abs(a.col - dst.col) - Math.abs(b.col - dst.col)
    )[0];
    if (closestParent && !closestParent.nextIds.includes(dst.id)) {
      closestParent.nextIds.push(dst.id);
    }
  }
}

export function generateSectorMap(seed, sector = 1) {
  const rng = createRng(seed, `map:s${sector}`);
  const rowGroups = [];
  const nodes = [];

  for (let row = 0; row < MAP_ROWS; row += 1) {
    const cols = pickColumnsForRow(rng, row);
    const types = assignTypesForRow(rng, row, cols.length);
    const rowNodes = cols.map((col, idx) => ({
      id: `s${sector}-r${row}-c${col}`,
      row,
      col,
      type: types[idx],
      nextIds: [],
    }));
    rowGroups.push(rowNodes);
    nodes.push(...rowNodes);
  }

  for (let row = 0; row < MAP_ROWS - 1; row += 1) {
    connectRows(rng, rowGroups[row], rowGroups[row + 1]);
  }

  return {
    sector,
    rows: MAP_ROWS,
    cols: MAP_COLS,
    nodes,
    currentNodeId: null,
    visitedIds: [],
  };
}

export function getMapNodeById(map, nodeId) {
  if (!map || !Array.isArray(map.nodes)) return null;
  return map.nodes.find((n) => n.id === nodeId) || null;
}

export function getSelectableNodeIds(map) {
  if (!map || !Array.isArray(map.nodes)) return [];
  if (!map.currentNodeId) {
    return map.nodes.filter((n) => n.row === 0).map((n) => n.id);
  }
  const current = getMapNodeById(map, map.currentNodeId);
  return current ? [...current.nextIds] : [];
}

export function ensureSectorMap(run) {
  if (run.map && run.map.sector === run.sector && Array.isArray(run.map.nodes) && run.map.nodes.length > 0) {
    return run;
  }
  return { ...run, map: generateSectorMap(run.seed, run.sector) };
}

export function selectMapNode(run, nodeId, now = new Date().toISOString()) {
  if (run.phase !== PHASES.MAP) {
    throw new Error(`Cannot select map node in phase ${run.phase}`);
  }
  const withMap = ensureSectorMap(run);
  const allowed = getSelectableNodeIds(withMap.map);
  if (!allowed.includes(nodeId)) {
    throw new Error(`Node ${nodeId} is not selectable from ${withMap.map.currentNodeId || 'START'}`);
  }

  const node = getMapNodeById(withMap.map, nodeId);
  const meta = NODE_META[node.type] || NODE_META.battle;
  const visited = withMap.map.visitedIds.includes(nodeId)
    ? withMap.map.visitedIds
    : [...withMap.map.visitedIds, nodeId];

  const hookRes = runHook(
    HOOK_EVENTS.ON_NODE_ENTER,
    { creditsDelta: 0, nodeType: node.type },
    collectRunHookSources(withMap)
  );
  const nextCredits = Math.max(0, withMap.economy.credits + (hookRes.payload.creditsDelta || 0));

  let updated = {
    ...withMap,
    floor: node.row + 1,
    activeNodeType: node.type,
    economy: { ...withMap.economy, credits: nextCredits },
    map: { ...withMap.map, currentNodeId: nodeId, visitedIds: visited },
    updatedAt: now,
  };

  if (hookRes.triggered.length > 0) {
    updated = addChronicleEntry(
      updated,
      `노드 효과: ${hookRes.triggered.map((t) => t.log).join(', ')}`,
      'HOOK',
      now
    );
  }

  return transitionPhase(
    updated,
    meta.phase,
    `섹터 ${updated.sector}-${updated.floor} [${meta.label}] 노드에 진입했습니다.`,
    now
  );
}
