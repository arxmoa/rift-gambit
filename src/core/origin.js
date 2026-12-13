import { getChassisById } from '../data/chassis.js';
import { pickRandomCurse } from '../data/curses.js';
import { FLAW_POOL, NEOW_PACT_POOL, QUIRK_POOL, getPactById } from '../data/origin-pool.js';
import { getAscensionProfile } from './endgame.js';
import { generateSectorMap } from './map-gen.js';
import { createRng } from './rng.js';
import { PHASES, addChronicleEntry, adjustAlignment, transitionPhase } from './run-state.js';

const BASE_CREDITS = 80;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function computeGambitChance(baseChance, luck = 0) {
  return clamp(Number(baseChance) + Number(luck || 0) * 0.01, 0.15, 0.95);
}

function addStatMods(target, mods = {}) {
  for (const [key, val] of Object.entries(mods)) {
    if (key in target && Number.isFinite(val)) {
      target[key] += val;
    }
  }
}

function clampPilotStats(stats) {
  return {
    maxHp: Math.max(30, stats.maxHp),
    energyMax: Math.max(2, stats.energyMax),
    baseDashDamage: Math.max(6, stats.baseDashDamage),
    maxBounces: Math.max(1, stats.maxBounces),
    luck: clamp(stats.luck, -15, 30),
    perfectWindowMs: clamp(stats.perfectWindowMs, 90, 320),
    credits: Math.max(0, stats.credits),
  };
}

function computeOriginGrade(varianceDelta, quirks) {
  let score = 0;
  score += varianceDelta.maxHp * 0.6;
  score += varianceDelta.baseDashDamage * 2.2;
  score += varianceDelta.luck * 0.7;
  score += varianceDelta.perfectWindowMs * 0.12;
  for (const q of quirks) {
    if (q.tier === 'rare') score += 3.5;
  }
  if (score >= 7) return 'S';
  if (score >= 2.5) return 'A';
  return 'B';
}

function pickDistinctWeighted(rng, pool, count) {
  const remaining = [...pool];
  const picked = [];
  for (let i = 0; i < count && remaining.length > 0; i += 1) {
    const choice = rng.weightedPick(remaining);
    picked.push(choice);
    const idx = remaining.indexOf(choice);
    if (idx >= 0) remaining.splice(idx, 1);
  }
  return picked;
}

export function rollOriginProfile(seed, chassisId, rerollIndex = 0, ascensionLevel = 0) {
  const chassis = getChassisById(chassisId);
  if (!chassis) {
    throw new Error(`Unknown chassisId: ${chassisId}`);
  }
  const asc = getAscensionProfile(ascensionLevel);
  const rng = createRng(seed, `origin:${chassisId}:r${rerollIndex}`);
  const v = chassis.variance;
  const varianceDelta = {
    maxHp: rng.int(v.maxHp[0], v.maxHp[1]),
    baseDashDamage: rng.int(v.baseDashDamage[0], v.baseDashDamage[1]),
    luck: rng.int(v.luck[0], v.luck[1]),
    perfectWindowMs: rng.int(v.perfectWindowMs[0], v.perfectWindowMs[1]),
  };

  const quirks = pickDistinctWeighted(rng.fork('quirks'), QUIRK_POOL, 2);
  const flaw = rng.fork('flaw').weightedPick(FLAW_POOL);

  const rawStats = {
    ...chassis.baseStats,
    maxHp: chassis.baseStats.maxHp - asc.startMaxHpPenalty,
    credits: BASE_CREDITS - asc.startCreditsPenalty,
  };
  addStatMods(rawStats, varianceDelta);
  for (const q of quirks) addStatMods(rawStats, q.statMods);
  addStatMods(rawStats, flaw.statMods);

  const finalStats = clampPilotStats(rawStats);
  const alignmentPreview = { order: 0, chaos: 0, rift: 0 };
  for (const src of [...quirks, flaw]) {
    if (!src.alignmentMods) continue;
    alignmentPreview.order += src.alignmentMods.order || 0;
    alignmentPreview.chaos += src.alignmentMods.chaos || 0;
    alignmentPreview.rift += src.alignmentMods.rift || 0;
  }

  const pactRng = rng.fork('pacts');
  const safePool = NEOW_PACT_POOL.filter((p) => p.kind === 'safe');
  const tradePool = NEOW_PACT_POOL.filter((p) => p.kind === 'tradeoff');
  const gambitPool = NEOW_PACT_POOL.filter((p) => p.kind === 'gambit');

  const pacts = [
    pactRng.pick(safePool),
    pactRng.pick(tradePool),
    pactRng.pick(gambitPool),
  ].map((p) => ({
    ...p,
    effectiveChance:
      p.kind === 'gambit'
        ? computeGambitChance(p.baseChance - asc.gambitPenalty, finalStats.luck)
        : 1,
  }));

  return {
    seed: rng.seed,
    chassisId: chassis.id,
    rerollIndex,
    ascension: asc.level,
    grade: computeOriginGrade(varianceDelta, quirks),
    varianceDelta,
    quirks: quirks.map((q) => q.id),
    flawId: flaw.id,
    stats: finalStats,
    alignmentPreview,
    pacts,
  };
}

