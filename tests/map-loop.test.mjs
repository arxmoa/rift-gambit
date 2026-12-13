import assert from 'node:assert/strict';
import test from 'node:test';
import { BATTLE_PHASES, createBattleState } from '../src/battle/engine.js';
import {
  MAP_ROWS,
  NODE_TYPES,
  generateSectorMap,
  getMapNodeById,
  getSelectableNodeIds,
  selectMapNode,
} from '../src/core/map-gen.js';
import { applyOriginSelection, rollOriginProfile } from '../src/core/origin.js';
import {
  SKIP_REWARD_CREDITS,
  applyRestAction,
  enterBattleReward,
  resolveBattleReward,
  resolveQuickEvent,
} from '../src/core/rewards.js';
import { PHASES, createInitialRun, transitionPhase, validateRunState } from '../src/core/run-state.js';

function startMappedRun(seed = 'RG-MAP-01', chassisId = 'ronin') {
  const initial = createInitialRun(seed);
  const draft = rollOriginProfile(seed, chassisId, 0);
  const safePact = draft.pacts.find((p) => p.kind === 'safe');
  return applyOriginSelection(initial, draft, safePact.id).run;
}

test('generateSectorMap is deterministic, guarantees pre-boss rest, zero orphans, and boss reachability', () => {
  const m1 = generateSectorMap('RG-GRAPH-77', 1);
  const m2 = generateSectorMap('RG-GRAPH-77', 1);
  assert.deepEqual(m1, m2);

  const row0 = m1.nodes.filter((n) => n.row === 0);
  const preBoss = m1.nodes.filter((n) => n.row === MAP_ROWS - 2);
  const bossRow = m1.nodes.filter((n) => n.row === MAP_ROWS - 1);

  assert.equal(row0.length, 3);
  assert.ok(row0.every((n) => n.type === NODE_TYPES.BATTLE));
  assert.ok(preBoss.length >= 2 && preBoss.every((n) => n.type === NODE_TYPES.REST));
  assert.equal(bossRow.length, 1);
  assert.equal(bossRow[0].type, NODE_TYPES.BOSS);

  // Every non-start node must have at least 1 parent
  const incoming = new Set();
  for (const n of m1.nodes) {
    for (const nextId of n.nextIds) incoming.add(nextId);
  }
  for (const n of m1.nodes) {
    if (n.row > 0) assert.ok(incoming.has(n.id), `orphan node ${n.id}`);
  }

  // BFS from every start node must reach boss
  const bossId = bossRow[0].id;
  for (const start of row0) {
    const queue = [start.id];
    const seen = new Set(queue);
    while (queue.length > 0) {
      const curr = getMapNodeById(m1, queue.shift());
      for (const nxt of curr.nextIds) {
        if (!seen.has(nxt)) {
          seen.add(nxt);
          queue.push(nxt);
        }
      }
    }
    assert.ok(seen.has(bossId), `boss unreachable from ${start.id}`);
  }
});

test('selectMapNode enforces valid forward edges and rejects illegal jumps', () => {
  const run = startMappedRun('RG-STEP-01', 'ronin');
  const startOptions = getSelectableNodeIds(run.map);
  assert.equal(startOptions.length, 3);

  const bossNode = run.map.nodes.find((n) => n.type === NODE_TYPES.BOSS);
  assert.throws(() => selectMapNode(run, bossNode.id), /not selectable/);

  const entered = selectMapNode(run, startOptions[0]);
  assert.equal(entered.phase, PHASES.BATTLE);
  assert.equal(entered.floor, 1);
  assert.equal(entered.map.currentNodeId, startOptions[0]);
});

