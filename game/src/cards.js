// Emberfall Duels — the card pool. Four suits, each with its own colour,
// shape and job, so a hand can be read at a glance:
//   Ember (diamond, orange)  direct damage
//   Tide  (circle,  blue)    block and healing
//   Thorn (triangle, green)  poison and weakening
//   Gale  (square,  violet)  card draw and energy
export const SUITS = {
  ember: { name: 'Ember', glyph: '◆', hue: '#ff7a2f', deep: '#7a2408' },
  tide: { name: 'Tide', glyph: '●', hue: '#39b6ff', deep: '#0a3a5c' },
  thorn: { name: 'Thorn', glyph: '▲', hue: '#57d977', deep: '#14532a' },
  gale: { name: 'Gale', glyph: '■', hue: '#b78bff', deep: '#3b1d6e' },
};

// kind: strike | guard | mend | draw | hex | surge
// power is the headline number printed large on the card face.
export const CARD_POOL = [
  { id: 'cinder-jab', name: 'Cinder Jab', suit: 'ember', cost: 0, kind: 'strike', power: 4, text: 'Deal 4 damage.' },
  { id: 'ember-arc', name: 'Ember Arc', suit: 'ember', cost: 1, kind: 'strike', power: 7, text: 'Deal 7 damage.' },
  { id: 'pyre-lance', name: 'Pyre Lance', suit: 'ember', cost: 2, kind: 'strike', power: 12, text: 'Deal 12 damage.' },
  { id: 'falling-star', name: 'Falling Star', suit: 'ember', cost: 3, kind: 'strike', power: 15, text: 'Deal 15 damage. The table shakes.' },
  { id: 'spark-ward', name: 'Spark Ward', suit: 'ember', cost: 1, kind: 'guard', power: 6, text: 'Gain 6 Block. Deal 2 back.' },
  { id: 'tide-shell', name: 'Tide Shell', suit: 'tide', cost: 1, kind: 'guard', power: 9, text: 'Gain 9 Block.' },
  { id: 'deep-current', name: 'Deep Current', suit: 'tide', cost: 2, kind: 'guard', power: 15, text: 'Gain 15 Block.' },
  { id: 'moonwell', name: 'Moonwell', suit: 'tide', cost: 1, kind: 'mend', power: 6, text: 'Heal 6 life.' },
  { id: 'second-dawn', name: 'Second Dawn', suit: 'tide', cost: 2, kind: 'mend', power: 11, text: 'Heal 11 life.' },
  { id: 'thorn-seed', name: 'Thorn Seed', suit: 'thorn', cost: 1, kind: 'hex', power: 3, text: 'Apply 3 Poison. It ticks each round.' },
  { id: 'briar-curse', name: 'Briar Curse', suit: 'thorn', cost: 1, kind: 'hex', power: 2, text: 'Apply 2 Poison and 2 Weak.' },
  { id: 'venom-bloom', name: 'Venom Bloom', suit: 'thorn', cost: 2, kind: 'hex', power: 6, text: 'Apply 6 Poison.' },
  { id: 'root-snare', name: 'Root Snare', suit: 'thorn', cost: 1, kind: 'guard', power: 5, text: 'Gain 5 Block. Enemy gains 1 Weak.' },
  { id: 'gale-step', name: 'Gale Step', suit: 'gale', cost: 0, kind: 'draw', power: 2, text: 'Draw 2 cards.' },
  { id: 'storm-ledger', name: 'Storm Ledger', suit: 'gale', cost: 1, kind: 'draw', power: 3, text: 'Draw 3 cards.' },
  { id: 'windfall', name: 'Windfall', suit: 'gale', cost: 1, kind: 'surge', power: 2, text: 'Gain 2 Energy. Draw 1.' },
  { id: 'tempest-heart', name: 'Tempest Heart', suit: 'gale', cost: 2, kind: 'surge', power: 3, text: 'Gain 3 Energy.' },
  { id: 'crosswind', name: 'Crosswind Cut', suit: 'gale', cost: 1, kind: 'strike', power: 5, text: 'Deal 5 damage. Draw 1.' },
];

// The Warden fights with its own darker mirror of the pool. Its hand is
// face-up on the table: reading it and countering it is the game.
export const WARDEN_POOL = [
  { id: 'ash-claw', name: 'Ash Claw', suit: 'ember', cost: 1, kind: 'strike', power: 8, text: 'Deal 8 damage.' },
  { id: 'cinder-maul', name: 'Cinder Maul', suit: 'ember', cost: 2, kind: 'strike', power: 13, text: 'Deal 13 damage.' },
  { id: 'grave-tide', name: 'Grave Tide', suit: 'tide', cost: 1, kind: 'guard', power: 8, text: 'Gain 8 Block.' },
  { id: 'dusk-mend', name: 'Dusk Mend', suit: 'tide', cost: 2, kind: 'mend', power: 8, text: 'Heal 8 life.' },
  { id: 'rot-seed', name: 'Rot Seed', suit: 'thorn', cost: 1, kind: 'hex', power: 3, text: 'Apply 3 Poison.' },
  { id: 'hollow-gust', name: 'Hollow Gust', suit: 'gale', cost: 1, kind: 'strike', power: 6, text: 'Deal 6 damage. Draw 1.' },
];

export function buildDeck(rng) {
  const recipe = [
    'cinder-jab', 'cinder-jab', 'ember-arc', 'ember-arc', 'ember-arc',
    'pyre-lance', 'falling-star', 'spark-ward', 'tide-shell', 'tide-shell',
    'deep-current', 'moonwell', 'second-dawn', 'thorn-seed', 'thorn-seed',
    'briar-curse', 'venom-bloom', 'root-snare', 'gale-step', 'gale-step',
    'storm-ledger', 'windfall', 'tempest-heart', 'crosswind', 'crosswind',
  ];
  const byId = Object.fromEntries(CARD_POOL.map((c) => [c.id, c]));
  return shuffle(recipe.map((id, i) => ({ ...byId[id], uid: `p${i}` })), rng);
}

export function buildWardenDeck(rng) {
  const cards = [];
  for (let copy = 0; copy < 4; copy++) {
    for (const card of WARDEN_POOL) cards.push({ ...card, uid: `w${copy}-${card.id}` });
  }
  return shuffle(cards, rng);
}

export function shuffle(list, rng) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// A tiny deterministic RNG so ?seed= screenshots and tests replay exactly.
export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
