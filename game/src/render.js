// Emberfall Duels — rendering. The whole table is redrawn from state
// after every action; cards are DOM so text stays crisp at any size.
import { SUITS } from './cards.js';
import { scoreLine, wardenIntent } from './state.js';

const KIND_LABEL = {
  strike: 'STRIKE', guard: 'GUARD', mend: 'MEND',
  hex: 'HEX', draw: 'DRAW', surge: 'SURGE',
};

export function cardHtml(card, index, options = {}) {
  const suit = SUITS[card.suit];
  const classes = ['card'];
  if (options.small) classes.push('small');
  if (options.selected) classes.push('selected');
  if (options.unaffordable) classes.push('unaffordable');
  const key = options.keyHint ? `<span class="key">${index + 1}</span>` : '';
  return `<article class="${classes.join(' ')}" data-index="${index}" ` +
    `style="--hue:${suit.hue};--deep:${suit.deep};--i:${index}" ` +
    `title="${card.name} — ${card.text}">` +
    `<span class="cost">${card.cost}</span><span class="suit">${suit.glyph}</span>` +
    `<div class="art">${suit.glyph}</div>` +
    `<div class="name">${card.name}</div>` +
    `<div class="power">${card.power} <small style="font-size:14px">${KIND_LABEL[card.kind]}</small></div>` +
    `<div class="text">${card.text}</div>${key}</article>`;
}

function badges(who, extra = '') {
  const parts = [extra];
  if (who.block > 0) parts.push(`<span class="badge block">🛡 Block ${who.block}</span>`);
  if (who.poison > 0) parts.push(`<span class="badge poison">☠ Poison ${who.poison}</span>`);
  if (who.weak > 0) parts.push(`<span class="badge weak">Weak ${who.weak}</span>`);
  return `<div class="badges">${parts.join('')}</div>`;
}

function fighterHead(state, side) {
  const who = side === 'warden' ? state.warden : state.player;
  const isWarden = side === 'warden';
  const name = isWarden ? '♜ The Ash Warden' : '♞ You, Lantern-Bearer';
  const pct = Math.round((who.hp / who.maxHp) * 100);
  const intent = isWarden && state.screen === 'play' ? wardenIntent(state) : null;
  const intentBadge = intent
    ? `<span class="badge">Intent: ${intent.name} ${intent.power}</span>` : '';
  const energyBadge = !isWarden
    ? `<span class="badge energy">⚡ Energy ${state.energy}/${state.maxEnergy}</span>` : '';
  return `<div class="zone-head">
    <div class="portrait ${isWarden ? '' : 'you'}">${isWarden ? '♜' : '♞'}</div>
    <div><div class="fighter-name">${name}</div>
    <div class="life">♥ ${who.hp}<small> / ${who.maxHp} life</small></div></div>
    <div class="hpbar"><div class="hpfill ${isWarden ? '' : 'you'}" style="width:${pct}%"></div></div>
    ${badges(who, intentBadge + energyBadge)}
  </div>`;
}

export function renderTable(state, els) {
  els.scorebar.innerHTML =
    `<span class="title">◆ EMBERFALL DUELS</span>` +
    `<span class="score">${scoreLine(state)} · Deck ${state.deck.length} · Discard ${state.discard.length}</span>`;
  els.warden.innerHTML = fighterHead(state, 'warden') +
    `<div class="hand warden">${state.wardenHand.map((c, i) => cardHtml(c, i, { small: true })).join('')}</div>`;
  els.player.innerHTML = fighterHead(state, 'player') +
    `<div class="hand">${state.hand.map((c, i) => cardHtml(c, i, {
      keyHint: true,
      selected: i === state.selected,
      unaffordable: c.cost > state.energy,
    })).join('')}</div>` +
    `<div class="hint">Click a card or press 1–${state.hand.length} to play it · ` +
    `chain the same suit for Resonance +2 · E ends your turn · R restarts</div>`;
  els.banner.textContent = state.banner;
  els.log.innerHTML = state.log.slice(0, 4).map((line) => `<div>${line}</div>`).join('');
  renderOverlay(state, els.overlay);
}

function renderOverlay(state, overlay) {
  if (state.screen === 'play') {
    overlay.className = '';
    overlay.innerHTML = '';
    return;
  }
  overlay.className = 'show';
  if (state.screen === 'title') {
    overlay.innerHTML = `<div class="panel">
      <h1>EMBERFALL<br>DUELS</h1>
      <div class="suits"><span style="color:#ff7a2f">◆</span><span style="color:#39b6ff">●</span><span style="color:#57d977">▲</span><span style="color:#b78bff">■</span></div>
      <h2>Outplay the Ash Warden across one candle-lit table.</h2>
      <p>Its hand lies face-up — read the Intent, guard the maul, poison through the shell.
      Chain one suit after another for <b>Resonance +2</b>. First to fall loses the lantern.</p>
      <button id="start-btn" type="button">Begin the Duel</button>
      <p style="margin-top:12px;font-size:16px">Mouse or keys 1–5 play a card · E ends turn</p>
    </div>`;
  } else if (state.screen === 'win') {
    overlay.innerHTML = `<div class="panel">
      <h1 style="color:#ffd75e">VICTORY</h1>
      <h2>The Ash Warden scatters into embers. The lantern is yours.</h2>
      <p>You stand at ♥ ${state.player.hp} life after ${state.round} rounds.</p>
      <div class="final-score">${scoreLine(state)}</div>
      <button id="start-btn" type="button">Duel Again (R)</button>
    </div>`;
  } else {
    overlay.innerHTML = `<div class="panel">
      <h1 style="color:#ff8a7a">DEFEAT</h1>
      <h2>Your lantern gutters out. The Warden keeps the table… this time.</h2>
      <p>The Warden still stands at ♥ ${state.warden.hp} life after ${state.round} rounds.</p>
      <div class="final-score">${scoreLine(state)}</div>
      <button id="start-btn" type="button">Try Again (R)</button>
    </div>`;
  }
}

export function floatText(els, text, xPct, color) {
  const el = document.createElement('div');
  el.className = 'floater';
  el.textContent = text;
  el.style.left = `${xPct}%`;
  el.style.top = '38%';
  if (color) el.style.color = color;
  els.floaters.appendChild(el);
  setTimeout(() => el.remove(), 1150);
}
