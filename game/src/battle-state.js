// Battle state: one deterministic rules engine, no DOM. The renderer draws
// it, the HUD reads it, the autotest drives it headlessly in Node.
import { MAPS } from './maps-campaign.js';
import { HERO_CLASSES, ENEMY_CLASSES } from './unit-classes.js';
import { terrainAt } from './terrain-rules.js';
import { reachableTiles, inAttackRange, manhattan, unitAt, inGrid } from './grid-board.js';
import { forecastAttack, forecastText } from './damage-forecast.js';
import { planIntent, intentTiles, nearestTarget } from './enemy-intent.js';
import { lineTiles, splashTiles, abilityTargetTiles } from './ability-combos.js';

let nextId = 1;
function makeUnit(kind, side, x, y) {
  const c = side === 'hero' ? HERO_CLASSES[kind] : ENEMY_CLASSES[kind];
  return {
    id: side[0] + (nextId++), kind, side, x, y,
    name: c.name, role: c.role, icon: c.icon, color: c.color, dark: c.dark,
    hp: c.hp, maxHp: c.hp, move: c.move, rangeMin: c.rangeMin, rangeMax: c.rangeMax,
    damage: c.damage, speed: c.speed, fly: !!c.fly, boss: !!c.boss,
    objective: !!c.objective, pushOnHit: !!c.pushOnHit,
    acted: false, moved: false, preMove: null, cooldown: 0, marked: false, intent: null,
  };
}

export function createCampaign() {
  nextId = 1;
  const state = {
    screen: 'title', mapIndex: 0, map: MAPS[0], units: [], turn: 1, phase: 'player',
    selectedId: null, mode: 'move', hover: null, log: [], fx: [], banner: '',
    cleared: [], stars: {}, totalTurns: 0, kills: 0, heroesDown: 0, heroHp: {},
    sound: true, paused: false, help: false, shot: null, lastForecast: null,
  };
  startMap(state, 0, false);
  state.screen = 'title';
  return state;
}

export function startMap(state, index, keepProgress = true) {
  state.mapIndex = index;
  state.map = MAPS[index];
  state.units = [
    ...state.map.heroes.map(([k, x, y]) => makeUnit(k, 'hero', x, y)),
    ...state.map.enemies.map(([k, x, y]) => makeUnit(k, 'enemy', x, y)),
  ];
  if (keepProgress) {
    for (const h of state.units.filter(u => u.side === 'hero')) {
      const saved = state.heroHp[h.kind];
      if (saved !== undefined) h.hp = Math.max(Math.ceil(h.maxHp / 2), Math.min(h.maxHp, saved + 6));
    }
  }
  state.turn = 1; state.phase = 'player'; state.screen = 'battle';
  state.selectedId = state.units.find(u => u.side === 'hero').id;
  state.mode = 'move'; state.hover = null; state.fx = []; state.banner = 'PLAYER TURN';
  state.log = [`${state.map.title} — ${state.map.objective}`,
    'Red ⚠ tiles are telegraphed enemy attacks. Move out, push the attacker, or kill it first.'];
  for (const e of enemies(state)) planIntent(state.units, e);
  return state;
}

export const heroes = s => s.units.filter(u => u.side === 'hero');
export const enemies = s => s.units.filter(u => u.side === 'enemy' && !u.objective);
export const selected = s => s.units.find(u => u.id === s.selectedId && u.hp > 0) || null;
export function logLine(state, text) { state.log.unshift(text); state.log = state.log.slice(0, 9); }
function fx(state, kind, x, y, text, color) { state.fx.push({ kind, x, y, text, color, t: 0 }); }

