import { getMainStoryScene } from '../data/story-acts.js';
import { buildEndingTheaterScene } from '../data/story-epilogues.js';
import { PHASES, addChronicleEntry, adjustAlignment } from './run-state.js';
import { addStoryFlags, resolveRunEnding } from './story.js';

export const CHAPTER_GOALS = Object.freeze({
  1: Object.freeze({
    actLabel: '제1막 · 닫힌 하늘의 외곽 궤도',
    goal: '봉쇄선을 지키는 [궤도 감시자 알파]를 돌파하고 조난 신호의 발신지를 추적하라.',
  }),
  2: Object.freeze({
    actLabel: '제2막 · 부서진 프리즘 회랑',
    goal: '[프리즘 심판관 베타]를 넘어 선행 탐사대 제로-나인의 숨겨진 기록을 회수하라.',
  }),
  3: Object.freeze({
    actLabel: '제3막 · 심연의 사건 지평선',
    goal: '균열의 중심 [심연 군주 오메가]와 마주해 성계의 운명을 결정하라.',
  }),
});

export function getStoryModeMods(run) {
  const active = Boolean(run && run.storyMode);
  return {
    active,
    enemyHpMult: active ? 0.8 : 1.0,
    turnStartShield: active ? 3 : 0,
    label: active ? '스토리 모드' : '전술 모드',
  };
}

export function getChapterGoal(run) {
  if (!run) return CHAPTER_GOALS[1];
  if (run.endless) {
    return {
      actLabel: `외전 · 무한 심연 DEPTH ${run.endlessDepth || 1}`,
      goal: '시공의 끝을 향해 끝없이 깊어지는 심연 보스들을 격파하며 한계에 도전하라.',
    };
  }
  return CHAPTER_GOALS[run.sector] || CHAPTER_GOALS[1];
}

export function hasSeenStory(run, sceneId) {
  return Array.isArray(run?.seenStoryIds) && run.seenStoryIds.includes(sceneId);
}

export function getPendingStoryScene(run) {
  if (!run || !run.pilot?.chassisId) return null;

  if (run.phase === PHASES.MAP && !run.endless) {
    if (run.sector === 1 && run.floor === 0 && !hasSeenStory(run, 'main-prologue')) {
      return getMainStoryScene('prologue', run);
    }
    if (run.sector === 2 && run.floor === 0 && !hasSeenStory(run, 'main-act-2')) {
      return getMainStoryScene('act-2', run);
    }
    if (run.sector === 3 && run.floor === 0 && !hasSeenStory(run, 'main-act-3')) {
      return getMainStoryScene('act-3', run);
    }
  }

  if (run.phase === PHASES.BATTLE && run.activeNodeType === 'boss' && !run.endless) {
    const key = run.sector === 3 ? 'boss-3' : run.sector === 2 ? 'boss-2' : 'boss-1';
    const expectedId = `boss-intro-${run.sector}`;
    if (!hasSeenStory(run, expectedId)) {
      return getMainStoryScene(key, run);
    }
  }

  if (run.phase === PHASES.VICTORY || run.phase === PHASES.DEFEAT) {
    const ending = resolveRunEnding(run);
    const scene = buildEndingTheaterScene(run, ending);
    if (!hasSeenStory(run, scene.id)) {
      return scene;
    }
  }

  return null;
}

export function resolveStoryScene(run, scene, choiceId = null, now = new Date().toISOString()) {
  if (!run || !scene) return { run, summary: '' };

  const seen = [...new Set([...(run.seenStoryIds || []), scene.id])];
  let next = {
    ...run,
    seenStoryIds: seen,
    pilot: { ...run.pilot },
    economy: { ...run.economy },
    updatedAt: now,
  };

  const choice =
    Array.isArray(scene.choices) && scene.choices.length > 0
      ? scene.choices.find((c) => c.id === choiceId) || scene.choices[0]
      : null;

  const notes = [];
  if (choice && choice.effect) {
    const ef = choice.effect;
    if (ef.maxHp) {
      next.pilot.maxHp = Math.max(30, next.pilot.maxHp + ef.maxHp);
      notes.push(`최대 체력 +${ef.maxHp}`);
    }
    if (ef.hp) {
      const target = Math.min(next.pilot.maxHp, Math.max(1, next.pilot.hp + ef.hp));
      const diff = target - next.pilot.hp;
      next.pilot.hp = target;
      if (diff !== 0) notes.push(`체력 ${diff > 0 ? '+' : ''}${diff}`);
    }
    if (ef.credits) {
      next.economy.credits = Math.max(0, next.economy.credits + ef.credits);
      notes.push(`+${ef.credits} CR`);
    }
    if (ef.luck) {
      next.pilot.luck = Math.min(30, Math.max(-15, (next.pilot.luck || 0) + ef.luck));
      notes.push(`행운 +${ef.luck}`);
    }
    if (ef.baseDashDamage) {
      next.pilot.baseDashDamage = Math.max(6, (next.pilot.baseDashDamage || 10) + ef.baseDashDamage);
      notes.push(`돌진 피해 +${ef.baseDashDamage}`);
    }
    if (ef.alignment) {
      next = adjustAlignment(next, ef.alignment, '', now);
    }
    if (ef.addFlag) {
      next = addStoryFlags(next, [ef.addFlag], now).run;
    }
  }

  const summary = notes.join(' · ');
  const logMsg = choice
    ? `[${scene.actTitle}] ${choice.label}${summary ? ` (${summary})` : ''}`
    : `[${scene.actTitle}] 이야기 감상 완료`;
  next = addChronicleEntry(next, logMsg, 'STORY', now);

  return { run: next, summary };
}
