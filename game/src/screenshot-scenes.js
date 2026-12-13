// Deterministic screenshot scenes (?shot=cover|range|boss|victory&seed=1):
// real game states, arranged mid-battle so one frame shows grid, movement,
// attack range, enemy telegraphs, turn order and the damage forecast.
import { startMap, heroes, enemies, logLine } from './battle-state.js';

function place(state, kind, x, y, hp = null) {
  const u = state.units.find(v => v.kind === kind && (hp === null || true) && !v._placed);
  u._placed = true; u.x = x; u.y = y;
  if (hp !== null) u.hp = hp;
  return u;
}
function intent(u, dx, dy, damage) { u.intent = { dx, dy, dist: u.rangeMax, damage, targetName: '' }; }
function finish(state, selectedKind, hover) {
  for (const u of state.units) delete u._placed;
  state.selectedId = heroes(state).find(u => u.kind === selectedKind).id;
  state.hover = hover; state.cursor = hover; state.phase = 'player'; state.screen = 'battle';
  state.fx = [];
  return state;
}

export function applyShotScene(state, shot) {
  state.shot = shot; state.sound = false;
  if (shot === 'cover') {
    startMap(state, 0, false); state.turn = 3;
    place(state, 'tideblade', 3, 4, 19); place(state, 'harpooner', 6, 1, 16);
    place(state, 'longlance', 3, 5, 20); place(state, 'flaskwright', 2, 6, 14);
    const moth = place(state, 'rustmoth', 6, 3, 9);
    const husk = place(state, 'salthusk', 4, 4, 15);
    const wraith = place(state, 'chimewraith', 5, 5, 13);
    const moth2 = place(state, 'rustmoth', 8, 4, 12);
    const husk2 = place(state, 'salthusk', 7, 6, 18);
    intent(moth, 0, -1, 4); intent(husk, -1, 0, 6); intent(wraith, -1, 0, 5);
    intent(moth2, -1, 0, 4); intent(husk2, -1, 0, 6);
    state.log = [
      '🎯 Bram on the high deck: forecast 7 damage (base 6 + high deck 1), no counter at range 2.',
      '⚠ Salthusk telegraphs Mira’s tile for 6 — she can step out, or shove it into the water.',
      '🔔 Chime Wraith marked Sela’s tile for 5. The red tiles never lie.',
    ];
    return finish(state, 'harpooner', { x: 6, y: 3 });
  }
  if (shot === 'range') {
    startMap(state, 1, false); state.turn = 2; state.showTerrainLabels = true;
    place(state, 'tideblade', 3, 5, 22); place(state, 'harpooner', 2, 6, 18);
    place(state, 'longlance', 5, 5, 17); place(state, 'flaskwright', 6, 6, 16);
    const wraith = place(state, 'chimewraith', 2, 2, 10);
    const moth = place(state, 'rustmoth', 6, 2, 12);
    const husk = place(state, 'salthusk', 4, 2, 18);
    const moth2 = place(state, 'rustmoth', 1, 4, 8);
    const wraith2 = place(state, 'chimewraith', 6, 4, 13);
    const husk2 = place(state, 'salthusk', 7, 5, 14);
    intent(wraith, 1, 0, 5); intent(moth, 0, 1, 4); intent(husk, 0, 1, 6);
    intent(moth2, 1, 0, 4); intent(wraith2, -1, 0, 5); intent(husk2, -1, 0, 6);
    state.log = [
      '🌿 Kelp cover: −2 damage taken, but costs 2 movement to enter. Sela’s cyan move tiles bend around it.',
      '🏮 Protect the Lantern Bell (18 HP) at the chapel heart.',
      '⚠ Two wraiths telegraph across the kelp — orange corners show Sela’s attack range.',
    ];
    return finish(state, 'longlance', { x: 6, y: 4 });
  }
  if (shot === 'boss') {
    startMap(state, 2, false); state.turn = 4;
    place(state, 'tideblade', 2, 5, 15); place(state, 'harpooner', 6, 6, 12);
    place(state, 'longlance', 4, 5, 18); place(state, 'flaskwright', 7, 5, 16);
    const boss = place(state, 'bellmother', 4, 2, 26);
    const moth = place(state, 'rustmoth', 1, 2, 7);
    const wraith = place(state, 'chimewraith', 7, 2, 13);
    const husk = place(state, 'salthusk', 4, 4, 11);
    const husk2 = place(state, 'salthusk', 6, 4, 18);
    intent(boss, 0, 1, 6); intent(moth, 0, 1, 4); intent(wraith, 0, 1, 5);
    intent(husk, 0, 1, 6); intent(husk2, 0, 1, 6);
    state.mode = 'ability';
    state.log = [
      '➶ Sela’s Piercing Line: one straight shot spears the Salthusk AND the Bellwrack Mother for 5 each.',
      '👑 The Mother telegraphs a cross of 5 tiles for 6 — Sela stands in it and must move after striking.',
      '🌊 Mira can shove the Mother sideways next turn: the whole cross moves with her.',
    ];
    const s = finish(state, 'longlance', { x: 4, y: 2 });
    s.mode = 'ability';
    return s;
  }
  if (shot === 'victory') {
    startMap(state, 2, false); state.turn = 7;
    place(state, 'tideblade', 3, 4, 14); place(state, 'harpooner', 5, 4, 11);
    place(state, 'longlance', 4, 5, 18); place(state, 'flaskwright', 6, 5, 9);
    for (const e of enemies(state)) { e.hp = 0; e.intent = null; }
    state.cleared = [0, 1, 2]; state.stars = { 0: 3, 1: 2, 2: 3 };
    state.kills = 15; state.totalTurns = 19; state.heroesDown = 0;
    state.screen = 'victory'; state.banner = 'THE BELLS RING AGAIN';
    state.log = ['🏆 The Bellwrack Mother cracks, sighs, and rings one clear note. Every lantern on the shoal answers.'];
    return finish(state, 'tideblade', null), state.screen = 'victory', state;
  }
  return state;
}