export function checkEnd(state) {
  if (state.screen !== 'battle') return state.screen;
  const bell = state.units.find(u => u.objective);
  if (bell && bell.hp <= 0) { state.screen = 'defeat'; state.banner = 'THE BELL FELL'; logLine(state, '💥 The Lantern Bell shattered. The shoal goes dark.'); return state.screen; }
  if (heroes(state).every(u => u.hp <= 0)) { state.screen = 'defeat'; state.banner = 'CREW DOWN'; logLine(state, '💥 The whole crew is down. The rust keeps the shoal — this time.'); return state.screen; }
  if (enemies(state).every(u => u.hp <= 0)) {
    state.totalTurns += state.turn;
    const standing = heroes(state).filter(u => u.hp > 0).length;
    const stars = 1 + (state.turn <= state.map.par ? 1 : 0) + (standing === 4 ? 1 : 0);
    state.stars[state.mapIndex] = Math.max(state.stars[state.mapIndex] || 0, stars);
    if (!state.cleared.includes(state.mapIndex)) state.cleared.push(state.mapIndex);
    for (const h of heroes(state)) state.heroHp[h.kind] = h.hp;
    state.screen = state.mapIndex >= MAPS.length - 1 ? 'victory' : 'mapclear';
    state.banner = state.screen === 'victory' ? 'THE BELLS RING AGAIN' : 'MAP CLEAR';
    logLine(state, `🏆 ${state.map.title} clear in ${state.turn} turns — ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}`);
  }
  return state.screen;
}

export function applyDamage(state, unit, amount, sourceLabel) {
  if (unit.hp <= 0 || amount <= 0) return 0;
  unit.hp = Math.max(0, unit.hp - amount);
  fx(state, 'damage', unit.x, unit.y, '-' + amount, unit.side === 'hero' ? '#fca5a5' : '#fde68a');
  if (unit.hp <= 0) {
    unit.intent = null;
    if (unit.side === 'enemy' && !unit.objective) state.kills++;
    if (unit.side === 'hero') state.heroesDown++;
    logLine(state, `💀 ${unit.name} is down (${sourceLabel}).`);
    if (state.selectedId === unit.id) state.selectedId = (heroes(state).find(u => u.hp > 0 && !u.acted) || heroes(state).find(u => u.hp > 0) || {}).id || null;
  }
  return amount;
}

// Push/pull one tile with hazard, wall-slam and body-block consequences.
export function shoveUnit(state, unit, dx, dy, sourceLabel) {
  const nx = unit.x + dx, ny = unit.y + dy;
  const t = inGrid(nx, ny) ? terrainAt(state.map, nx, ny) : null;
  if (!t || t.wall) { logLine(state, `🧱 ${unit.name} slams into reef rock: +3 damage.`); applyDamage(state, unit, 3, sourceLabel + ' wall slam'); return 'wall'; }
  const occ = unitAt(state.units, nx, ny);
  if (occ) { logLine(state, `💥 ${unit.name} crashes into ${occ.name}: both take 2.`); applyDamage(state, unit, 2, sourceLabel + ' crash'); applyDamage(state, occ, 2, sourceLabel + ' crash'); return 'blocked'; }
  unit.x = nx; unit.y = ny;
  if (t.hazard && !unit.fly) { logLine(state, `🌊 ${unit.name} is shoved into the water: +${t.hazard} hazard damage.`); applyDamage(state, unit, t.hazard, 'water hazard'); return 'hazard'; }
  logLine(state, `↪ ${unit.name} is shoved to a new tile — its telegraph moved with it.`);
  return 'moved';
}

export function selectUnit(state, unit) {
  if (!unit || unit.hp <= 0) return false;
  state.selectedId = unit.id; state.mode = 'move';
  return true;
}
export function movementTiles(state, unit) {
  if (!unit || unit.acted || unit.moved || state.phase !== 'player') return [];
  return reachableTiles(state.map, state.units, unit).tiles;
}
export function moveSelectedTo(state, tx, ty) {
  const unit = selected(state);
  if (!unit || unit.side !== 'hero' || unit.acted || unit.moved) return false;
  if (!movementTiles(state, unit).some(t => t.x === tx && t.y === ty)) return false;
  unit.preMove = { x: unit.x, y: unit.y };
  unit.x = tx; unit.y = ty; unit.moved = true;
  fx(state, 'move', tx, ty, '', '#67e8f9');
  logLine(state, `👣 ${unit.name} moves to ${terrainAt(state.map, tx, ty).label.split(' ')[0]} ground. Attack, use an ability, or Wait. (Undo Move is free until then.)`);
  return true;
}
export function undoMove(state) {
  const unit = selected(state);
  if (!unit || !unit.moved || unit.acted || !unit.preMove) return false;
  unit.x = unit.preMove.x; unit.y = unit.preMove.y; unit.moved = false; unit.preMove = null;
  logLine(state, `↩ ${unit.name} steps back. No harm done.`);
  return true;
}
function finishAction(state, unit) {
  unit.acted = true; unit.moved = true; unit.preMove = null; state.mode = 'move';
  const next = heroes(state).find(u => u.hp > 0 && !u.acted);
  if (next) state.selectedId = next.id;
  checkEnd(state);
}
export function waitSelected(state) {
  const unit = selected(state);
  if (!unit || unit.side !== 'hero' || unit.acted) return false;
  logLine(state, `⏸ ${unit.name} waits, watching the telegraphs.`);
  finishAction(state, unit);
  return true;
}

