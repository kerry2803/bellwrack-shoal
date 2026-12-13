// HUD panels: turn order strip, selected unit card, exact damage forecast,
// enemy intent list and the turn log that explains every result.
import { HERO_CLASSES, ENEMY_CLASSES } from './unit-classes.js';
import { terrainAt } from './terrain-rules.js';
import { unitAt, inAttackRange, manhattan } from './grid-board.js';
import { forecastAttack } from './damage-forecast.js';
import { intentSummary } from './enemy-intent.js';
import { turnOrder, phaseLabel } from './turn-order.js';
import { selected, enemies, heroes, campaignScore } from './battle-state.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function renderTurnOrder(state) {
  const shortName = { 'Chime Wraith': 'Wraith', 'Bellwrack Mother': 'Mother', 'Lantern Bell': 'Bell' };
  const chips = turnOrder(state.units).map(u => {
    const cls = u.side === 'hero' ? 'chip hero' : (u.objective ? 'chip bell' : 'chip foe');
    const done = u.side === 'hero' && u.acted ? ' done' : '';
    const sel = u.id === state.selectedId ? ' sel' : '';
    const intent = u.intent ? ` ⚠${u.intent.damage}` : '';
    return `<span class="${cls}${done}${sel}" title="${esc(u.name)} — ${esc(u.role)}">${u.icon} ${esc(shortName[u.name] || u.name)} <b>${u.hp}</b>${intent}${u.side === 'hero' && u.acted ? ' ✓' : ''}</span>`;
  }).join('');
  $('turnOrder').innerHTML = chips || '<span class="chip">—</span>';
  $('phaseBanner').textContent = phaseLabel(state);
  $('phaseBanner').className = 'phase ' + (state.phase === 'enemy' ? 'enemy' : 'player');
  $('mapTitle').textContent = state.map.title;
  $('turnCount').textContent = 'Turn ' + state.turn + ' · par ' + state.map.par;
  $('objectiveLine').textContent = '🎯 ' + state.map.objective;
}

function unitCardHtml(state, u) {
  const c = u.side === 'hero' ? HERO_CLASSES[u.kind] : ENEMY_CLASSES[u.kind];
  const t = terrainAt(state.map, u.x, u.y);
  const range = u.rangeMax === 0 ? '—' : (u.rangeMin === u.rangeMax ? u.rangeMin : u.rangeMin + '–' + u.rangeMax);
  return `<div class="unit-head"><span class="unit-icon" style="background:${u.dark}">${u.icon}</span>
    <div><div class="unit-name">${esc(u.name)} <span class="unit-role">${esc(u.role)}</span></div>
    <div class="unit-stats">HP <b>${u.hp}/${u.maxHp}</b> · Move <b>${u.move}</b> · Range <b>${range}</b> · Damage <b>${u.damage || '—'}</b></div></div></div>
    <div class="unit-terrain">${t.icon} Standing on: <b>${esc(t.label)}</b>${u.marked ? ' · ◎ <b>Marked +2</b>' : ''}${u.side === 'hero' && u.acted ? ' · ✓ acted' : ''}</div>
    <p class="unit-blurb">${esc(c.blurb)}</p>` +
    (u.side === 'hero' ? `<div class="ability-line">${c.abilityIcon} <b>${esc(c.ability)}</b> ${u.cooldown > 0 ? `(ready in ${u.cooldown} turn${u.cooldown > 1 ? 's' : ''})` : '(ready)'} — ${esc(c.abilityText)}</div>` : '') +
    (u.intent ? `<div class="intent-line">⚠ <b>Telegraph:</b> hits the marked tile${u.boss ? 's (cross)' : ''} for <b>${u.intent.damage}</b> next enemy phase. Move out, push ${esc(u.name)}, or kill it first.</div>` : '');
}

