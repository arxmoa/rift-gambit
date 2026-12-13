import assert from 'node:assert/strict';
import test from 'node:test';
import { createBattleState, resolveEnemyTurn } from '../src/battle/engine.js';
import {
  canSelectEventChoice,
  computeEventOdds,
  pickEventForNode,
  resolveEventChoice,
} from '../src/core/gambit.js';
import { getSelectableNodeIds, selectMapNode } from '../src/core/map-gen.js';
import { applyOriginSelection, rollOriginProfile } from '../src/core/origin.js';
import { PHASES, createInitialRun, transitionPhase, validateRunState } from '../src/core/run-state.js';
import { buildShopInventory, purchaseShopItem } from '../src/core/shop.js';
import { CURSE_POOL, getCurseById } from '../src/data/curses.js';
import { EVENT_POOL, getEventById } from '../src/data/events.js';
import { RELIC_POOL, getRelicById } from '../src/data/relics.js';

function startMappedRun(seed = 'RG-SL06-01', chassisId = 'volt') {
  const initial = createInitialRun(seed);
  const draft = rollOriginProfile(seed, chassisId, 0);
  const safe = draft.pacts.find((p) => p.kind === 'safe');
  return applyOriginSelection(initial, draft, safe.id).run;
}

test('SL-06 catalogs define 15 relics, 8 curses, 15 events, and cover all SL-02 IDs', () => {
  assert.equal(RELIC_POOL.length, 15);
  assert.equal(CURSE_POOL.length, 8);
  assert.equal(EVENT_POOL.length, 15);
  assert.ok(getRelicById('void-compass'));
  assert.ok(getCurseById('static-echo'));
  assert.ok(getCurseById('rift-strain'));
  assert.ok(getCurseById('overheat-loop'));
});

test('computeEventOdds applies Luck, relic boosts, and curse penalties via ON_GAMBIT_ROLL hooks', () => {
  const baseRun = startMappedRun('RG-ODDS-01', 'ronin');
  const event = getEventById('abandoned-armory');
  const gambitChoice = event.choices.find((c) => c.kind === 'gambit');

  const neutralRun = {
    ...baseRun,
    pilot: { ...baseRun.pilot, luck: 0, quirks: [], flaw: null },
    relics: [],
    curses: [],
  };
  const baseOdds = computeEventOdds(neutralRun, gambitChoice);

  const boostedRun = {
    ...neutralRun,
    relics: ['void-compass', 'gambler-monocle'],
  };
  const boostedOdds = computeEventOdds(boostedRun, gambitChoice);
  assert.ok(boostedOdds.successChance > baseOdds.successChance);
  assert.ok(boostedOdds.critChance > baseOdds.critChance);

  const cursedRun = { ...neutralRun, curses: ['jinx-mark'] };
  const cursedOdds = computeEventOdds(cursedRun, gambitChoice);
  assert.ok(cursedOdds.successChance < baseOdds.successChance);
});

test('resolveEventChoice exercises crit, success, and fail tiers deterministically', () => {
  const event = getEventById('abandoned-armory');
  const seen = new Set();

  for (let i = 0; i < 60 && seen.size < 3; i += 1) {
    const run = startMappedRun(`RG-EVR-${String(i).padStart(4, '0')}`, 'volt');
    const inEvent = transitionPhase(run, PHASES.EVENT, '사건 진입');
    const { run: next, outcome } = resolveEventChoice(inEvent, event, 'force-open');
    assert.equal(validateRunState(next), true);
    assert.equal(next.phase, PHASES.MAP);
    seen.add(outcome.tier);
  }

  assert.equal(seen.has('crit'), true);
  assert.equal(seen.has('success'), true);
  assert.equal(seen.has('fail'), true);
});