export function attackTargets(state, unit) {
  if (!unit || unit.acted || state.phase !== 'player') return [];
  return enemies(state).filter(e => e.hp > 0 && inAttackRange(state.map, unit, e));
}
export function attackTarget(state, defender) {
  const attacker = selected(state);
  if (!attacker || attacker.side !== 'hero' || attacker.acted || !defender || defender.hp <= 0) return null;
  if (!inAttackRange(state.map, attacker, defender)) return null;
  const f = forecastAttack(state.map, state.units, attacker, defender);
  state.lastForecast = f;
  logLine(state, '🎯 ' + forecastText(attacker, defender, f) + ' — exactly as forecast, no dice.');
  fx(state, 'shot', defender.x, defender.y, '', attacker.color);
  const wasMarked = defender.marked;
  applyDamage(state, defender, f.damage, attacker.name);
  if (wasMarked) defender.marked = false;
  if (attacker.kind === 'flaskwright') {
    for (const t of splashTiles(defender.x, defender.y).slice(1)) {
      const other = unitAt(state.units, t.x, t.y);
      if (other && other.side === 'enemy' && !other.objective && other.hp > 0) {
        logLine(state, `🧪 Flask splash catches ${other.name} for 2.`);
        applyDamage(state, other, 2, 'flask splash');
      }
    }
  }
  if (f.counter && defender.hp > 0) {
    logLine(state, `↩ ${defender.name} counters ${attacker.name} for ${f.counter.damage} (forecast said so).`);
    applyDamage(state, attacker, f.counter.damage, defender.name + ' counter');
  }
  finishAction(state, attacker);
  return f;
}

export function armAbility(state) {
  const unit = selected(state);
  if (!unit || unit.side !== 'hero' || unit.acted || unit.cooldown > 0) return false;
  state.mode = state.mode === 'ability' ? 'move' : 'ability';
  return true;
}
export function useAbility(state, tx, ty) {
  const unit = selected(state);
  if (!unit || unit.side !== 'hero' || unit.acted || unit.cooldown > 0) return false;
  if (!abilityTargetTiles(state.map, state.units, unit).some(t => t.x === tx && t.y === ty)) return false;
  const target = unitAt(state.units, tx, ty);
  if (unit.kind === 'tideblade' && target) {
    logLine(state, `🌊 Mira's Tide Shove hits ${target.name} for 2 and pushes it.`);
    applyDamage(state, target, 2, 'Tide Shove');
    if (target.hp > 0) shoveUnit(state, target, Math.sign(target.x - unit.x), Math.sign(target.y - unit.y), 'Tide Shove');
  } else if (unit.kind === 'harpooner' && target) {
    logLine(state, `🪝 Bram reels ${target.name} in for 3 and Marks it (+2 next hit).`);
    applyDamage(state, target, 3, 'Reel In');
    if (target.hp > 0) { target.marked = true; shoveUnit(state, target, Math.sign(unit.x - target.x), Math.sign(unit.y - target.y), 'Reel In'); }
  } else if (unit.kind === 'longlance') {
    const tiles = lineTiles(unit, tx, ty, 3);
    const hits = tiles.map(t => unitAt(state.units, t.x, t.y)).filter(u => u && u.side === 'enemy' && !u.objective && u.hp > 0);
    if (!hits.length) { logLine(state, '➶ Sela’s line finds no enemy — pick a line with a target in it.'); return false; }
    logLine(state, `➶ Sela's Piercing Line spears ${hits.map(h => h.name).join(' and ')} for 5 each.`);
    for (const h of hits) applyDamage(state, h, 5, 'Piercing Line');
  } else if (unit.kind === 'flaskwright' && target) {
    const healed = Math.min(8, target.maxHp - target.hp);
    target.hp += healed;
    fx(state, 'heal', target.x, target.y, '+' + healed, '#86efac');
    logLine(state, `✚ Pim's Mend Flask restores ${healed} HP to ${target.name} (${target.hp}/${target.maxHp}).`);
  } else return false;
  unit.cooldown = HERO_CLASSES[unit.kind].cooldown;
  finishAction(state, unit);
  return true;
}

