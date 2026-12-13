// Main wiring: input (mouse + keyboard), screen overlays, animation loop.
// Rules live in battle-state.js; this file only translates intent into calls.
import {
  createCampaign, startMap, selected, selectUnit, moveSelectedTo, undoMove,
  attackTarget, armAbility, useAbility, waitSelected, endPlayerTurn,
  heroes, campaignScore, logLine,
} from './battle-state.js';
import { drawBattle, TILE, BOARD_W, BOARD_H } from './battle-renderer.js';
import { renderHud } from './hud-panels.js';
import { unitAt, inAttackRange } from './grid-board.js';
import { MAPS } from './maps-campaign.js';
import { applyShotScene } from './screenshot-scenes.js';
import { ensureAudio, playSound } from './sound-effects.js';

const params = new URLSearchParams(location.search);
const state = createCampaign();
state.showTerrainLabels = false;
state.cursor = { x: 1, y: 6 };
const shot = params.get('shot');
if (shot) applyShotScene(state, shot);

const canvas = document.getElementById('board');
canvas.width = BOARD_W; canvas.height = BOARD_H;
const ctx = canvas.getContext('2d');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let enemyTimer = null;

function fitStage() {
  const s = Math.min(innerWidth / 1280, innerHeight / 800);
  document.getElementById('stage').style.transform = `translate(-50%,-50%) scale(${s})`;
}
addEventListener('resize', fitStage); fitStage();

function starsText(n) { return '★'.repeat(n || 0) + '☆'.repeat(3 - (n || 0)); }
function campaignNodes() {
  return MAPS.map((m, i) => `<div class="node ${state.cleared.includes(i) ? 'cleared' : ''}">
    <div class="node-dot">${state.cleared.includes(i) ? '🏮' : '○'}</div>
    <div><b>${m.title}</b><br><span>${starsText(state.stars[i])} · par ${m.par} turns</span></div></div>`).join('<div class="node-link"></div>');
}
function renderOverlay() {
  const overlay = document.getElementById('overlay');
  const box = document.getElementById('overlayBox');
  let html = '';
  if (state.help) {
    html = `<h2>How to play — Bellwrack Shoal</h2>
      <div class="help-grid">
      <p><b>Goal.</b> Clear 3 maps with Mira, Bram, Sela and Pim. Map 2 also asks you to keep the Lantern Bell standing; map 3 is the Bellwrack Mother.</p>
      <p><b>Telegraphs.</b> Red ⚠ tiles are exactly where each enemy will strike, for the number shown. Move out, push the enemy (its marked tiles move with it), block with a hero, or kill it first. Enemy attacks can hit other enemies.</p>
      <p><b>No dice.</b> Hover an enemy: the forecast damage, modifiers and counterattack are exact. Positioning — kelp cover −2, high deck +1 damage and +1 range, flanking +2, Bram’s Mark +2 — replaces luck.</p>
      <p><b>Turn.</b> Each hero moves (cyan tiles; kelp costs 2) then attacks, uses an ability, or Waits. Undo Move is free before acting. End Turn resolves every telegraph, then enemies reposition and mark new tiles.</p>
      <p><b>Abilities.</b> Mira shoves into water/walls · Bram reels in and Marks · Sela pierces a straight line · Pim splashes and heals.</p>
      <p><b>Keys.</b> Arrows move cursor · Enter select/confirm · Tab next hero · A ability · W wait · U undo · E end turn · P pause · H help.</p></div>
      <button data-action="close-help" class="primary">Back to battle</button>`;
  } else if (state.paused && state.screen === 'battle') {
    html = `<h2>Paused</h2><p>The tide waits. So do the telegraphs.</p>
      <button data-action="resume" class="primary">Resume</button>
      <button data-action="restart-map">Restart map</button>
      <button data-action="title">Title screen</button>`;
  } else if (state.screen === 'title') {
    html = `<div class="kicker">EPISODE ONE</div><h1>Bellwrack Shoal</h1>
      <p class="story">The tide-bells of the floating shoal have gone silent, and rust is eating the lanterns.
      Four keepers — <b>Mira</b> the Tideblade, <b>Bram</b> the Harpooner, <b>Sela</b> the Longlance and <b>Pim</b> the Flaskwright —
      hold the dock against moths, husks and the thing ringing the drowned bell from inside.</p>
      <p class="story"><b>Every enemy attack is telegraphed.</b> Every damage number is forecast exactly.
      If you get hit, the board told you so.</p>
      <div class="campaign">${campaignNodes()}</div>
      <button data-action="play" class="primary big">▶ Play — Map 1: Lantern Dock</button>
      <div class="map-pick">${MAPS.map((m, i) => `<button data-action="map" data-map="${i}">${m.title}</button>`).join('')}</div>
      <button data-action="help">How to play</button>`;
  } else if (state.screen === 'mapclear') {
    html = `<h2>🏮 ${state.map.title} — clear!</h2>
      <p class="big-stars">${starsText(state.stars[state.mapIndex])}</p>
      <p>Cleared in ${state.turn} turns (par ${state.map.par}). The crew rests: +6 HP, fallen keepers return at half strength.</p>
      <div class="campaign">${campaignNodes()}</div>
      <button data-action="next-map" class="primary big">▶ Next: ${MAPS[state.mapIndex + 1].title}</button>
      <button data-action="replay-map">Replay this map</button>`;
  } else if (state.screen === 'victory') {
    html = `<div class="kicker">EPISODE ONE COMPLETE</div><h2>🔔 The bells ring again</h2>
      <p class="story">The Bellwrack Mother cracks, sighs, and tolls one clear note. Lantern by lantern,
      the whole shoal answers — and somewhere below, something older turns over in its sleep. <i>Episode Two is coming.</i></p>
      <div class="campaign">${campaignNodes()}</div>
      <p class="final-score">Final score <b>${campaignScore(state)}</b> · ${state.kills} rust-creatures silenced · ${state.totalTurns} turns · ${state.heroesDown} keeper${state.heroesDown === 1 ? '' : 's'} down</p>
      <button data-action="play-again" class="primary big">▶ Play again</button>
      <button data-action="title">Title screen</button>`;
  } else if (state.screen === 'defeat') {
    html = `<h2>🌑 The shoal goes dark</h2>
      <p class="story">${state.banner === 'THE BELL FELL' ? 'The Lantern Bell shattered, and the kelp chapel went silent.' : 'The crew is down, and rust creeps over the last lantern.'}
      The telegraphs were honest — read the red tiles, shove attackers off line, and try again.</p>
      <button data-action="restart-map" class="primary big">↻ Retry ${state.map.title}</button>
      <button data-action="title">Title screen</button>`;
  }
  overlay.hidden = !html;
  if (html) box.innerHTML = html;
}
function refresh() { renderHud(state); renderOverlay(); }

