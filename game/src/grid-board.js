// Grid math: distances, line of sight, movement flood-fill, attack ranges.
import { terrainAt, isPassable, moveCost } from './terrain-rules.js';
import { GRID_W, GRID_H } from './maps-campaign.js';

export const key = (x, y) => x + ',' + y;
export const inGrid = (x, y) => x >= 0 && y >= 0 && x < GRID_W && y < GRID_H;
export const manhattan = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function unitAt(units, x, y) {
  return units.find(u => u.hp > 0 && u.x === x && u.y === y) || null;
}

// Reef walls block ranged shots. Melee (range 1) always connects.
export function hasLineOfSight(map, from, to) {
  if (manhattan(from, to) <= 1) return true;
  let x = from.x, y = from.y;
  const dx = Math.abs(to.x - x), dy = Math.abs(to.y - y);
  const sx = x < to.x ? 1 : -1, sy = y < to.y ? 1 : -1;
  let err = dx - dy, guard = 0;
  while (!(x === to.x && y === to.y) && guard++ < 40) {
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
    if (x === to.x && y === to.y) break;
    const t = terrainAt(map, x, y);
    if (t && t.wall) return false;
  }
  return true;
}

export function effectiveRangeMax(map, unit) {
  const t = terrainAt(map, unit.x, unit.y);
  return unit.rangeMax + (t && t.high && unit.rangeMax > 1 ? 1 : 0);
}
export function inAttackRange(map, attacker, target) {
  const d = manhattan(attacker, target);
  return d >= attacker.rangeMin && d <= effectiveRangeMax(map, attacker) && hasLineOfSight(map, attacker, target);
}
export function attackRangeTiles(map, unit) {
  const tiles = [];
  const max = effectiveRangeMax(map, unit);
  for (let y = 0; y < GRID_H; y++) for (let x = 0; x < GRID_W; x++) {
    const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
    if (d >= unit.rangeMin && d <= max && hasLineOfSight(map, unit, { x, y })) tiles.push({ x, y });
  }
  return tiles;
}

// Dijkstra flood-fill: kelp costs 2, water/walls block, allies can be passed
// through but not stopped on, enemies block the path entirely.
export function reachableTiles(map, units, unit) {
  const dist = new Map([[key(unit.x, unit.y), 0]]);
  const prev = new Map();
  const queue = [{ x: unit.x, y: unit.y, c: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.c - b.c);
    const cur = queue.shift();
    if (cur.c > dist.get(key(cur.x, cur.y))) continue;
    for (const [dx, dy] of DIRS) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inGrid(nx, ny) || !isPassable(map, nx, ny, unit)) continue;
      const occ = unitAt(units, nx, ny);
      if (occ && occ.side !== unit.side) continue;
      const nc = cur.c + moveCost(map, nx, ny, unit);
      if (nc > unit.move) continue;
      if (nc < (dist.get(key(nx, ny)) ?? Infinity)) {
        dist.set(key(nx, ny), nc);
        prev.set(key(nx, ny), key(cur.x, cur.y));
        queue.push({ x: nx, y: ny, c: nc });
      }
    }
  }
  const tiles = [];
  for (const [k, c] of dist) {
    const [x, y] = k.split(',').map(Number);
    if (x === unit.x && y === unit.y) continue;
    if (unitAt(units, x, y)) continue;
    tiles.push({ x, y, cost: c });
  }
  return { tiles, dist, prev };
}
export function pathTo(reach, unit, tx, ty) {
  const path = [];
  let k = key(tx, ty), guard = 0;
  while (k && k !== key(unit.x, unit.y) && guard++ < 40) {
    const [x, y] = k.split(',').map(Number);
    path.unshift({ x, y });
    k = reach.prev.get(k);
  }
  return path;
}
