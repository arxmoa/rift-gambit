export const HOOK_EVENTS = Object.freeze({
  ON_RUN_START: 'onRunStart',
  ON_TURN_START: 'onTurnStart',
  ON_DASH_COMPUTE: 'onDashCompute',
  ON_COLLISION: 'onCollision',
  ON_PERFECT_TIMING: 'onPerfectTiming',
  ON_GAMBIT_ROLL: 'onGambitRoll',
  ON_NODE_ENTER: 'onNodeEnter',
  ON_DAMAGE_TAKEN: 'onDamageTaken',
});

const DEFAULT_PRIORITY = 100;

export function runHook(eventName, payload, sources = []) {
  const ctx = payload && typeof payload === 'object' ? { ...payload } : {};
  const triggered = [];

  if (!Array.isArray(sources) || sources.length === 0) {
    return { payload: ctx, triggered };
  }

  const ordered = sources
    .map((source, index) => ({ source, index }))
    .filter(({ source }) => source && source.hooks && typeof source.hooks[eventName] === 'function')
    .sort((a, b) => {
      const pa = Number.isFinite(a.source.priority) ? a.source.priority : DEFAULT_PRIORITY;
      const pb = Number.isFinite(b.source.priority) ? b.source.priority : DEFAULT_PRIORITY;
      return pa !== pb ? pa - pb : a.index - b.index;
    });

  for (const { source } of ordered) {
    const result = source.hooks[eventName](ctx, source);
    if (!result || typeof result !== 'object') continue;

    if ('patch' in result || 'log' in result) {
      if (result.patch && typeof result.patch === 'object') {
        Object.assign(ctx, result.patch);
      }
      if (result.log) {
        triggered.push({
          sourceId: source.id || 'unknown',
          name: source.name || source.id || 'Effect',
          log: String(result.log),
        });
      }
    } else {
      Object.assign(ctx, result);
      triggered.push({
        sourceId: source.id || 'unknown',
        name: source.name || source.id || 'Effect',
        log: `${source.name || source.id} 발동`,
      });
    }
  }

  return { payload: ctx, triggered };
}
