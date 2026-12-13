import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BATTLE_PHASES,
  createBattleState,
  executeSelectedAimAction,
  resolveEnemyTurn,
  selectHandCard,
  stepBattle,
  triggerTimingTap,
} from '../src/battle/engine.js';
import { PHYSICS } from '../src/battle/physics.js';
import { getAscensionProfile } from '../src/core/endgame.js';
import {
  canSelectEventChoice,
  computeEventOdds,
  pickEventForNode,
  resolveEventChoice,
} from '../src/core/gambit.js';
import {
  ensureSectorMap,
  getMapNodeById,
  getSelectableNodeIds,
  selectMapNode,
} from '../src/core/map-gen.js';
import { getPendingStoryScene, resolveStoryScene } from '../src/core/narrative.js';
import { applyOriginSelection, rollOriginProfile } from '../src/core/origin.js';
import {
  MIN_DECK_SIZE,
  applyRestAction,
  enterBattleReward,
  resolveBattleReward,
} from '../src/core/rewards.js';
import { PHASES, createInitialRun, transitionPhase, validateRunState } from '../src/core/run-state.js';
import { buildShopInventory, purchaseShopItem } from '../src/core/shop.js';
import { getCardById } from '../src/data/cards.js';
import { CHASSIS_LIST } from '../src/data/chassis.js';

const ALIGN_BY_CHASSIS = Object.freeze({
  aegis: 'order',
  volt: 'chaos',
  ronin: 'rift',
});

function pickStoryChoice(scene, chassisId) {
  if (!Array.isArray(scene.choices) || scene.choices.length === 0) return null;
  const preferredAxis = ALIGN_BY_CHASSIS[chassisId] || 'order';
  const match = scene.choices.find((c) => c.effect?.alignment?.[preferredAxis]);
  return (match || scene.choices[0]).id;
}

function chooseNextMapNode(run) {
  const ids = getSelectableNodeIds(run.map);
  const hpRatio = run.pilot.hp / Math.max(1, run.pilot.maxHp);
  const weights =
    hpRatio < 0.55
      ? { rest: 100, shop: 80, event: 60, battle: 45, elite: 10, boss: 5 }
      : run.economy.credits >= 145
        ? { shop: 95, event: 70, elite: 65, battle: 60, rest: 45, boss: 5 }
        : { elite: hpRatio >= 0.72 ? 75 : 20, event: 70, battle: 65, rest: hpRatio < 0.82 ? 55 : 25, shop: 40, boss: 5 };

  let bestId = ids[0];
  let bestScore = -1;
  for (const id of ids) {
    const node = getMapNodeById(run.map, id);
    const score = weights[node?.type] ?? 30;
    if (score > bestScore) {
      bestScore = score;
      bestId = id;
    }
  }
  return bestId;
}

function aimTargetPoint(battle) {
  const living = battle.enemies.filter((e) => e.hp > 0);
  const barrel = battle.hazards.find(
    (h) =>
      h.alive &&
      h.type === 'barrel' &&
      living.some((e) => Math.hypot(e.x - h.x, e.y - h.y) <= h.blastRadius + e.radius)
  );
  if (barrel) return { x: barrel.x, y: barrel.y };

  living.sort((a, b) => a.hp + a.shield - (b.hp + b.shield));
  return living[0] ? { x: living[0].x, y: living[0].y } : { x: 180, y: 120 };
}

function scoreCardInHand(battle, card) {
  const hpRatio = battle.player.hp / Math.max(1, battle.player.maxHp);
  if (card.params?.loseHp && battle.player.hp <= 22) return -100;
  if (hpRatio < 0.62 && card.params?.heal) return 120;
  if (card.exec === 'instant') {
    if (card.params?.shield || card.params?.draw || card.params?.energyGain || card.params?.nextDashBonus) {
      return 86;
    }
    return 76;
  }
  return 60 + card.cost * 12 + (card.rarity === 'rare' ? 14 : 0);
}

