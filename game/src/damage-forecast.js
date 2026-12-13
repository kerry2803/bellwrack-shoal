// Damage forecast: the exact number shown before you commit is the number
// that happens. No hit chance, no crit dice — positioning is the dice.
import { terrainAt } from './terrain-rules.js';
import { inAttackRange, manhattan } from './grid-board.js';

export function forecastDamage(map, units, attacker, defender, baseOverride = null) {
  const parts = [];
  let dmg = baseOverride ?? attacker.damage;
  parts.push({ label: 'base', value: dmg });
  const at = terrainAt(map, attacker.x, attacker.y);
  const dt = terrainAt(map, defender.x, defender.y);
  if (at && at.high && !(dt && dt.high)) { dmg += 1; parts.push({ label: 'high deck +1', value: 1 }); }
  if (dt && dt.high && !(at && at.high) && manhattan(attacker, defender) > 1) { dmg -= 1; parts.push({ label: 'shooting uphill −1', value: -1 }); }
  if (dt && dt.cover) { dmg -= dt.cover; parts.push({ label: 'kelp cover −' + dt.cover, value: -dt.cover }); }
  const flankers = units.filter(u => u.hp > 0 && u.side === attacker.side && u.id !== attacker.id && manhattan(u, defender) === 1);
  if (flankers.length && manhattan(attacker, defender) === 1) { dmg += 2; parts.push({ label: 'flanked by ' + flankers[0].name + ' +2', value: 2 }); }
  if (defender.marked) { dmg += 2; parts.push({ label: 'marked +2', value: 2 }); }
  dmg = Math.max(1, dmg);
  return { damage: dmg, parts, kills: dmg >= defender.hp, hpAfter: Math.max(0, defender.hp - dmg) };
}

// Full forecast including the counterattack the defender will make if it
// survives and the attacker stands inside its range band.
export function forecastAttack(map, units, attacker, defender) {
  const hit = forecastDamage(map, units, attacker, defender);
  let counter = null;
  if (!hit.kills && defender.damage > 0 && inAttackRange(map, defender, attacker)) {
    const c = forecastDamage(map, units, defender, attacker, Math.ceil(defender.damage / 2));
    counter = { damage: c.damage, parts: c.parts, kills: c.damage >= attacker.hp, hpAfter: Math.max(0, attacker.hp - c.damage) };
  }
  return { ...hit, counter };
}
export function forecastText(attacker, defender, f) {
  const mods = f.parts.slice(1).map(p => p.label).join(', ');
  return `${attacker.name} → ${defender.name}: ${f.damage} damage${mods ? ' (' + mods + ')' : ''}, ${defender.name} HP ${defender.hp}→${f.hpAfter}` +
    (f.kills ? ' — KILL' : '') + (f.counter ? ` · counter ${f.counter.damage}` : ' · no counter');
}
