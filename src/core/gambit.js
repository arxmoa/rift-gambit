import { getCardById, getRewardCardPool } from '../data/cards.js';
import { getCurseById, pickRandomCurse } from '../data/curses.js';
import { EVENT_POOL } from '../data/events.js';
import { getRelicById, pickRandomRelic } from '../data/relics.js';
import { getFlagLabel } from '../data/story-chains.js';
import { getAscensionProfile } from './endgame.js';
import { collectRunHookSources } from './hook-sources.js';
import { HOOK_EVENTS, runHook } from './hooks.js';
import { computeGambitChance } from './origin.js';
import { createRng } from './rng.js';
import { PHASES, addChronicleEntry, adjustAlignment, transitionPhase } from './run-state.js';
import { addStoryFlags, pickStoryChainEvent } from './story.js';

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function computeEventOdds(run, choice) {
  if (!choice || choice.kind !== 'gambit') {
    return { successChance: 1, critChance: 0, failChance: 0, hookLogs: [] };
  }
  const asc = getAscensionProfile(run.ascension || 0);
  const baseSuccess = computeGambitChance((choice.baseChance ?? 0.6) - asc.gambitPenalty, run.pilot.luck);
  const baseCrit = clamp((choice.baseCrit ?? 0.16) + (run.pilot.luck || 0) * 0.004, 0.04, 0.45);
  const hooked = runHook(
    HOOK_EVENTS.ON_GAMBIT_ROLL,
    { successChance: baseSuccess, critChance: baseCrit },
    collectRunHookSources(run)
  );
  const successChance = clamp(hooked.payload.successChance, 0.1, 0.95);
  const critChance = clamp(hooked.payload.critChance, 0.02, successChance * 0.65);
  const hookLogs = hooked.triggered.map((t) => t.log);
  if (asc.gambitPenalty > 0) hookLogs.unshift(`승천 ${asc.code} (-${Math.round(asc.gambitPenalty * 100)}%)`);
  return {
    successChance,
    critChance,
    failChance: Math.max(0, 1 - successChance),
    hookLogs,
  };
}

export function pickEventForNode(run) {
  const chainEvent = pickStoryChainEvent(run);
  if (chainEvent) return chainEvent;

  const seen = new Set(run.seenEventIds || []);
  const unseen = EVENT_POOL.filter((e) => !seen.has(e.id));
  const pool = unseen.length > 0 ? unseen : EVENT_POOL;
  const rng = createRng(run.seed, `event-pick:s${run.sector}:f${run.floor}`);
  return rng.pick(pool);
}

export function canSelectEventChoice(run, choice) {
  if (!choice) return { ok: false, reason: '선택 불가' };
  if (choice.costCredits && run.economy.credits < choice.costCredits) {
    return { ok: false, reason: `크레딧 부족 (${choice.costCredits} CR 필요)` };
  }
  if (choice.costHp && run.pilot.hp <= choice.costHp) {
    return { ok: false, reason: `체력 부족 (${choice.costHp + 1} HP 이상 필요)` };
  }
  if (choice.requireCurse && (!run.curses || run.curses.length === 0)) {
    return { ok: false, reason: '보유 중인 저주가 없습니다' };
  }
  return { ok: true, reason: '' };
}

function applyEventEffect(run, effect, rng, now) {
  const notes = [];
  let next = {
    ...run,
    pilot: { ...run.pilot },
    economy: { ...run.economy },
    deck: [...run.deck],
    relics: [...run.relics],
    curses: [...run.curses],
  };

  if (effect.credits) {
    next.economy.credits = Math.max(0, next.economy.credits + effect.credits);
    notes.push(`크레딧 ${effect.credits > 0 ? '+' : ''}${effect.credits} CR`);
  }
  if (effect.maxHp) {
    next.pilot.maxHp = Math.max(20, next.pilot.maxHp + effect.maxHp);
    notes.push(`최대 HP +${effect.maxHp}`);
  }
  if (effect.hp) {
    const targetHp = clamp(next.pilot.hp + effect.hp, 1, next.pilot.maxHp);
    const actual = targetHp - next.pilot.hp;
    next.pilot.hp = targetHp;
    if (actual !== 0) notes.push(`HP ${actual > 0 ? '+' : ''}${actual}`);
  }
  if (effect.baseDashDamage) {
    next.pilot.baseDashDamage = Math.max(6, (next.pilot.baseDashDamage || 10) + effect.baseDashDamage);
    notes.push(`돌진 피해 +${effect.baseDashDamage}`);
  }
  if (effect.maxBounces) {
    next.pilot.maxBounces = Math.max(1, (next.pilot.maxBounces || 1) + effect.maxBounces);
    notes.push(`최대 도탄 +${effect.maxBounces}회`);
  }
  if (effect.energyMax) {
    next.pilot.energyMax = Math.max(2, next.pilot.energyMax + effect.energyMax);
    notes.push(`최대 에너지 +${effect.energyMax} AP`);
  }
  if (effect.luck) {
    next.pilot.luck = clamp(next.pilot.luck + effect.luck, -15, 30);
    notes.push(`Luck ${effect.luck > 0 ? '+' : ''}${effect.luck}`);
  }
  if (effect.perfectWindowMs) {
    next.pilot.perfectWindowMs = clamp((next.pilot.perfectWindowMs || 180) + effect.perfectWindowMs, 90, 320);
    notes.push(`타이밍 창 +${effect.perfectWindowMs}ms`);
  }

  if (effect.addRelic) {
    const relic =
      effect.addRelic === 'random'
        ? pickRandomRelic(rng, next.relics, null, { storyMode: Boolean(next.storyMode) })
        : getRelicById(effect.addRelic);
    if (relic && !next.relics.includes(relic.id)) {
      next.relics.push(relic.id);
      notes.push(`유물 [${relic.name}] 획득`);
    } else {
      next.economy.credits += 45;
      notes.push('유물 대체 +45 CR');
    }
  }

  if (effect.addCurse) {
    const curse =
      effect.addCurse === 'random'
        ? pickRandomCurse(rng, next.curses)
        : getCurseById(effect.addCurse);
    if (curse && !next.curses.includes(curse.id)) {
      next.curses.push(curse.id);
      notes.push(`저주 [${curse.name}] 획득`);
    }
  }

  if (effect.purgeCurse && next.curses.length > 0) {
    const removedId = next.curses.shift();
    const removed = getCurseById(removedId);
    notes.push(`저주 [${removed ? removed.name : removedId}] 정화`);
  }

  if (effect.addCard) {
    const pool = getRewardCardPool(next.pilot.chassisId, {
      storyMode: Boolean(next.storyMode),
    });
    const filtered = effect.addCard === 'rare' ? pool.filter((c) => c.rarity === 'rare') : pool;
    const chosen = filtered.length > 0 ? rng.pick(filtered) : pool[0];
    if (chosen) {
      next.deck.push(chosen.id);
      const card = getCardById(chosen.id);
      notes.push(`카드 [${card ? card.name : chosen.id}] 획득`);
    }
  }

  if (effect.alignment) {
    next = adjustAlignment(next, effect.alignment, '', now);
  }

  const rawFlags = [];
  if (effect.addFlag) rawFlags.push(effect.addFlag);
  if (Array.isArray(effect.addFlags)) rawFlags.push(...effect.addFlags);
  const flagRes = addStoryFlags(next, rawFlags, now);
  next = flagRes.run;

  return { run: next, notes, addedFlags: flagRes.added };
}