test('event ambush choice transitions EVENT -> BATTLE with elite encounter', () => {
  const run = startMappedRun('RG-AMB-01', 'ronin');
  const inEvent = transitionPhase(run, PHASES.EVENT, '현상금 단말');
  const bounty = getEventById('orbital-bounty');

  const { run: after, outcome } = resolveEventChoice(inEvent, bounty, 'accept-bounty');
  assert.equal(after.phase, PHASES.BATTLE);
  assert.equal(after.activeNodeType, 'elite');
  assert.equal(outcome.triggerBattle, 'elite');
  assert.equal(after.economy.credits, inEvent.economy.credits + 45);
});

test('pickEventForNode avoids repeating seen events and canSelectEventChoice guards requirements', () => {
  const run = startMappedRun('RG-PICK-01', 'aegis');
  const first = pickEventForNode(run);
  const second = pickEventForNode({ ...run, floor: 1, seenEventIds: [first.id] });
  assert.notEqual(first.id, second.id);

  const purifier = getEventById('purifier-shrine');
  const paidPurge = purifier.choices.find((c) => c.id === 'paid-purge');
  assert.equal(canSelectEventChoice({ ...run, curses: [] }, paidPurge).ok, false);
  assert.equal(canSelectEventChoice({ ...run, curses: ['rift-strain'], economy: { ...run.economy, credits: 50 } }, paidPurge).ok, true);
});

test('shop supports relic purchase, curse purge, field upgrade, and deck purge', () => {
  const base = startMappedRun('RG-SHOP-01', 'ronin');
  const inShop = transitionPhase(
    {
      ...base,
      economy: { ...base.economy, credits: 500 },
      curses: ['rift-strain'],
      relics: [],
    },
    PHASES.SHOP,
    '상점 진입'
  );
  const inv = buildShopInventory(inShop);
  assert.equal(inv.cards.length, 3);
  assert.equal(inv.relics.length, 2);

  const r1 = purchaseShopItem(inShop, { kind: 'relic', ...inv.relics[0] });
  assert.equal(r1.ok, true);
  assert.equal(r1.run.relics.includes(inv.relics[0].relicId), true);

  const r2 = purchaseShopItem(r1.run, { kind: 'purge-curse', curseId: 'rift-strain' });
  assert.equal(r2.ok, true);
  assert.equal(r2.run.curses.length, 0);

  const r3 = purchaseShopItem(r2.run, { kind: 'upgrade', upgradeId: inv.upgrade.id });
  assert.equal(r3.ok, true);

  const r4 = purchaseShopItem(r3.run, { kind: 'purge-card', deckIndex: 0 });
  assert.equal(r4.ok, true);
  assert.equal(r4.run.deck.length, inShop.deck.length - 1);
});

test('relics and curses actively hook into ON_NODE_ENTER, ON_TURN_START, and ON_DAMAGE_TAKEN', () => {
  const base = startMappedRun('RG-HOOK-01', 'aegis');
  const withRelics = {
    ...base,
    pilot: { ...base.pilot, quirks: [], flaw: null },
    relics: ['scrap-magnet', 'aegis-capacitor', 'kinetic-dynamo', 'reactive-plating'],
    curses: [],
  };

  // ON_NODE_ENTER credit gain
  const startNode = getSelectableNodeIds(withRelics.map)[0];
  const entered = selectMapNode(withRelics, startNode);
  assert.equal(entered.economy.credits, withRelics.economy.credits + 10);

  // ON_TURN_START shield + energy hooks
  const battle = createBattleState(entered, { timingAssist: false });
  assert.equal(battle.player.shield, 3);
  assert.equal(battle.player.energy, entered.pilot.energyMax + 1);

  // ON_DAMAGE_TAKEN reactive-plating (-2) vs rift-strain (+2)
  battle.player.shield = 0;
  battle.enemies = [battle.enemies[0]];
  battle.enemies[0].intent = { kind: 'lunge', value: 10, label: '돌격 10', angle: Math.PI * 0.5 };
  const hpBefore = battle.player.hp;
  resolveEnemyTurn(battle);
  assert.equal(battle.player.hp, hpBefore - 8);
});