function playAutomatedBattle(run, timingSkillRate) {
  const battle = createBattleState(run, {
    timingAssist: !run.storyMode,
    strictDeck: true,
    animateEnemyTurn: false,
    nodeType: run.activeNodeType || 'battle',
  });

  for (let turn = 0; turn < 40 && battle.phase === BATTLE_PHASES.PLAYER_TURN; turn += 1) {
    for (let act = 0; act < 8 && battle.phase === BATTLE_PHASES.PLAYER_TURN; act += 1) {
      const affordable = battle.deck.hand
        .map((inst) => ({ inst, card: getCardById(inst.cardId) }))
        .filter((x) => x.card && battle.player.energy >= x.card.cost)
        .map((x) => ({ ...x, score: scoreCardInHand(battle, x.card) }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score);

      if (affordable.length === 0) break;
      const { inst, card } = affordable[0];

      if (card.exec === 'instant') {
        selectHandCard(battle, inst.uid);
        continue;
      }

      selectHandCard(battle, inst.uid);
      const target = aimTargetPoint(battle);
      executeSelectedAimAction(battle, target.x - battle.player.x, target.y - battle.player.y, 0.92);

      for (let step = 0; step < 240 && battle.phase === BATTLE_PHASES.ANIMATING; step += 1) {
        if (battle.timing && !battle.timing.resolved) {
          const hit = ((step + battle.turn) % 10) / 10 < timingSkillRate;
          if (hit) triggerTimingTap(battle);
          else battle.timing = null;
        }
        battle.fx.hitstop = 0;
        stepBattle(battle, PHYSICS.fixedDt);
      }
    }

    if (battle.phase === BATTLE_PHASES.PLAYER_TURN) {
      resolveEnemyTurn(battle);
      if (battle.phase === BATTLE_PHASES.GUARD_TIMING && battle.timing) {
        const hit = (battle.turn % 10) / 10 < timingSkillRate;
        if (hit) triggerTimingTap(battle);
        else {
          battle.timing.elapsedMs = battle.timing.totalMs + 1;
          stepBattle(battle, 0.01);
        }
      }
    }
  }

  return battle;
}

function simulateFullThreeActRun(seed, chassisId, { storyMode = false, ascension = 0 } = {}) {
  const initial = createInitialRun(seed, { storyMode, ascension });
  const draft = rollOriginProfile(seed, chassisId, 0, ascension);
  const pact =
    draft.pacts.find((p) => p.kind === 'safe') ||
    draft.pacts.find((p) => p.kind === 'tradeoff') ||
    draft.pacts[0];
  let run = applyOriginSelection(initial, draft, pact.id).run;

  const metrics = {
    battlesFought: 0,
    totalBattleTurns: 0,
    grossCreditsEarned: run.economy.credits,
    creditsSpent: 0,
  };
  const timingSkillRate = storyMode ? 0 : ascension >= 3 ? 0.85 : 0.72;

  for (let step = 0; step < 360; step += 1) {
    const storyScene = getPendingStoryScene(run);
    if (storyScene) {
      const crBefore = run.economy.credits;
      run = resolveStoryScene(run, storyScene, pickStoryChoice(storyScene, chassisId)).run;
      if (run.economy.credits > crBefore) metrics.grossCreditsEarned += run.economy.credits - crBefore;
      continue;
    }

    if (run.phase === PHASES.VICTORY || run.phase === PHASES.DEFEAT) break;

    if (run.phase === PHASES.MAP) {
      run = ensureSectorMap(run);
      const nodeId = chooseNextMapNode(run);
      const crBefore = run.economy.credits;
      run = selectMapNode(run, nodeId);
      if (run.economy.credits > crBefore) metrics.grossCreditsEarned += run.economy.credits - crBefore;
    } else if (run.phase === PHASES.BATTLE) {
      const battle = playAutomatedBattle(run, timingSkillRate);
      metrics.battlesFought += 1;
      metrics.totalBattleTurns += battle.turn;
      if (battle.phase === BATTLE_PHASES.VICTORY) {
        metrics.grossCreditsEarned += battle.creditsReward;
      }
      run = enterBattleReward(run, battle);
    } else if (run.phase === PHASES.REWARD && run.pendingReward) {
      const choices = run.pendingReward.cardChoices
        .map((id) => getCardById(id))
        .filter(Boolean)
        .sort((a, b) => {
          const rank = (c) =>
            (c.rarity === 'rare' ? 30 : c.rarity === 'uncommon' ? 15 : 5) +
            (c.owner === chassisId ? 12 : 0) +
            (c.exec !== 'instant' ? 8 : 4);
          return rank(b) - rank(a);
        });
      run = resolveBattleReward(run, choices[0]?.id || null);
    } else if (run.phase === PHASES.REST) {
      if (run.pilot.hp / run.pilot.maxHp < 0.72) {
        run = applyRestAction(run, 'heal');
      } else if (run.deck.length > MIN_DECK_SIZE + 2) {
        const basicIdx = run.deck.findIndex((id) => id === 'dash-strike' || id === 'phase-guard');
        run =
          basicIdx >= 0
            ? applyRestAction(run, 'purge', { deckIndex: basicIdx })
            : applyRestAction(run, 'reinforce');
      } else {
        run = applyRestAction(run, 'reinforce');
      }
    } else if (run.phase === PHASES.SHOP) {
      const inv = buildShopInventory(run);
      const tryBuy = (action) => {
        const crBefore = run.economy.credits;
        const res = purchaseShopItem(run, action);
        if (res.ok) {
          run = res.run;
          metrics.creditsSpent += crBefore - run.economy.credits;
        }
      };
      if (run.pilot.hp / run.pilot.maxHp < 0.68) tryBuy({ kind: 'heal' });
      for (const curseId of [...run.curses]) tryBuy({ kind: 'purge-curse', curseId });
      for (const rItem of inv.relics) tryBuy({ kind: 'relic', ...rItem });
      if (inv.upgrade) tryBuy({ kind: 'upgrade', upgradeId: inv.upgrade.id });
      for (const cItem of inv.cards) {
        if (run.economy.credits >= cItem.price + 45 && run.deck.length < 15) {
          tryBuy({ kind: 'card', ...cItem });
        }
      }
      run = transitionPhase(run, PHASES.MAP, '상점 이탈');
    } else if (run.phase === PHASES.EVENT) {
      const ev = pickEventForNode(run);
      const valid = ev.choices.filter((c) => canSelectEventChoice(run, c).ok);
      const picked =
        valid.find((c) => c.kind === 'gambit' && computeEventOdds(run, c).successChance >= 0.65) ||
        valid.find((c) => c.kind === 'safe') ||
        valid.find((c) => c.kind === 'tradeoff') ||
        valid[0];
      const crBefore = run.economy.credits;
      run = resolveEventChoice(run, ev, picked.id).run;
      if (run.economy.credits > crBefore) metrics.grossCreditsEarned += run.economy.credits - crBefore;
    }
  }

  return { run, metrics };
}

function runCohort(label, { storyMode = false, ascension = 0 } = {}) {
  const seeds = ['RG-SIM-01', 'RG-SIM-02', 'RG-SIM-03', 'RG-SIM-04', 'RG-SIM-05', 'RG-SIM-06'];
  let wins = 0;
  let totalBattles = 0;
  let totalTurns = 0;
  let winCreditsSum = 0;

  for (const seed of seeds) {
    for (const ch of CHASSIS_LIST) {
      const { run, metrics } = simulateFullThreeActRun(`${seed}-${ch.id}`, ch.id, { storyMode, ascension });
      assert.equal(validateRunState(run), true, `${label} produced invalid RunState`);
      assert.ok(
        run.phase === PHASES.VICTORY || run.phase === PHASES.DEFEAT,
        `${label} did not terminate cleanly (phase=${run.phase})`
      );
      totalBattles += metrics.battlesFought;
      totalTurns += metrics.totalBattleTurns;
      if (run.phase === PHASES.VICTORY) {
        wins += 1;
        winCreditsSum += metrics.grossCreditsEarned;
      }
    }
  }

  const totalRuns = seeds.length * CHASSIS_LIST.length;
  return {
    label,
    totalRuns,
    wins,
    winRate: wins / totalRuns,
    avgTurnsPerBattle: totalTurns / Math.max(1, totalBattles),
    avgGrossCreditsOnWin: wins > 0 ? winCreditsSum / wins : 0,
  };
}

test('full 3-Act headless simulation verifies Story Mode vs Tactical Mode (A0~A5) win rates, turn pacing, and credit economy', () => {
  const story = runCohort('Story Mode', { storyMode: true, ascension: 0 });
  const tactical = [0, 1, 2, 3, 4, 5].map((asc) =>
    runCohort(`Tactical A${asc}`, { storyMode: false, ascension: asc })
  );

  // 1) Story Mode should be welcoming (>= 75% win rate) with brisk 2.0~6.5 turns/battle
  assert.ok(
    story.winRate >= 0.75,
    `Story Mode win rate ${(story.winRate * 100).toFixed(1)}% is too punishing (< 75%)`
  );
  assert.ok(
    story.avgTurnsPerBattle >= 2.0 && story.avgTurnsPerBattle <= 6.5,
    `Story Mode avg turns ${story.avgTurnsPerBattle.toFixed(2)} out of [2.0, 6.5]`
  );
  assert.ok(
    story.avgGrossCreditsOnWin >= 650 && story.avgGrossCreditsOnWin <= 1650,
    `Story Mode avg gross credits ${story.avgGrossCreditsOnWin.toFixed(0)} CR out of [650, 1650]`
  );

  // 2) Tactical A0~A5 must stay beatable (> 0% even at A5), within turn budgets, and with healthy credit flow
  for (let asc = 0; asc <= 5; asc += 1) {
    const stats = tactical[asc];
    const profile = getAscensionProfile(asc);
    assert.ok(
      stats.wins >= 1,
      `Tactical ${profile.code} had 0/${stats.totalRuns} wins — overtuned difficulty wall`
    );
    assert.ok(
      stats.avgTurnsPerBattle >= 2.5 && stats.avgTurnsPerBattle <= 9.5,
      `Tactical ${profile.code} avg turns ${stats.avgTurnsPerBattle.toFixed(2)} out of [2.5, 9.5]`
    );
    assert.ok(
      stats.avgGrossCreditsOnWin >= 700 && stats.avgGrossCreditsOnWin <= 1850,
      `Tactical ${profile.code} avg gross credits ${stats.avgGrossCreditsOnWin.toFixed(0)} CR out of [700, 1850]`
    );
  }

  // 3) Story Mode should be strictly easier or equal in win rate vs high Ascension (A4/A5)
  assert.ok(
    story.winRate >= tactical[5].winRate,
    `Story Mode (${story.winRate.toFixed(2)}) should not be harder than A5 (${tactical[5].winRate.toFixed(2)})`
  );
});
