import assert from 'node:assert/strict';
import test from 'node:test';
import { CARD_POOL, getCardById } from '../src/data/cards.js';
import { CURSE_POOL } from '../src/data/curses.js';
import {
  GUIDE_BASICS,
  GUIDE_EFFECTS,
  GUIDE_GLOSSARY,
  GUIDE_LOOKUP,
  GUIDE_SYNERGIES,
  GUIDE_TABS,
  GUIDE_TIPS,
  getGuideEntries,
  searchGuideEntries,
} from '../src/data/guide.js';
import { RELIC_POOL, getRelicById } from '../src/data/relics.js';

test('Guide sections cover basics, glossary, effects, synergies, tips, and full live lookup catalog', () => {
  assert.equal(GUIDE_TABS.length, 6);
  assert.ok(GUIDE_BASICS.length >= 4);
  assert.ok(GUIDE_GLOSSARY.length >= 8);
  assert.ok(GUIDE_EFFECTS.length >= 7);
  assert.ok(GUIDE_SYNERGIES.length >= 7);
  assert.ok(GUIDE_TIPS.length >= 4);
  assert.equal(
    GUIDE_LOOKUP.length,
    CARD_POOL.length + RELIC_POOL.length + CURSE_POOL.length
  );

  for (const tab of GUIDE_TABS) {
    assert.ok(getGuideEntries(tab.id).length > 0, `empty guide tab ${tab.id}`);
  }
});

test('every cardId and relicId referenced in GUIDE_SYNERGIES exists in live catalogs', () => {
  for (const syn of GUIDE_SYNERGIES) {
    assert.ok(Array.isArray(syn.cardIds) && syn.cardIds.length >= 4, `synergy ${syn.id} needs cards`);
    assert.ok(Array.isArray(syn.relicIds) && syn.relicIds.length >= 2, `synergy ${syn.id} needs relics`);
    for (const cardId of syn.cardIds) {
      assert.ok(getCardById(cardId), `synergy ${syn.id} references unknown card ${cardId}`);
    }
    for (const relicId of syn.relicIds) {
      assert.ok(getRelicById(relicId), `synergy ${syn.id} references unknown relic ${relicId}`);
    }
  }
});

test('searchGuideEntries filters across Korean/English terms, cards, relics, curses, and multi-token queries', () => {
  const bankHits = searchGuideEntries('도탄');
  assert.ok(bankHits.some((e) => e.id === 'term-kinetic'));
  assert.ok(bankHits.some((e) => e.id === 'syn-ronin-bank'));

  const timingHits = searchGuideEntries('Perfect');
  assert.ok(timingHits.some((e) => e.id === 'term-timing'));

  const trueEndingHits = searchGuideEntries('END-05');
  assert.ok(trueEndingHits.some((e) => e.id === 'tip-endings'));

  const relicHits = searchGuideEntries('공허 나침반');
  assert.ok(relicHits.some((e) => e.id === 'ref-relic-void-compass'));

  const curseHits = searchGuideEntries('균열 피로');
  assert.ok(curseHits.some((e) => e.id === 'ref-curse-rift-strain'));

  const emptyHits = searchGuideEntries('존재하지않는단어XYZ');
  assert.equal(emptyHits.length, 0);
});
