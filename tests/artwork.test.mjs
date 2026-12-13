import assert from 'node:assert/strict';
import test from 'node:test';
import { CHARACTERS } from '../src/data/characters.js';
import { ENDINGS, DEFEAT_ENDING } from '../src/data/endings.js';
import {
  DEFEAT_EMBLEM_SVG,
  ENDING_EMBLEM_SVGS,
  TITLE_HERO_SVG,
  getEndingEmblemSvg,
  renderSvgInto,
} from '../src/data/key-visuals.js';
import { PORTRAIT_SVGS, getPortraitSvg, renderPortraitInto } from '../src/data/portraits.js';

test('all 8 characters have valid bespoke 96x96 SVG portraits with unique gradient IDs', () => {
  const charIds = Object.keys(CHARACTERS);
  assert.equal(charIds.length, 8);
  const gradIds = new Set();

  for (const id of charIds) {
    const svg = getPortraitSvg(id);
    assert.ok(svg.startsWith('<svg '), `${id} portrait must start with <svg`);
    assert.ok(svg.endsWith('</svg>'), `${id} portrait must end with </svg>`);
    assert.ok(svg.includes('viewBox="0 0 96 96"'), `${id} portrait must have 96x96 viewBox`);
    assert.equal(PORTRAIT_SVGS[id], svg);

    const match = svg.match(/id="(pg-[^"]+)"/);
    assert.ok(match, `${id} portrait must define a radialGradient ID`);
    gradIds.add(match[1]);
  }
  assert.equal(gradIds.size, 8, 'all 8 portraits must use distinct gradient IDs');

  // Unknown speaker falls back safely to NOVA portrait
  assert.equal(getPortraitSvg('unknown-speaker'), PORTRAIT_SVGS.nova);

  // Headless DOM fallback sets textContent cleanly without throwing
  const mockEl = { textContent: '' };
  renderPortraitInto(mockEl, 'ronin', '⚔');
  assert.equal(mockEl.textContent, '⚔');
});

test('Title Hero Banner SVG and all 5 Multi-Ending + Defeat Emblems are valid standalone SVGs', () => {
  assert.ok(TITLE_HERO_SVG.startsWith('<svg '));
  assert.ok(TITLE_HERO_SVG.endsWith('</svg>'));
  assert.ok(TITLE_HERO_SVG.includes('viewBox="0 0 420 124"'));

  const seenEmblems = new Set();
  for (const ending of ENDINGS) {
    const svg = getEndingEmblemSvg(ending);
    assert.ok(svg.startsWith('<svg '), `ending ${ending.id} emblem must be valid SVG`);
    assert.ok(svg.includes('viewBox="0 0 112 112"'));
    assert.equal(ENDING_EMBLEM_SVGS[ending.id], svg);
    assert.equal(getEndingEmblemSvg(ending.id), svg);
    seenEmblems.add(svg);
  }
  assert.equal(seenEmblems.size, 5, 'all 5 victory endings must have distinct emblems');

  const defeatSvg = getEndingEmblemSvg(DEFEAT_ENDING);
  assert.equal(defeatSvg, DEFEAT_EMBLEM_SVG);
  assert.ok(defeatSvg.includes('viewBox="0 0 112 112"'));

  const mockContainer = { innerHTML: '' };
  renderSvgInto(mockContainer, TITLE_HERO_SVG);
  assert.equal(mockContainer.innerHTML, TITLE_HERO_SVG);
});
