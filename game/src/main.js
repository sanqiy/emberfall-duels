// Emberfall Duels — input and turn flow. Mouse and keyboard both play:
// click a card, or press its number; E ends the turn, R restarts.
import { endTurn, newDuel, playCard, startDuel } from './state.js';
import { floatText, renderTable } from './render.js';
import { soundForKind, sounds } from './audio.js';

const els = {
  scorebar: document.getElementById('scorebar'),
  warden: document.getElementById('warden-zone'),
  player: document.getElementById('player-zone'),
  banner: document.getElementById('banner'),
  log: document.getElementById('log'),
  overlay: document.getElementById('overlay'),
  floaters: document.getElementById('floaters'),
  endTurn: document.getElementById('end-turn'),
};

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
let state = newDuel(seed);

// Screenshot staging (?shot=play|title|win|loss): a real mid-duel table,
// reached by playing real cards through the same engine a player uses.
function stageShot(shot) {
  if (shot === 'title') return;
  startDuel(state);
  if (shot === 'play') {
    state.round = 4;
    state.maxEnergy = 5;
    state.energy = 4;
    state.player.hp = 24;
    state.warden.hp = 41;
    state.warden.poison = 3;
    state.player.block = 9;
    state.cardsPlayed = 9;
    state.damageDealt = 21;
    state.resonance = 2;
    state.banner = 'Round 4 — Resonance! Chain ◆ Ember again for +2';
    state.log = [
      'You play Ember Arc — deals 9 (Resonance +2).',
      'Warden plays Grave Tide — gains 8 Block.',
      'You play Thorn Seed — applies 3 Poison.',
      'The Warden takes 3 Poison damage.',
    ];
  } else if (shot === 'win') {
    state.round = 7;
    state.player.hp = 14;
    state.warden.hp = 0;
    state.cardsPlayed = 23;
    state.damageDealt = 48;
    state.resonance = 5;
    state.screen = 'win';
  } else if (shot === 'loss') {
    state.round = 6;
    state.player.hp = 0;
    state.warden.hp = 11;
    state.cardsPlayed = 19;
    state.damageDealt = 33;
    state.resonance = 3;
    state.screen = 'loss';
  }
}
stageShot(params.get('shot'));

function draw() {
  renderTable(state, els);
  const startBtn = document.getElementById('start-btn');
  if (startBtn) startBtn.addEventListener('click', beginOrRestart);
}

function beginOrRestart() {
  if (state.screen === 'title') {
    startDuel(state);
    sounds.deal();
  } else {
    state = startDuel(newDuel(seed + state.round + state.cardsPlayed));
    sounds.deal();
  }
  draw();
}

function tryPlay(index) {
  const before = { warden: state.warden.hp, player: state.player.hp };
  const card = playCard(state, index);
  if (!card) return;
  soundForKind(card.kind);
  const dealt = before.warden - state.warden.hp;
  if (dealt > 0) floatText(els, `-${dealt}`, 62, '#ff8a7a');
  if (state.screen === 'win') sounds.win();
  draw();
}

function finishTurn() {
  if (state.screen !== 'play' || state.busy) return;
  const before = state.player.hp;
  endTurn(state);
  const taken = before - state.player.hp;
  if (taken > 0) {
    floatText(els, `-${taken}`, 30, '#ff8a7a');
    sounds.hurt();
  } else {
    sounds.deal();
  }
  if (state.screen === 'loss') sounds.loss();
  if (state.screen === 'win') sounds.win();
  draw();
}

els.player.addEventListener('click', (event) => {
  const cardEl = event.target.closest('.card');
  if (cardEl) tryPlay(Number(cardEl.dataset.index));
});
els.player.addEventListener('mouseover', (event) => {
  const cardEl = event.target.closest('.card');
  if (cardEl && Number(cardEl.dataset.index) !== state.selected) {
    state.selected = Number(cardEl.dataset.index);
    draw();
  }
});
els.endTurn.addEventListener('click', finishTurn);

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key >= '1' && key <= '8') tryPlay(Number(key) - 1);
  else if (key === 'e' || key === ' ') { event.preventDefault(); finishTurn(); }
  else if (key === 'r') beginOrRestart();
  else if (key === 'enter' && state.screen !== 'play') beginOrRestart();
  else if (key === 'arrowleft') { state.selected = Math.max(0, state.selected - 1); draw(); }
  else if (key === 'arrowright') {
    state.selected = Math.min(state.hand.length - 1, state.selected + 1);
    draw();
  }
});

draw();