function applySimpleEffect(stats, extras, effect) {
  if (!effect) return;
  if (effect.maxHp) stats.maxHp = Math.max(20, stats.maxHp + effect.maxHp);
  if (effect.hp) stats.hp = clamp(stats.hp + effect.hp, 1, stats.maxHp);
  if (effect.energyMax) stats.energyMax = Math.max(2, stats.energyMax + effect.energyMax);
  if (effect.baseDashDamage) stats.baseDashDamage = Math.max(6, stats.baseDashDamage + effect.baseDashDamage);
  if (effect.luck) stats.luck = clamp(stats.luck + effect.luck, -15, 30);
  if (effect.perfectWindowMs) {
    stats.perfectWindowMs = clamp(stats.perfectWindowMs + effect.perfectWindowMs, 90, 320);
  }
  if (effect.credits) stats.credits = Math.max(0, stats.credits + effect.credits);
  if (effect.relic && !extras.relics.includes(effect.relic)) extras.relics.push(effect.relic);
  if (effect.curse && !extras.curses.includes(effect.curse)) extras.curses.push(effect.curse);
  if (effect.alignment) {
    extras.alignment.order += effect.alignment.order || 0;
    extras.alignment.chaos += effect.alignment.chaos || 0;
    extras.alignment.rift += effect.alignment.rift || 0;
  }
}

export function applyOriginSelection(run, draft, pactId, now = new Date().toISOString()) {
  if (run.phase !== PHASES.ORIGIN_ROLL) {
    throw new Error(`Cannot apply origin outside ORIGIN_ROLL (current: ${run.phase})`);
  }
  const chassis = getChassisById(draft.chassisId);
  const pact = draft.pacts.find((p) => p.id === pactId) || getPactById(pactId);
  if (!chassis || !pact) {
    throw new Error('Invalid chassis or pact selection');
  }

  const asc = getAscensionProfile(run.ascension || 0);
  const flawObj = FLAW_POOL.find((f) => f.id === draft.flawId) || null;
  const quirkObjs = draft.quirks
    .map((id) => QUIRK_POOL.find((q) => q.id === id))
    .filter(Boolean);

  const stats = { ...draft.stats, hp: draft.stats.maxHp };
  const extras = {
    relics: [...run.relics],
    curses: [...run.curses],
    alignment: { ...draft.alignmentPreview },
    flawId: flawObj ? flawObj.id : null,
  };

  if (flawObj && flawObj.grantCurse && !extras.curses.includes(flawObj.grantCurse)) {
    extras.curses.push(flawObj.grantCurse);
  }
  if (asc.startRandomCurse) {
    const curseRng = createRng(run.seed, `origin:asc-curse:${draft.chassisId}:r${draft.rerollIndex}`);
    const ascCurse = pickRandomCurse(curseRng, extras.curses);
    if (ascCurse && !extras.curses.includes(ascCurse.id)) {
      extras.curses.push(ascCurse.id);
    }
  }

  let pactOutcome = { pactId: pact.id, kind: pact.kind, success: true, chance: 1, summary: pact.desc };
  let gambitsWon = run.stats.gambitsWon;
  let gambitsLost = run.stats.gambitsLost;

  if (pact.kind === 'gambit') {
    const chance = computeGambitChance(pact.baseChance - asc.gambitPenalty, stats.luck);
    const rollRng = createRng(run.seed, `origin:pact:${draft.chassisId}:r${draft.rerollIndex}:${pact.id}`);
    const success = rollRng.chance(chance);
    applySimpleEffect(stats, extras, success ? pact.onSuccess : pact.onFail);
    if (success) gambitsWon += 1;
    else gambitsLost += 1;
    pactOutcome = {
      pactId: pact.id,
      kind: 'gambit',
      success,
      chance,
      summary: success
        ? `[성공 ${Math.round(chance * 100)}%] ${pact.name} 대박!`
        : `[불행 ${Math.round(chance * 100)}%] ${pact.name} 부작용 발생!`,
    };
  } else {
    if (pact.effect && pact.effect.purgeFlaw && flawObj) {
      for (const [k, v] of Object.entries(flawObj.statMods || {})) {
        if (k in stats) stats[k] -= v;
      }
      if (flawObj.grantCurse) {
        extras.curses = extras.curses.filter((c) => c !== flawObj.grantCurse);
      }
      extras.flawId = null;
      stats.maxHp = Math.max(30, stats.maxHp);
      stats.hp = stats.maxHp;
    }
    applySimpleEffect(stats, extras, pact.effect);
  }

  stats.hp = clamp(stats.hp, 1, stats.maxHp);

  let next = {
    ...run,
    map: generateSectorMap(run.seed, run.sector),
    pilot: {
      ...run.pilot,
      chassisId: chassis.id,
      hp: stats.hp,
      maxHp: stats.maxHp,
      energyMax: stats.energyMax,
      baseDashDamage: stats.baseDashDamage,
      maxBounces: stats.maxBounces,
      perfectWindowMs: stats.perfectWindowMs,
      luck: stats.luck,
      quirks: quirkObjs.map((q) => q.id),
      flaw: extras.flawId,
      originGrade: draft.grade,
      originPactId: pact.id,
    },
    economy: {
      ...run.economy,
      credits: stats.credits,
      rerolls: Math.max(0, run.economy.rerolls - draft.rerollIndex),
    },
    deck: [...chassis.starterDeck],
    relics: extras.relics,
    curses: extras.curses,
    stats: { ...run.stats, gambitsWon, gambitsLost },
    updatedAt: now,
  };

  next = adjustAlignment(next, extras.alignment, '', now);
  next = addChronicleEntry(
    next,
    `기체 [${chassis.name}/${draft.grade}급] 편성 · 특성 ${quirkObjs.map((q) => q.name).join(', ')}`,
    'ORIGIN',
    now
  );
  next = addChronicleEntry(next, `시작 거래 [${pact.name}]: ${pactOutcome.summary}`, 'PACT', now);
  next = transitionPhase(next, PHASES.MAP, '출격 준비 완료. 섹터 1 분기 맵으로 진입합니다.', now);

  return { run: next, pactOutcome };
}