export function resolveEventChoice(run, event, choiceId, now = new Date().toISOString()) {
  if (run.phase !== PHASES.EVENT) {
    throw new Error(`Cannot resolve event outside EVENT phase (current: ${run.phase})`);
  }
  const choice = event.choices.find((c) => c.id === choiceId);
  const check = canSelectEventChoice(run, choice);
  if (!check.ok) {
    throw new Error(check.reason || 'Choice unavailable');
  }

  const rng = createRng(run.seed, `event-roll:s${run.sector}:f${run.floor}:${event.id}:${choice.id}`);
  let working = {
    ...run,
    seenEventIds: [...new Set([...(run.seenEventIds || []), event.id])],
  };

  let tier = 'safe';
  let chosenEffect = choice.effect;
  let odds = null;
  let gambitsWon = working.stats.gambitsWon;
  let gambitsLost = working.stats.gambitsLost;

  if (choice.kind === 'gambit') {
    if (choice.costCredits) {
      working = {
        ...working,
        economy: { ...working.economy, credits: Math.max(0, working.economy.credits - choice.costCredits) },
      };
    }
    odds = computeEventOdds(working, choice);
    const roll = rng.next();
    if (roll < odds.critChance) {
      tier = 'crit';
      chosenEffect = choice.onCrit || choice.onSuccess;
      gambitsWon += 1;
    } else if (roll < odds.successChance) {
      tier = 'success';
      chosenEffect = choice.onSuccess;
      gambitsWon += 1;
    } else {
      tier = 'fail';
      chosenEffect = choice.onFail;
      gambitsLost += 1;
    }
  } else if (choice.kind === 'tradeoff') {
    tier = 'tradeoff';
  }

  const applied = applyEventEffect(working, chosenEffect || {}, rng.fork('effect'), now);
  let next = {
    ...applied.run,
    stats: { ...applied.run.stats, gambitsWon, gambitsLost },
    updatedAt: now,
  };

  if (event.chainId && event.stage === 2) {
    next = addStoryFlags(next, [`chain_done:${event.chainId}`], now).run;
  }

  const visibleFlags = applied.addedFlags.filter((f) => !f.startsWith('chain_done:'));
  const storyOpened = Boolean(
    event.chainId && event.stage === 1 && !applied.addedFlags.includes(`chain_done:${event.chainId}`)
  );

  const tierTitle =
    tier === 'crit'
      ? '대성공!'
      : tier === 'success'
        ? '판정 성공'
        : tier === 'fail'
          ? '불행 발생!'
          : '선택 완료';
  const summary = applied.notes.length > 0 ? applied.notes.join(' · ') : '변동 없음';
  const text = (chosenEffect && chosenEffect.text) || summary;
  const triggerBattle = (chosenEffect && chosenEffect.triggerBattle) || null;

  next = addChronicleEntry(next, `[${event.title}] ${choice.label} → ${tierTitle} (${summary})`, 'EVENT', now);

  if (triggerBattle) {
    next = { ...next, activeNodeType: triggerBattle };
    next = transitionPhase(next, PHASES.BATTLE, '사건 여파로 강제 교전에 돌입합니다!', now);
  } else {
    next = { ...next, activeNodeType: null };
    next = transitionPhase(next, PHASES.MAP, '사건 정산을 마치고 분기 맵으로 복귀했습니다.', now);
  }

  return {
    run: next,
    outcome: {
      eventTitle: event.title,
      choiceLabel: choice.label,
      tier,
      tierTitle,
      text,
      summary,
      odds,
      triggerBattle,
      chainId: event.chainId || null,
      stage: event.stage || null,
      storyOpened,
      flagLabels: visibleFlags.map((f) => getFlagLabel(f)),
    },
  };
}