function afterAction(sound) {
  playSound(sound, state.sound);
  if (state.screen === 'victory') playSound('win', state.sound);
  if (state.screen === 'defeat') playSound('lose', state.sound);
  refresh();
}
function doEndTurn() {
  if (state.screen !== 'battle' || state.phase !== 'player' || enemyTimer) return;
  state.phase = 'enemy'; state.banner = 'ENEMY TURN';
  playSound('bell', state.sound); refresh();
  enemyTimer = setTimeout(() => {
    enemyTimer = null;
    state.phase = 'player'; // endPlayerTurn re-runs the full enemy resolution
    endPlayerTurn(state);
    afterAction(state.screen === 'battle' ? 'turn' : 'bell');
  }, reduced || state.shot ? 30 : 620);
}

function clickTile(x, y) {
  if (state.screen !== 'battle' || state.phase !== 'player' || state.paused || state.help) return;
  ensureAudio(state.sound);
  state.cursor = { x, y }; state.hover = { x, y };
  const sel = selected(state);
  const unit = unitAt(state.units, x, y);
  // Ability targeting first: Pim's Mend Flask targets allies, so a hero
  // click while an ability is armed must heal, not re-select.
  if (sel && sel.side === 'hero' && !sel.acted && state.mode === 'ability') {
    if (useAbility(state, x, y)) afterAction(sel.kind === 'flaskwright' ? 'heal' : 'ability');
    else { logLine(state, '✨ That is not a valid ability target — purple outlines are.'); refresh(); }
    return;
  }
  if (unit && unit.side === 'hero') { selectUnit(state, unit); afterAction('select'); return; }
  if (!sel || sel.side !== 'hero' || sel.acted) { refresh(); return; }
  if (unit && unit.side === 'enemy' && !unit.objective) {
    if (inAttackRange(state.map, sel, unit)) { attackTarget(state, unit); afterAction('attack'); }
    else { logLine(state, `🎯 ${unit.name} is out of ${sel.name}’s range — hover it to see the numbers.`); refresh(); }
    return;
  }
  if (moveSelectedTo(state, x, y)) afterAction('move');
  else refresh();
}
function tileFromEvent(e) {
  const r = canvas.getBoundingClientRect();
  const x = Math.floor((e.clientX - r.left) / r.width * canvas.width / TILE);
  const y = Math.floor((e.clientY - r.top) / r.height * canvas.height / TILE);
  return (x >= 0 && x < 9 && y >= 0 && y < 8) ? { x, y } : null;
}
canvas.addEventListener('mousemove', e => {
  const t = tileFromEvent(e);
  if (t && (!state.hover || t.x !== state.hover.x || t.y !== state.hover.y)) { state.hover = t; renderHud(state); }
});
canvas.addEventListener('click', e => { const t = tileFromEvent(e); if (t) clickTile(t.x, t.y); });

