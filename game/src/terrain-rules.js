// Terrain rules: every tile type changes movement, damage, or both — and says so.
export const TERRAIN = {
  '.': { id: 'dock', label: 'Dock', icon: '▦', moveCost: 1, cover: 0 },
  '=': { id: 'bridge', label: 'Bridge', icon: '═', moveCost: 1, cover: 0 },
  'K': { id: 'kelp', label: 'Kelp cover −2 dmg', icon: '🌿', moveCost: 2, cover: 2 },
  '^': { id: 'highdeck', label: 'High deck +1 dmg, +1 range', icon: '▲', moveCost: 1, cover: 0, high: true },
  '~': { id: 'water', label: 'Water hazard 4 dmg', icon: '≈', moveCost: 99, cover: 0, hazard: 4 },
  '#': { id: 'reef', label: 'Reef wall — blocks shots', icon: '◆', moveCost: 99, cover: 0, wall: true },
  '+': { id: 'shrine', label: 'Lantern shrine +3 HP/turn', icon: '🏮', moveCost: 1, cover: 0, heal: 3 },
};
export function terrainAt(map, x, y) {
  if (y < 0 || y >= map.rows.length || x < 0 || x >= map.rows[0].length) return null;
  return TERRAIN[map.rows[y][x]] || TERRAIN['.'];
}
export function isPassable(map, x, y, unit) {
  const t = terrainAt(map, x, y);
  if (!t || t.wall) return false;
  if (t.hazard && !(unit && unit.fly)) return false;
  return true;
}
export function moveCost(map, x, y, unit) {
  const t = terrainAt(map, x, y);
  if (!t) return 99;
  if (t.hazard && unit && unit.fly) return 1;
  return t.moveCost;
}
