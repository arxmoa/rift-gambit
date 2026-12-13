import { resolveBossMutation } from '../core/boss-mutation.js';
import { getAscensionProfile, getEndlessScaling } from '../core/endgame.js';
import { collectRunHookSources } from '../core/hook-sources.js';
import { getStoryModeMods } from '../core/narrative.js';
import { createRng } from '../core/rng.js';
import { getChassisById } from '../data/chassis.js';
import {
  getEnemyArchetype,
  getHazardSpec,
  getSectorTheme,
  pickEncounterForNode,
} from '../data/enemies.js';
import {
  TURN_DRAW_COUNT,
  createDeckState,
  drawCards,
  pickFirstActionCardUid,
} from './deck.js';
import {
  applyTurnStartHooks,
  createTurnFlags,
  planEnemyIntents,
} from './enemy-turn.js';
import { createFxState, queueSound } from './fx.js';
import { ARENA } from './physics.js';

export function createBattleState(run, options = {}) {
  const sector = run.sector || 1;
  const nodeType = options.nodeType || run.activeNodeType || 'battle';
  const encounter = pickEncounterForNode(
    nodeType,
    sector,
    run.floor || 0,
    Number.isInteger(options.encounterIndex) ? options.encounterIndex : null
  );
  const sectorTheme = getSectorTheme(sector);
  const bossMutation = nodeType === 'boss' ? resolveBossMutation(run, sector) : null;
  const asc = getAscensionProfile(run.ascension || 0);
  const endless = getEndlessScaling(sector, run.maxSectors || 3);
  const storyMods = getStoryModeMods(run);

  const effectiveSector = Math.min(3, sector);
  const sectorScale = 1 + Math.max(0, effectiveSector - 1) * 0.16;
  const totalHpScale = sectorScale * asc.enemyHpMult * endless.hpMult * storyMods.enemyHpMult;
  const globalAttackBonus = asc.enemyAttackBonus + endless.attackBonus;

  const rng = createRng(run.seed, `battle:s${sector}:f${run.floor}:${encounter.id}`);
  const chassis = getChassisById(run.pilot.chassisId) || getChassisById('ronin');
  const cardIds = run.deck && run.deck.length ? run.deck : chassis.starterDeck;
  const deck = createDeckState(cardIds, rng.fork('deck'));

  const enemies = encounter.enemies.map((spec, i) => {
    const arch = getEnemyArchetype(spec.archetype);
    const isBossUnit = arch.tier === 'boss';
    const hpMult = (isBossUnit && bossMutation ? bossMutation.hpMult : 1) * (spec.hpMult || 1);
    const scaledHp = Math.max(10, Math.round(arch.maxHp * totalHpScale * hpMult));
    const bossShield = isBossUnit
      ? (bossMutation ? bossMutation.startShield : 0) + asc.bossStartShield + endless.bossShieldBonus
      : 0;
    const radius = Math.max(11, arch.radius + (spec.radiusDelta || 0));
    const mass = Math.max(0.65, Number((arch.mass * (spec.massMult || 1)).toFixed(2)));
    const attackBonus =
      globalAttackBonus +
      (spec.attackDelta || 0) +
      (isBossUnit && bossMutation ? bossMutation.attackBonus : 0);
    const cycleOffset = Number.isInteger(spec.cycleOffset) ? spec.cycleOffset : i;

    return {
      id: `e-${i + 1}`,
      archetype: arch.id,
      tier: arch.tier || 'normal',
      role: spec.role || (isBossUnit ? 'boss' : 'core'),
      shipClass: arch.shipClass || (isBossUnit ? 'boss' : 'interceptor'),
      name: arch.name,
      shape: arch.shape,
      x: spec.x,
      y: spec.y,
      vx: 0,
      vy: 0,
      animOffsetX: 0,
      animOffsetY: 0,
      radius,
      mass,
      color: arch.color,
      hp: scaledHp,
      maxHp: scaledHp,
      shield: bossShield,
      attackBonus,
      intentCycle: isBossUnit && bossMutation && bossMutation.intentCycle ? bossMutation.intentCycle : null,
      openingGuard: Boolean(isBossUnit && bossMutation && bossMutation.openingGuard),
      mark: 0,
      vulnerable: 0,
      hitFlash: 0,
      cycleOffset,
      intent: null,
    };
  });

  const hazardSpecs = [...encounter.hazards];
  if (bossMutation && bossMutation.extraHazard) hazardSpecs.push(bossMutation.extraHazard);
  const hazards = hazardSpecs.map((spec, i) => ({
    id: `h-${i + 1}`,
    ...getHazardSpec(spec.type),
    x: spec.x,
    y: spec.y,
    alive: true,
    pulsedThisDash: false,
  }));

  const bonusCr = (bossMutation ? bossMutation.bonusCredits : 0) + (nodeType === 'boss' ? asc.bossCreditsBonus : 0);
  const baseCredits = Math.round(
    (encounter.creditsReward * (1 + Math.max(0, effectiveSector - 1) * 0.1) + bonusCr) * endless.creditsMult
  );

  const depthTag = endless.isEndless ? ` [심연 D${endless.depth}]` : '';
  const ascTag = asc.level > 0 ? ` [${asc.code}]` : '';
  const formTag = encounter.formation ? ` (${encounter.formation})` : '';

  const state = {
    encounterId: encounter.id,
    encounterName: `${encounter.name}${depthTag}`,
    formation: encounter.formation || '',
    nodeType,
    sector,
    ascension: asc.level,
    endlessDepth: endless.depth,
    storyMode: storyMods.active,
    storyTurnShield: storyMods.turnStartShield,
    sectorTheme,
    bossMutation,
    creditsReward: baseCredits,
    phase: 'PLAYER_TURN',
    turn: 1,
    rng,
    chassisId: chassis.id,
    hookSources: collectRunHookSources(run),
    timingAssist: storyMods.active ? false : Boolean(options.timingAssist),
    strictDeck: Boolean(options.strictDeck),
    animateEnemyTurn: Boolean(options.animateEnemyTurn),
    enemyTurnQueue: null,
    perfectWindowMs: run.pilot.perfectWindowMs || 180,
    luck: run.pilot.luck || 0,
    deck,
    selectedCardUid: null,
    activeAction: null,
    timing: null,
    turnFlags: createTurnFlags(),
    player: {
      x: ARENA.width * 0.5,
      y: ARENA.height - 74,
      vx: 0,
      vy: 0,
      angle: -Math.PI * 0.5,
      radius: 14,
      hp: run.pilot.hp,
      maxHp: run.pilot.maxHp,
      shield: bossMutation ? bossMutation.playerStartShield : 0,
      energy: run.pilot.energyMax + (bossMutation ? bossMutation.playerStartEnergy : 0),
      energyMax: run.pilot.energyMax,
      baseDashDamage: (run.pilot.baseDashDamage || 10) + (bossMutation ? bossMutation.playerDashBonus : 0),
      maxBounces: run.pilot.maxBounces || 1,
      dashTimer: 0,
      bouncesLeft: 0,
      bounceCount: 0,
      dashHitIds: new Set(),
      trail: [],
      hitFlash: 0,
    },
    enemies,
    hazards,
    pairCooldowns: new Map(),
    fx: createFxState(),
    metrics: {
      bankShots: 0,
      wallSlams: 0,
      chainHits: 0,
      barrelsDetonated: 0,
      bumperHits: 0,
      gravityPulses: 0,
      totalDamageDealt: 0,
      perfectTimings: 0,
    },
    logs: [
      bossMutation && bossMutation.id !== 'standard'
        ? `[${encounter.name}${depthTag}${ascTag}] 보스 변이 발동: ${bossMutation.name}!`
        : `[${encounter.name}${formTag}${depthTag}${ascTag}] ${sectorTheme.name} 교전 개시`,
    ],
  };

  if (nodeType === 'boss') queueSound(state, 'boss-warn');
  const extraDraw = applyTurnStartHooks(state);
  drawCards(deck, Math.max(1, TURN_DRAW_COUNT + extraDraw), rng);
  state.selectedCardUid = pickFirstActionCardUid(deck, state.player.energy);
  planEnemyIntents(state);
  return state;
}
