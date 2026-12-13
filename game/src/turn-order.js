// Turn order strip: heroes act in any order, then every telegraphed enemy
// attack resolves in speed order. The strip shows exactly that sequence.
export function turnOrder(units) {
  const heroes = units.filter(u => u.side === 'hero' && u.hp > 0).sort((a, b) => b.speed - a.speed);
  const foes = units.filter(u => u.side === 'enemy' && u.hp > 0 && !u.objective).sort((a, b) => b.speed - a.speed);
  const bell = units.filter(u => u.objective && u.hp > 0);
  return [...heroes, ...bell, ...foes];
}
export function phaseLabel(state) {
  if (state.screen === 'title') return 'TITLE';
  if (state.screen === 'victory') return 'VICTORY';
  if (state.screen === 'defeat') return 'DEFEAT';
  if (state.screen === 'mapclear') return 'MAP CLEAR';
  return state.phase === 'player' ? 'PLAYER TURN' : 'ENEMY TURN';
}
