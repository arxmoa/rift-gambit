import { DEFEAT_ENDING, getEndingById } from '../data/endings.js';
import { STORY_CHAINS, getFlagLabel } from '../data/story-chains.js';
import { createRng } from './rng.js';
import { addChronicleEntry } from './run-state.js';

const MAX_CONCURRENT_CHAINS = 3;

export const CHRONICLE_ROUTES = Object.freeze({
  order: Object.freeze({
    axis: 'order',
    title: '질서 항로 · 연방 프로토콜',
    endingTitle: '질서의 수호자 · 연방 재건',
    tone: 'order',
  }),
  chaos: Object.freeze({
    axis: 'chaos',
    title: '혼돈 항로 · 무법 용병선',
    endingTitle: '혼돈의 패왕 · 자유 항로',
    tone: 'chaos',
  }),
  rift: Object.freeze({
    axis: 'rift',
    title: '심연 항로 · 균열 공명선',
    endingTitle: '심연의 화신 · 차원 동화',
    tone: 'rift',
  }),
  balanced: Object.freeze({
    axis: 'balanced',
    title: '균형 항로 · 미결정 궤적',
    endingTitle: '경계선의 방랑자 · 미지의 귀환',
    tone: 'balanced',
  }),
});

export function hasStoryFlag(run, flagId) {
  return Boolean(run && Array.isArray(run.storyFlags) && run.storyFlags.includes(flagId));
}

export function addStoryFlags(run, flags = [], now = new Date().toISOString()) {
  const list = Array.isArray(flags) ? flags.filter(Boolean) : [];
  if (list.length === 0) return { run, added: [] };

  const current = new Set(run.storyFlags || []);
  const added = [];
  for (const flag of list) {
    if (!current.has(flag)) {
      current.add(flag);
      added.push(flag);
    }
  }
  if (added.length === 0) return { run, added: [] };

  let next = { ...run, storyFlags: [...current], updatedAt: now };
  const visible = added.filter((f) => !f.startsWith('chain_done:'));
  if (visible.length > 0) {
    next = addChronicleEntry(
      next,
      `스토리 분기 기록: ${visible.map((f) => getFlagLabel(f)).join(', ')}`,
      'STORY',
      now
    );
  }
  return { run: next, added };
}

export function getChainState(run, chain) {
  if (hasStoryFlag(run, `chain_done:${chain.id}`)) {
    return { status: 'completed', branch: null, sequel: null };
  }
  if (hasStoryFlag(run, chain.successFlag)) {
    return { status: 'pending_sequel', branch: 'success', sequel: chain.sequelSuccess };
  }
  if (hasStoryFlag(run, chain.failFlag)) {
    return { status: 'pending_sequel', branch: 'fail', sequel: chain.sequelFail };
  }
  return { status: 'unseen', branch: null, sequel: null };
}

export function getPendingStorySequels(run) {
  const out = [];
  for (const chain of STORY_CHAINS) {
    const st = getChainState(run, chain);
    if (st.status === 'pending_sequel' && st.sequel) {
      out.push({ chain, branch: st.branch, event: st.sequel });
    }
  }
  return out;
}

export function getUnseenStoryPreludes(run) {
  const seen = new Set(run.seenEventIds || []);
  const out = [];
  for (const chain of STORY_CHAINS) {
    const st = getChainState(run, chain);
    if (st.status === 'unseen' && !seen.has(chain.prelude.id)) {
      out.push({ chain, event: chain.prelude });
    }
  }
  return out;
}

export function pickStoryChainEvent(run) {
  const rng = createRng(run.seed, `story-pick:s${run.sector}:f${run.floor}`);
  const pending = getPendingStorySequels(run);

  if (pending.length > 0) {
    const sequelChance = run.sector >= 2 || run.floor >= 4 ? 0.9 : 0.75;
    if (rng.chance(sequelChance)) {
      return rng.pick(pending).event;
    }
  }

  const unseen = getUnseenStoryPreludes(run);
  if (unseen.length > 0 && pending.length < MAX_CONCURRENT_CHAINS) {
    const preludeChance = pending.length === 0 ? 0.65 : 0.45;
    if (rng.chance(preludeChance)) {
      return rng.pick(unseen).event;
    }
  }

  return null;
}

export function evaluateChronicleProfile(run) {
  const a = run.alignment || { order: 0, chaos: 0, rift: 0 };
  const entries = [
    { axis: 'order', value: a.order || 0 },
    { axis: 'chaos', value: a.chaos || 0 },
    { axis: 'rift', value: a.rift || 0 },
  ].sort((x, y) => y.value - x.value);

  const top = entries[0];
  const second = entries[1];
  const hasClearLead = top.value >= 2 && top.value > second.value;
  const route = hasClearLead ? CHRONICLE_ROUTES[top.axis] : CHRONICLE_ROUTES.balanced;
  const tier = top.value >= 6 && hasClearLead ? 2 : top.value >= 3 && hasClearLead ? 1 : 0;

  const activeChains = [];
  const completedChains = [];
  for (const chain of STORY_CHAINS) {
    const st = getChainState(run, chain);
    if (st.status === 'pending_sequel') {
      activeChains.push({
        id: chain.id,
        name: chain.name,
        branch: st.branch,
        branchLabel: st.branch === 'success' ? '성공 분기 추적' : '불행 분기 추적',
      });
    } else if (st.status === 'completed') {
      completedChains.push({ id: chain.id, name: chain.name });
    }
  }

  const storyArcFlags = (run.storyFlags || []).filter((f) => f.startsWith('arc_'));

  return {
    dominantAxis: route.axis,
    route,
    tier,
    tierLabel: tier === 2 ? '운명 고착' : tier === 1 ? '성향 형성' : '항로 탐색',
    activeChains,
    completedChains,
    storyArcFlags,
  };
}

export function resolveRunEnding(run) {
  if (!run || run.phase === 'DEFEAT') {
    return DEFEAT_ENDING;
  }

  const profile = evaluateChronicleProfile(run);
  const a = run.alignment || { order: 0, chaos: 0, rift: 0 };
  const allThreeBalanced = (a.order || 0) >= 2 && (a.chaos || 0) >= 2 && (a.rift || 0) >= 2;

  if (allThreeBalanced && profile.storyArcFlags.length >= 2) {
    return getEndingById('ending-chronicle-sovereign');
  }
  if (profile.dominantAxis === 'order' && (a.order || 0) >= 3) {
    return getEndingById('ending-order-bastion');
  }
  if (profile.dominantAxis === 'chaos' && (a.chaos || 0) >= 3) {
    return getEndingById('ending-chaos-freebooter');
  }
  if (profile.dominantAxis === 'rift' && (a.rift || 0) >= 3) {
    return getEndingById('ending-rift-ascendant');
  }
  return getEndingById('ending-drifter-horizon');
}
