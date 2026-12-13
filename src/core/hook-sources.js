import { getCurseById } from '../data/curses.js';
import { getFlawById, getQuirkById } from '../data/origin-pool.js';
import { getRelicById } from '../data/relics.js';

export function collectRunHookSources(run) {
  const sources = [];
  if (!run) return sources;

  for (const id of run.pilot?.quirks || []) {
    const q = getQuirkById(id);
    if (q) sources.push(q);
  }
  if (run.pilot?.flaw) {
    const f = getFlawById(run.pilot.flaw);
    if (f) sources.push(f);
  }
  for (const id of run.relics || []) {
    const r = getRelicById(id);
    if (r) sources.push(r);
  }
  for (const id of run.curses || []) {
    const c = getCurseById(id);
    if (c) sources.push(c);
  }
  return sources;
}
