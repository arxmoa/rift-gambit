import { EVENTS_PART_A } from './events-a.js';
import { EVENTS_PART_B } from './events-b.js';

export const EVENT_POOL = Object.freeze([...EVENTS_PART_A, ...EVENTS_PART_B]);

export function getEventById(id) {
  return EVENT_POOL.find((e) => e.id === id) || null;
}
