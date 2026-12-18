// Emberfall Duels — the duel engine. Pure state transitions, no DOM:
// main.js renders whatever this returns, and the tests drive it directly.
import { buildDeck, buildWardenDeck, makeRng, shuffle } from './cards.js';

export const PLAYER_MAX_HP = 32;
export const WARDEN_MAX_HP = 74;

export function newDuel(seed = 7) {
  const rng = makeRng(seed);
  const state = {
    seed, rng,
    screen: 'title', // title | play | win | loss
    round: 1,
    player: { hp: PLAYER_MAX_HP, maxHp: PLAYER_MAX_HP, block: 0, poison: 0, weak: 0 },
    warden: { hp: WARDEN_MAX_HP, maxHp: WARDEN_MAX_HP, block: 0, poison: 0, weak: 0 },
    energy: 3, maxEnergy: 3,
    deck: buildDeck(rng), hand: [], discard: [],
    wardenDeck: buildWardenDeck(rng), wardenHand: [], wardenDiscard: [],
    lastSuit: null, resonance: 0, cardsPlayed: 0, damageDealt: 0,
    selected: 0, busy: false,
    log: ['The Ash Warden shuffles a deck of cinders. Your move.'],
    banner: '',
  };
  drawCards(state, 5);
  drawWardenCards(state, 4);
  return state;
}

export function startDuel(state) {
  state.screen = 'play';
  state.banner = 'Round 1 — play cards, then End Turn (E)';
  return state;
}

function drawCards(state, count) {
  for (let i = 0; i < count; i++) {
    if (state.deck.length === 0) {
      state.deck = shuffle(state.discard, state.rng);
      state.discard = [];
    }
    if (state.deck.length === 0 || state.hand.length >= 8) return;
    state.hand.push(state.deck.pop());
  }
}

function drawWardenCards(state, count) {
  for (let i = 0; i < count; i++) {
    if (state.wardenDeck.length === 0) {
      state.wardenDeck = shuffle(state.wardenDiscard, state.rng);
      state.wardenDiscard = [];
    }
    if (state.wardenDeck.length === 0 || state.wardenHand.length >= 6) return;
    state.wardenHand.push(state.wardenDeck.pop());
  }
}

// Damage passes through Block first; Weak shaves a quarter off strikes.
export function dealDamage(target, raw, attackerWeak = 0) {
  const amount = Math.max(0, Math.floor(raw * (attackerWeak > 0 ? 0.75 : 1)));
  const blocked = Math.min(target.block, amount);
  target.block -= blocked;
  const through = amount - blocked;
  target.hp = Math.max(0, target.hp - through);
  return { amount, blocked, through };
}

function applyCard(state, card, side) {
  const me = side === 'player' ? state.player : state.warden;
  const foe = side === 'player' ? state.warden : state.player;
  const notes = [];
  // Resonance: chaining the same suit as your previous card adds +2 power.
  let power = card.power;
  if (side === 'player') {
    if (state.lastSuit === card.suit) {
      power += 2;
      state.resonance += 1;
      notes.push('Resonance +2');
    }
    state.lastSuit = card.suit;
  }
  if (card.kind === 'strike') {
    const hit = dealDamage(foe, power, me.weak);
    if (side === 'player') state.damageDealt += hit.through;
    notes.push(`deals ${hit.through}${hit.blocked ? ` (${hit.blocked} blocked)` : ''}`);
    if (card.id === 'crosswind' || card.id === 'hollow-gust') {
      if (side === 'player') drawCards(state, 1); else drawWardenCards(state, 1);
      notes.push('draws 1');
    }
  } else if (card.kind === 'guard') {
    me.block += power;
    notes.push(`gains ${power} Block`);
    if (card.id === 'spark-ward') {
      const hit = dealDamage(foe, 2, 0);
      notes.push(`sparks back for ${hit.through}`);
    }
    if (card.id === 'root-snare') { foe.weak += 1; notes.push('foe Weakened'); }
  } else if (card.kind === 'mend') {
    const healed = Math.min(me.maxHp - me.hp, power);
    me.hp += healed;
    notes.push(`heals ${healed}`);
  } else if (card.kind === 'hex') {
    foe.poison += power;
    notes.push(`applies ${power} Poison`);
    if (card.id === 'briar-curse') { foe.weak += 2; notes.push('and 2 Weak'); }
  } else if (card.kind === 'draw') {
    if (side === 'player') drawCards(state, power); else drawWardenCards(state, power);
    notes.push(`draws ${power}`);
  } else if (card.kind === 'surge') {
    if (side === 'player') state.energy += power;
    notes.push(`gains ${power} Energy`);
    if (card.id === 'windfall') { drawCards(state, 1); notes.push('draws 1'); }
  }
  return notes.join(', ');
}

