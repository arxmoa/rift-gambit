import { CARD_POOL } from './cards.js';
import { CURSE_POOL } from './curses.js';
import { GUIDE_BASICS, GUIDE_GLOSSARY } from './guide-basics.js';
import { GUIDE_EFFECTS } from './guide-mechanics.js';
import { GUIDE_SYNERGIES, GUIDE_TIPS } from './guide-strategy.js';
import { RELIC_POOL } from './relics.js';

export const GUIDE_TABS = Object.freeze([
  { id: 'basics', label: '입문' },
  { id: 'glossary', label: '용어' },
  { id: 'effects', label: '효과' },
  { id: 'synergies', label: '조합' },
  { id: 'tips', label: '공략' },
  { id: 'lookup', label: '사전' },
]);

const EXEC_KO = Object.freeze({
  slingshot: '드래그 돌진',
  'aim-shot': '드래그 사격',
  instant: '탭 즉시사용',
});

const OWNER_KO = Object.freeze({
  common: '공용',
  ronin: '로닌',
  volt: '볼트',
  aegis: '이지스',
});

function buildLookupEntries() {
  const cardItems = CARD_POOL.map((c) => ({
    id: `ref-card-${c.id}`,
    category: '카드',
    title: `${c.name}`,
    tag: `${OWNER_KO[c.owner] || c.owner} · ${c.cost} AP · ${EXEC_KO[c.exec] || c.exec}`,
    summary: c.desc,
    points: c.perfectDesc ? [`★ 타이밍 보너스: ${c.perfectDesc}`] : [],
    keywords: `${c.id} ${c.name} ${OWNER_KO[c.owner] || ''} ${EXEC_KO[c.exec] || ''} ${c.desc} ${c.perfectDesc || ''} 카드`,
  }));

  const relicItems = RELIC_POOL.map((r) => ({
    id: `ref-relic-${r.id}`,
    category: '유물',
    title: r.name,
    tag: `유물 · ${r.price} CR`,
    summary: r.summary,
    points: [],
    keywords: `${r.id} ${r.name} ${r.summary} 유물 ${r.rarity}`,
  }));

  const curseItems = CURSE_POOL.map((c) => ({
    id: `ref-curse-${c.id}`,
    category: '저주',
    title: c.name,
    tag: `저주 · 정화 ${c.purgeCost} CR`,
    summary: c.summary,
    points: [],
    keywords: `${c.id} ${c.name} ${c.summary} 저주 정화`,
  }));

  return Object.freeze([...cardItems, ...relicItems, ...curseItems]);
}

export const GUIDE_LOOKUP = buildLookupEntries();

export const GUIDE_SECTIONS = Object.freeze({
  basics: GUIDE_BASICS,
  glossary: GUIDE_GLOSSARY,
  effects: GUIDE_EFFECTS,
  synergies: GUIDE_SYNERGIES,
  tips: GUIDE_TIPS,
  lookup: GUIDE_LOOKUP,
});

export function getGuideEntries(tabId = 'basics') {
  return GUIDE_SECTIONS[tabId] || GUIDE_BASICS;
}

export function searchGuideEntries(rawQuery, tabId = null) {
  const q = String(rawQuery || '').trim().toLowerCase();
  if (!q) {
    return getGuideEntries(tabId || 'basics');
  }

  const all = [
    ...GUIDE_BASICS,
    ...GUIDE_GLOSSARY,
    ...GUIDE_EFFECTS,
    ...GUIDE_SYNERGIES,
    ...GUIDE_TIPS,
    ...GUIDE_LOOKUP,
  ];
  const tokens = q.split(/\s+/).filter(Boolean);

  return all.filter((item) => {
    const haystack = [
      item.category,
      item.title,
      item.tag,
      item.summary,
      ...(item.points || []),
      item.keywords || '',
    ]
      .join(' ')
      .toLowerCase();
    return tokens.every((tk) => haystack.includes(tk));
  });
}

export { GUIDE_BASICS, GUIDE_EFFECTS, GUIDE_GLOSSARY, GUIDE_SYNERGIES, GUIDE_TIPS };