export function renderPanels(state) {
  const sel = selected(state);
  const hoverUnit = state.hover ? unitAt(state.units, state.hover.x, state.hover.y) : null;
  const focus = hoverUnit || sel;
  $('unitCard').innerHTML = focus ? unitCardHtml(state, focus)
    : '<p class="empty">Select a hero to see its moves, range and ability.</p>';

  // Forecast card: exact numbers before any commitment.
  let fc = '';
  if (state.screen === 'battle' && sel && sel.side === 'hero' && !sel.acted && hoverUnit && hoverUnit.side === 'enemy' && !hoverUnit.objective) {
    if (state.mode === 'ability') {
      fc = `<div class="fc-title">${HERO_CLASSES[sel.kind].abilityIcon} ABILITY — ${esc(HERO_CLASSES[sel.kind].ability)}</div>
        <div class="fc-big">${esc(sel.name)} → ${esc(hoverUnit.name)}</div>
        <p>${esc(HERO_CLASSES[sel.kind].abilityText)}</p><p class="fc-note">Click the highlighted target to commit. Esc cancels.</p>`;
    } else if (inAttackRange(state.map, sel, hoverUnit)) {
      const f = forecastAttack(state.map, state.units, sel, hoverUnit);
      const mods = f.parts.slice(1).map(p => `<span class="mod">${esc(p.label)}</span>`).join(' ') || '<span class="mod">no modifiers</span>';
      fc = `<div class="fc-title">🎯 DAMAGE FORECAST — exact, no dice</div>
        <div class="fc-big">${esc(sel.name)} → ${esc(hoverUnit.name)}: <span class="fc-dmg">${f.damage} DMG</span></div>
        <div class="fc-mods">base ${sel.damage} ${mods}</div>
        <div class="fc-hp">${esc(hoverUnit.name)} HP ${hoverUnit.hp} → <b>${f.hpAfter}</b>${f.kills ? ' <span class="kill">☠ KILL</span>' : ''}</div>
        <div class="fc-counter">${f.counter ? `↩ Counterattack: <b>${f.counter.damage}</b>${f.counter.parts.length > 1 ? ' (' + f.counter.parts.slice(1).map(p => esc(p.label)).join(', ') + ')' : ''} (${esc(sel.name)} HP ${sel.hp} → ${f.counter.hpAfter})` : '↩ No counterattack — outside its range or it dies.'}</div>
        ${sel.kind === 'flaskwright' ? '<div class="fc-note">🧪 Splash: enemies beside the target also take 2.</div>' : ''}
        <p class="fc-note">Click to attack. This number will happen exactly.</p>`;
    } else {
      const d = manhattan(sel, hoverUnit);
      fc = `<div class="fc-title">🎯 OUT OF RANGE</div>
        <div class="fc-big">${esc(hoverUnit.name)} is ${d} tiles away</div>
        <p>${esc(sel.name)} attacks at range ${sel.rangeMin}–${sel.rangeMax}${terrainAt(state.map, sel.x, sel.y).high && sel.rangeMax > 1 ? ' (+1 from the high deck)' : ''}. ${d < sel.rangeMin ? 'Too close — step back.' : 'Move closer, or pick another target.'} Reef walls block ranged shots.</p>`;
    }
  } else if (state.screen === 'battle' && sel && sel.side === 'hero' && !sel.acted) {
    const ready = heroes(state).filter(u => u.hp > 0 && !u.acted).length;
    fc = `<div class="fc-title">${state.mode === 'ability' ? '✨ ABILITY ARMED' : '🧭 YOUR MOVE'}</div>
      <div class="fc-big">${esc(sel.name)} ${sel.moved ? 'has moved — now attack, ability, or Wait' : 'selected'}</div>
      <p>${state.mode === 'ability' ? 'Click a purple-highlighted target. Esc cancels.' :
        'Cyan tiles = movement (kelp costs 2). Orange corners = attack range. Hover an enemy for the exact damage forecast. Red ⚠ tiles = where enemies will strike.'}</p>
      <p class="fc-note">${ready} hero${ready === 1 ? '' : 'es'} still to act. End Turn resolves every telegraph exactly as marked.</p>`;
  } else if (state.screen === 'battle') {
    fc = `<div class="fc-title">⚠ ENEMY TELEGRAPHS</div><p>Every red tile will be hit for the number shown. There is no miss chance to pray for — reposition instead.</p>`;
  }
  $('forecastCard').innerHTML = fc;

  const foes = enemies(state).filter(e => e.hp > 0);
  $('intentList').innerHTML = foes.length
    ? foes.map(e => `<li>${e.icon} <b>${esc(e.name)}</b> HP ${e.hp}/${e.maxHp} — ⚠ hits ${e.boss ? '5 marked tiles (cross)' : 'marked tile'} for <b>${e.intent ? e.intent.damage : '?'}</b>${e.marked ? ' · ◎ marked' : ''}</li>`).join('')
    : '<li class="empty">No enemies remain.</li>';
  $('logList').innerHTML = state.log.map(l => `<li>${esc(l)}</li>`).join('');

  const canAct = state.screen === 'battle' && state.phase === 'player' && sel && sel.side === 'hero' && !sel.acted;
  $('btnAbility').disabled = !canAct || sel.cooldown > 0;
  $('btnAbility').textContent = sel && sel.side === 'hero'
    ? `${HERO_CLASSES[sel.kind].abilityIcon} ${HERO_CLASSES[sel.kind].ability}${sel.cooldown > 0 ? ' (' + sel.cooldown + ')' : ''} [A]` : '✨ Ability [A]';
  $('btnAbility').classList.toggle('armed', state.mode === 'ability');
  $('btnWait').disabled = !canAct;
  $('btnUndo').disabled = !(canAct && sel.moved && sel.preMove);
  $('btnEndTurn').disabled = !(state.screen === 'battle' && state.phase === 'player');
  const readyCount = heroes(state).filter(u => u.hp > 0 && !u.acted).length;
  $('btnEndTurn').textContent = readyCount === 0 && state.screen === 'battle' ? '⚠ End Turn — telegraphs resolve [E]' : `End Turn (${readyCount} to act) [E]`;
  $('btnEndTurn').classList.toggle('pulse', readyCount === 0 && state.screen === 'battle' && state.phase === 'player');
  $('btnSound').textContent = state.sound ? '🔊 Sound on' : '🔇 Sound off';
  $('btnTerrain').textContent = state.showTerrainLabels ? '🏷 Terrain labels on' : '🏷 Terrain labels';
  $('scoreLine').textContent = `Score ${campaignScore(state)} · Kills ${state.kills} · Stars ${Object.values(state.stars).reduce((a, b) => a + b, 0)}/9`;
}
export function renderHud(state) { renderTurnOrder(state); renderPanels(state); }