test('battle victory creates 3 distinct card choices and claiming/skipping updates RunState', () => {
  const run = startMappedRun('RG-REW-01', 'volt');
  const inBattle = selectMapNode(run, getSelectableNodeIds(run.map)[0]);
  const battle = createBattleState(inBattle, { nodeType: 'battle' });
  battle.phase = BATTLE_PHASES.VICTORY;

  const atReward = enterBattleReward(inBattle, battle);
  assert.equal(atReward.phase, PHASES.REWARD);
  assert.equal(atReward.pendingReward.cardChoices.length, 3);
  assert.equal(new Set(atReward.pendingReward.cardChoices).size, 3);

  const pickedCard = atReward.pendingReward.cardChoices[0];
  const afterPick = resolveBattleReward(atReward, pickedCard);
  assert.equal(validateRunState(afterPick), true);
  assert.equal(afterPick.phase, PHASES.MAP);
  assert.equal(afterPick.deck.length, inBattle.deck.length + 1);
  assert.equal(afterPick.deck[afterPick.deck.length - 1], pickedCard);

  const afterSkip = resolveBattleReward(atReward, null);
  assert.equal(afterSkip.phase, PHASES.MAP);
  assert.equal(afterSkip.economy.credits, atReward.economy.credits + SKIP_REWARD_CREDITS);
});

test('rest node supports heal, maxHp reinforce, and deck purge with min deck guard', () => {
  let run = startMappedRun('RG-REST-01', 'aegis');
  run = { ...run, pilot: { ...run.pilot, hp: 20 } };
  const inRest = transitionPhase(run, PHASES.REST, '휴식 진입');

  const healed = applyRestAction(inRest, 'heal');
  assert.equal(healed.phase, PHASES.MAP);
  assert.ok(healed.pilot.hp > 20);

  const reinforced = applyRestAction(inRest, 'reinforce');
  assert.equal(reinforced.pilot.maxHp, inRest.pilot.maxHp + 6);
  assert.equal(reinforced.pilot.hp, 26);

  const purged = applyRestAction(inRest, 'purge', { deckIndex: 0 });
  assert.equal(purged.deck.length, inRest.deck.length - 1);

  const tinyDeckRest = { ...inRest, deck: ['dash-strike', 'dash-strike', 'phase-guard', 'phase-guard'] };
  assert.throws(() => applyRestAction(tinyDeckRest, 'purge', { deckIndex: 0 }), /Invalid deck purge/);
});

test('boss victory advances Sector 1 -> Sector 2, clears Sector 3 -> VICTORY, and defeat -> DEFEAT', () => {
  const s1Run = startMappedRun('RG-BOSS-01', 'ronin');
  const s1BossBattleRun = transitionPhase({ ...s1Run, activeNodeType: 'boss' }, PHASES.BATTLE, '보스');
  const s1Boss = createBattleState(s1BossBattleRun, { nodeType: 'boss' });
  s1Boss.phase = BATTLE_PHASES.VICTORY;

  const s1Reward = enterBattleReward(s1BossBattleRun, s1Boss);
  const s2Run = resolveBattleReward(s1Reward, null);
  assert.equal(s2Run.phase, PHASES.MAP);
  assert.equal(s2Run.sector, 2);
  assert.equal(s2Run.floor, 0);
  assert.equal(s2Run.map.sector, 2);

  const s3BossRun = transitionPhase({ ...s2Run, sector: 3, activeNodeType: 'boss' }, PHASES.BATTLE, '최종 보스');
  const s3Boss = createBattleState(s3BossRun, { nodeType: 'boss' });
  s3Boss.phase = BATTLE_PHASES.VICTORY;
  const victoryRun = resolveBattleReward(enterBattleReward(s3BossRun, s3Boss), null);
  assert.equal(victoryRun.phase, PHASES.VICTORY);

  const lostBoss = createBattleState(s3BossRun, { nodeType: 'boss' });
  lostBoss.phase = BATTLE_PHASES.DEFEAT;
  lostBoss.player.hp = 0;
  const defeatRun = enterBattleReward(s3BossRun, lostBoss);
  assert.equal(defeatRun.phase, PHASES.DEFEAT);
});

test('quick event resolves safe and gambit modes cleanly back to MAP', () => {
  const run = startMappedRun('RG-EVT-01', 'volt');
  const inEvent = transitionPhase(run, PHASES.EVENT, '신호 진입');
  const safeRes = resolveQuickEvent(inEvent, 'safe');
  assert.equal(safeRes.run.phase, PHASES.MAP);
  assert.equal(safeRes.run.economy.credits, inEvent.economy.credits + 28);

  const gambitRes = resolveQuickEvent(inEvent, 'gambit');
  assert.equal(gambitRes.run.phase, PHASES.MAP);
  assert.equal(validateRunState(gambitRes.run), true);
});
