export const ONBOARDING_STEPS = Object.freeze([
  Object.freeze({
    id: 'controls',
    stepNumber: 1,
    badge: 'STEP 1/3 · 기본 조작',
    title: '카드를 고르고 드래그로 발사하세요',
    lead: '매 턴 에너지(AP)로 카드를 사용하고, 다 쓰면 [턴 종료]를 누릅니다.',
    visualKind: 'controls',
    points: [
      '파란색 [드래그 돌진] · 노란색 [드래그 사격]: 카드를 고른 뒤 아레나를 드래그해 손을 떼면 발사됩니다.',
      '초록색 [탭 즉시사용]: 드래그 없이 카드를 한 번 탭하면 방어·회복·뽑기가 즉시 적용됩니다.',
      '적 머리 위 ⚔ 숫자가 이번 턴 날아올 피해입니다. 아레나 상단 예고 요약 바를 먼저 확인하세요.',
    ],
    quickControl: 'aimMode',
  }),
  Object.freeze({
    id: 'ricochet',
    stepNumber: 2,
    badge: 'STEP 2/3 · 도탄과 충돌',
    title: '벽에 튕기고, 적끼리 부딪히게 노리세요',
    lead: '직선으로 때리는 것보다 각도를 이용한 도탄과 밀치기가 훨씬 강력합니다.',
    visualKind: 'ricochet',
    points: [
      '도탄!(벽 반사): 내 기체가 벽이나 범퍼에 튕긴 뒤 적을 맞히면 피해가 크게 증폭됩니다 (기본 +15%, 로닌 +25%).',
      '벽충돌 · 연쇄충돌: 밀려난 적이 벽(+5)이나 다른 적(+6)에 부딪히면 추가 충돌 피해가 연쇄로 터집니다.',
      '노란 예측 원: 드래그 중 노란 원이 뜨는 적과 주황 배럴이 실제로 맞는 대상입니다.',
    ],
    quickControl: null,
  }),
  Object.freeze({
    id: 'timing',
    stepNumber: 3,
    badge: 'STEP 3/3 · 선택 타이밍',
    title: '원탭 타이밍은 선택 기능입니다 (실패 페널티 0)',
    lead: '손맛을 원하면 켜고, 순수 턴제 계산만 즐기고 싶으면 꺼도 손해가 전혀 없습니다.',
    visualKind: 'timing',
    points: [
      '공격 적중 순간과 적 공격 직전, 수축하는 노란 링에 맞춰 화면을 한 번 탭(또는 Space)하면 보너스가 발동합니다.',
      '실패하거나 아예 누르지 않아도 페널티는 0! 카드 기본 피해와 방어가 100% 그대로 적용됩니다.',
      '아래에서 지금 바로 ON/OFF를 정할 수 있으며, 전투 화면 하단에서도 언제든 바꿀 수 있습니다.',
    ],
    quickControl: 'timingAssist',
  }),
]);

export function clampOnboardingStep(index) {
  const n = Math.floor(Number(index) || 0);
  return Math.max(0, Math.min(ONBOARDING_STEPS.length - 1, n));
}

export function shouldShowOnboarding(prefs, savedRun = null, codex = null) {
  if (prefs && prefs.onboardingSeen) return false;
  if (savedRun && typeof savedRun === 'object') return false;
  if (codex && Number(codex.totalRuns) > 0) return false;
  return true;
}

export function applyOnboardingDismiss(prefs, options = {}) {
  const base = prefs && typeof prefs === 'object' ? prefs : {};
  const dontShowAgain = options.dontShowAgain !== false;
  const next = {
    ...base,
    onboardingSeen: Boolean(base.onboardingSeen) || dontShowAgain,
  };
  if (typeof options.timingAssist === 'boolean') {
    next.timingAssist = options.timingAssist;
  }
  if (options.aimMode === 'pull' || options.aimMode === 'push') {
    next.aimMode = options.aimMode;
  }
  return next;
}