// Enemy phase: telegraphs resolve first (exactly as marked), then each
// enemy repositions toward its target and telegraphs again.
export function executeIntent(state, enemy) {
  const tiles = intentTiles(enemy);
  if (!tiles.length || !enemy.intent) return [];
  const victims = [];
  for (const t of tiles) {
    const victim = unitAt(state.units, t.x, t.y);
    if (victim && victim.id !== enemy.id && victim.hp > 0) victims.push(victim);
  }
  if (!victims.length) {
    logLine(state, `🔔 ${enemy.name} strikes the marked tile — empty. The telegraph was honest; you stepped out.`);
    fx(state, 'miss', tiles[0].x, tiles[0].y, 'MISS', '#94a3b8');
  }
  for (const victim of victims) {
    const friendly = victim.side === 'enemy';
    logLine(state, `⚠ ${enemy.name}'s telegraphed attack hits ${victim.name} for ${enemy.intent.damage}${friendly ? ' — friendly fire! You redirected it.' : '.'}`);
    applyDamage(state, victim, enemy.intent.damage, enemy.name + ' telegraph');
    if (enemy.pushOnHit && victim.hp > 0) shoveUnit(state, victim, Math.sign(victim.x - enemy.x), Math.sign(victim.y - enemy.y), enemy.name + ' slam');
  }
  return victims;
}
export function moveEnemy(state, enemy) {
  const target = nearestTarget(state.units, enemy);
  if (!target || enemy.move === 0) return;
  const reach = reachableTiles(state.map, state.units, enemy);
  const options = [{ x: enemy.x, y: enemy.y, cost: 0 }, ...reach.tiles];
  const score = t => {
    const d = manhattan(t, target);
    const inBand = d >= enemy.rangeMin && d <= enemy.rangeMax ? -3 : 0;
    const terr = terrainAt(state.map, t.x, t.y);
    return d + inBand - (terr.cover ? 0.4 : 0) - (terr.high ? 0.3 : 0) + t.cost * 0.01;
  };
  options.sort((a, b) => score(a) - score(b) || a.y - b.y || a.x - b.x);
  const best = options[0];
  enemy.x = best.x; enemy.y = best.y;
}
export function endPlayerTurn(state) {
  if (state.screen !== 'battle' || state.phase !== 'player') return false;
  state.phase = 'enemy'; state.banner = 'ENEMY TURN';
  const order = enemies(state).filter(e => e.hp > 0).sort((a, b) => b.speed - a.speed);
  for (const enemy of order) {
    if (enemy.hp <= 0) continue;
    executeIntent(state, enemy);
    if (checkEnd(state) !== 'battle') return true;
  }
  for (const enemy of order) {
    if (enemy.hp <= 0) continue;
    moveEnemy(state, enemy);
    planIntent(state.units, enemy);
  }
  state.turn++; state.phase = 'player'; state.banner = 'PLAYER TURN';
  for (const h of heroes(state)) {
    h.acted = false; h.moved = false; h.preMove = null;
    if (h.cooldown > 0) h.cooldown--;
    const t = terrainAt(state.map, h.x, h.y);
    if (h.hp > 0 && t && t.heal && h.hp < h.maxHp) {
      const healed = Math.min(t.heal, h.maxHp - h.hp);
      h.hp += healed;
      logLine(state, `🏮 ${h.name} rests by the lantern shrine: +${healed} HP.`);
    }
  }
  const first = heroes(state).find(u => u.hp > 0);
  if (first) state.selectedId = first.id;
  state.mode = 'move';
  logLine(state, `— Turn ${state.turn}. New telegraphs are marked. Plan around the red tiles.`);
  checkEnd(state);
  return true;
}
export function campaignScore(state) {
  const stars = Object.values(state.stars).reduce((a, b) => a + b, 0);
  return Math.max(0, stars * 300 + state.kills * 40 - state.totalTurns * 10 - state.heroesDown * 60);
}
