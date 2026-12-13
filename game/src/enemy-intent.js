// Enemy intent: every enemy telegraphs the exact tile(s) it will hit next
// enemy phase, with the damage number. Move out, push the enemy, or kill it
// first — if you get hit, the board told you so. No hidden dice.
import { inGrid, manhattan } from './grid-board.js';

export function nearestTarget(units, enemy) {
  const targets = units.filter(u => u.hp > 0 && (u.side === 'hero' || u.objective));
  if (!targets.length) return null;
  return targets.sort((a, b) => (manhattan(enemy, a) - manhattan(enemy, b)) || (a.id < b.id ? -1 : 1))[0];
}

export function planIntent(units, enemy) {
  if (enemy.objective || enemy.hp <= 0) { enemy.intent = null; return null; }
  const target = nearestTarget(units, enemy);
  if (!target) { enemy.intent = null; return null; }
  const dx = target.x - enemy.x, dy = target.y - enemy.y;
  let dir;
  if (Math.abs(dx) >= Math.abs(dy)) dir = [Math.sign(dx) || 1, 0];
  else dir = [0, Math.sign(dy) || 1];
  enemy.intent = {
    dx: dir[0], dy: dir[1],
    dist: enemy.rangeMax,
    damage: enemy.boss ? 6 : enemy.damage,
    targetName: target.name,
  };
  return enemy.intent;
}

// Intent is relative to the enemy: push the enemy and its marked tiles move
// with it — that is how you redirect a slam onto another enemy.
export function intentTiles(enemy) {
  if (!enemy.intent || enemy.hp <= 0) return [];
  const cx = enemy.x + enemy.intent.dx * enemy.intent.dist;
  const cy = enemy.y + enemy.intent.dy * enemy.intent.dist;
  const tiles = [{ x: cx, y: cy }];
  if (enemy.boss) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) tiles.push({ x: cx + dx, y: cy + dy });
  }
  return tiles.filter(t => inGrid(t.x, t.y));
}
export function intentSummary(enemy) {
  if (!enemy.intent) return '';
  const tiles = intentTiles(enemy);
  return `⚠ ${enemy.name} hits ${tiles.length > 1 ? tiles.length + ' tiles (cross)' : 'marked tile'} for ${enemy.intent.damage}`;
}
