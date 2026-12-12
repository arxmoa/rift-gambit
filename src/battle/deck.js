import { getCardById } from '../data/cards.js';

export const HAND_LIMIT = 6;
export const TURN_DRAW_COUNT = 4;

export function createDeckState(cardIds = [], rng) {
  const safeIds = cardIds.length > 0 ? cardIds : ['dash-strike', 'dash-strike', 'phase-guard', 'phase-guard'];
  const instances = safeIds
    .filter((id) => Boolean(getCardById(id)))
    .map((cardId, idx) => ({ uid: `c-${idx + 1}`, cardId }));

  return {
    drawPile: rng ? rng.shuffle(instances) : [...instances],
    hand: [],
    discardPile: [],
    exhaustPile: [],
  };
}

export function drawCards(deck, count, rng) {
  const drawn = [];
  for (let i = 0; i < count; i += 1) {
    if (deck.hand.length >= HAND_LIMIT) break;
    if (deck.drawPile.length === 0) {
      if (deck.discardPile.length === 0) break;
      deck.drawPile = rng ? rng.shuffle(deck.discardPile) : [...deck.discardPile];
      deck.discardPile = [];
    }
    const nextCard = deck.drawPile.pop();
    if (!nextCard) break;
    deck.hand.push(nextCard);
    drawn.push(nextCard);
  }
  return drawn;
}

export function findCardInHand(deck, uid) {
  return deck.hand.find((c) => c.uid === uid) || null;
}

export function removeCardFromHand(deck, uid, exhaust = false) {
  const idx = deck.hand.findIndex((c) => c.uid === uid);
  if (idx < 0) return null;
  const [removed] = deck.hand.splice(idx, 1);
  if (exhaust) deck.exhaustPile.push(removed);
  else deck.discardPile.push(removed);
  return removed;
}

export function discardHand(deck) {
  while (deck.hand.length > 0) {
    deck.discardPile.push(deck.hand.pop());
  }
}

export function pickFirstActionCardUid(deck, energy) {
  for (const inst of deck.hand) {
    const def = getCardById(inst.cardId);
    if (!def || def.cost > energy) continue;
    if (def.exec === 'slingshot' || def.exec === 'aim-shot') {
      return inst.uid;
    }
  }
  return null;
}