export function playCard(state, index) {
  if (state.screen !== 'play' || state.busy) return null;
  const card = state.hand[index];
  if (!card || card.cost > state.energy) return null;
  state.energy -= card.cost;
  state.hand.splice(index, 1);
  state.discard.push(card);
  state.cardsPlayed += 1;
  const note = applyCard(state, card, 'player');
  state.log.unshift(`You play ${card.name} — ${note}.`);
  state.selected = Math.min(state.selected, Math.max(0, state.hand.length - 1));
  checkEnd(state);
  return card;
}

// The Warden reads the table: it guards when hurt, mends when low,
// poisons early, and otherwise hits as hard as its hand allows.
export function wardenIntent(state) {
  const hand = [...state.wardenHand];
  const pick = (kind) => hand.filter((c) => c.kind === kind)
    .sort((a, b) => b.power - a.power)[0];
  if (state.warden.hp <= 12 && pick('mend')) return pick('mend');
  if (state.player.block >= 10 && pick('hex')) return pick('hex');
  if (state.warden.hp <= 20 && state.warden.block === 0 && pick('guard')) return pick('guard');
  return pick('strike') || pick('hex') || pick('guard') || pick('mend') || hand[0] || null;
}

export function wardenTurn(state) {
  const played = [];
  const moves = state.round >= 3 ? 3 : 2; // the Warden quickens as the duel deepens
  for (let step = 0; step < moves; step++) {
    if (state.screen !== 'play') break;
    const card = wardenIntent(state);
    if (!card) break;
    state.wardenHand = state.wardenHand.filter((c) => c.uid !== card.uid);
    state.wardenDiscard.push(card);
    const note = applyCard(state, card, 'warden');
    state.log.unshift(`Warden plays ${card.name} — ${note}.`);
    played.push(card);
    checkEnd(state);
  }
  drawWardenCards(state, 2);
  return played;
}

function tickPoison(state, who, label) {
  if (who.poison <= 0) return;
  const tick = who.poison;
  who.hp = Math.max(0, who.hp - tick);
  who.poison = Math.max(0, who.poison - 1);
  state.log.unshift(`${label} takes ${tick} Poison damage.`);
}

export function endTurn(state) {
  if (state.screen !== 'play' || state.busy) return state;
  tickPoison(state, state.warden, 'The Warden');
  checkEnd(state);
  if (state.screen === 'play') wardenTurn(state);
  tickPoison(state, state.player, 'You');
  checkEnd(state);
  if (state.screen !== 'play') return state;
  state.round += 1;
  state.maxEnergy = Math.min(5, 2 + state.round);
  state.energy = state.maxEnergy;
  state.player.block = 0;
  state.warden.block = 0;
  if (state.player.weak > 0) state.player.weak -= 1;
  if (state.warden.weak > 0) state.warden.weak -= 1;
  state.lastSuit = null;
  drawCards(state, 5 - Math.min(2, state.hand.length));
  state.banner = `Round ${state.round} — ${state.energy} Energy`;
  state.log = state.log.slice(0, 6);
  return state;
}

export function checkEnd(state) {
  if (state.warden.hp <= 0) {
    state.screen = 'win';
    state.banner = 'The Warden scatters into ash.';
  } else if (state.player.hp <= 0) {
    state.screen = 'loss';
    state.banner = 'Your lantern gutters out.';
  }
  return state.screen;
}

export function scoreLine(state) {
  return `Round ${state.round} · Cards played ${state.cardsPlayed} · ` +
    `Damage dealt ${state.damageDealt} · Resonance ×${state.resonance}`;
}
