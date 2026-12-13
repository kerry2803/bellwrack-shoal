// Ability geometry: the shapes that make classes combine — shove lines,
// harpoon pulls, lance lines, flask splash, mend radius.
import { inGrid, manhattan, hasLineOfSight } from './grid-board.js';

export function lineTiles(unit, tx, ty, length = 3) {
  const dx = Math.sign(tx - unit.x), dy = Math.sign(ty - unit.y);
  if ((dx === 0 && dy === 0) || (dx !== 0 && dy !== 0)) return [];
  const tiles = [];
  for (let i = 1; i <= length; i++) {
    const x = unit.x + dx * i, y = unit.y + dy * i;
    if (!inGrid(x, y)) break;
    tiles.push({ x, y });
  }
  return tiles;
}
export function splashTiles(tx, ty) {
  return [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]
    .map(([dx, dy]) => ({ x: tx + dx, y: ty + dy })).filter(t => inGrid(t.x, t.y));
}
// Tiles the player may click while an ability is armed, per hero class.
export function abilityTargetTiles(map, units, unit) {
  const tiles = [];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 9; x++) {
    const d = manhattan(unit, { x, y });
    const occ = units.find(u => u.hp > 0 && u.x === x && u.y === y);
    if (unit.kind === 'tideblade' && d === 1 && occ && occ.side === 'enemy' && !occ.objective) tiles.push({ x, y });
    if (unit.kind === 'harpooner' && d >= 2 && d <= 3 && occ && occ.side === 'enemy' && !occ.objective && hasLineOfSight(map, unit, { x, y })) tiles.push({ x, y });
    if (unit.kind === 'longlance' && d >= 1 && d <= 3 && (x === unit.x || y === unit.y)) tiles.push({ x, y });
    if (unit.kind === 'flaskwright' && d <= 2 && occ && occ.side === 'hero') tiles.push({ x, y });
  }
  return tiles;
}
export function abilityPreviewTiles(map, units, unit, tx, ty) {
  if (unit.kind === 'longlance') return lineTiles(unit, tx, ty, 3);
  if (unit.kind === 'flaskwright') return [{ x: tx, y: ty }];
  return [{ x: tx, y: ty }];
}