document.getElementById('btnAbility').addEventListener('click', () => { ensureAudio(state.sound); if (armAbility(state)) afterAction('select'); });
document.getElementById('btnWait').addEventListener('click', () => { if (waitSelected(state)) afterAction('select'); });
document.getElementById('btnUndo').addEventListener('click', () => { if (undoMove(state)) afterAction('move'); });
document.getElementById('btnEndTurn').addEventListener('click', doEndTurn);
document.getElementById('btnRestart').addEventListener('click', () => { startMap(state, state.mapIndex, false); afterAction('turn'); });
document.getElementById('btnSound').addEventListener('click', () => { state.sound = !state.sound; ensureAudio(state.sound); refresh(); });
document.getElementById('btnHelp').addEventListener('click', () => { state.help = true; refresh(); });
document.getElementById('btnTerrain').addEventListener('click', () => { state.showTerrainLabels = !state.showTerrainLabels; refresh(); });
document.getElementById('btnPause').addEventListener('click', () => { state.paused = !state.paused; refresh(); });

document.getElementById('overlayBox').addEventListener('click', e => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  ensureAudio(state.sound);
  const a = btn.dataset.action;
  if (a === 'play' || a === 'play-again') { state.cleared = []; state.stars = {}; state.kills = 0; state.totalTurns = 0; state.heroesDown = 0; state.heroHp = {}; startMap(state, 0, false); }
  else if (a === 'map') startMap(state, Number(btn.dataset.map), false);
  else if (a === 'next-map') startMap(state, state.mapIndex + 1, true);
  else if (a === 'replay-map' || a === 'restart-map') { state.paused = false; startMap(state, state.mapIndex, false); }
  else if (a === 'title') { state.paused = false; state.screen = 'title'; }
  else if (a === 'help') state.help = true;
  else if (a === 'close-help') state.help = false;
  else if (a === 'resume') state.paused = false;
  afterAction('turn');
});

addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'h') { state.help = !state.help; refresh(); return; }
  if (k === 'p' || k === 'escape') {
    if (state.help) state.help = false;
    else if (state.mode === 'ability') state.mode = 'move';
    else state.paused = !state.paused;
    refresh(); return;
  }
  if (state.screen !== 'battle' || state.paused || state.help) return;
  const cur = state.cursor || { x: 0, y: 0 };
  if (k.startsWith('arrow')) {
    e.preventDefault();
    const d = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k];
    state.cursor = { x: Math.min(8, Math.max(0, cur.x + d[0])), y: Math.min(7, Math.max(0, cur.y + d[1])) };
    state.hover = state.cursor; renderHud(state);
  } else if (k === 'enter' || k === ' ') { e.preventDefault(); clickTile(cur.x, cur.y); }
  else if (k === 'tab') {
    e.preventDefault();
    const ready = heroes(state).filter(u => u.hp > 0 && !u.acted);
    if (ready.length) {
      const i = ready.findIndex(u => u.id === state.selectedId);
      selectUnit(state, ready[(i + 1) % ready.length]);
      state.cursor = { x: selected(state).x, y: selected(state).y };
      afterAction('select');
    }
  }
  else if (k === 'a') { if (armAbility(state)) afterAction('select'); }
  else if (k === 'w') { if (waitSelected(state)) afterAction('select'); }
  else if (k === 'u') { if (undoMove(state)) afterAction('move'); }
  else if (k === 'e') doEndTurn();
});

let last = performance.now();
function loop(now) {
  const dt = Math.min(50, now - last); last = now;
  for (const f of state.fx) f.t += dt / 1100;
  state.fx = state.fx.filter(f => f.t < 1);
  drawBattle(ctx, state, state.shot ? 1200 : now, reduced || !!state.shot);
  requestAnimationFrame(loop);
}
refresh();
requestAnimationFrame(loop);
// Headless playtest / autotest hook (also handy for curious players).
window.__bellwrack = { state, clickTile, doEndTurn, startMap, refresh };
