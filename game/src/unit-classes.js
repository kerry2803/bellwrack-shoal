// Unit classes: four hero silhouettes, four enemy kinds, one boss. Stats only.
export const HERO_CLASSES = {
  tideblade: { kind: 'tideblade', name: 'Mira', role: 'Tideblade', icon: '⚔', hp: 22, move: 4, rangeMin: 1, rangeMax: 1, damage: 7, speed: 9,
    color: '#2dd4bf', dark: '#0f766e', ability: 'Tide Shove', abilityIcon: '🌊', cooldown: 2,
    abilityText: 'Adjacent enemy: 2 damage and push 1 tile. Water +4, wall slam +3. Redirects its telegraphed attack.',
    blurb: 'Curved blade, teal cloak. Pushes enemies into hazards and out of their own attack lines.' },
  harpooner: { kind: 'harpooner', name: 'Bram', role: 'Harpooner', icon: '🎯', hp: 18, move: 3, rangeMin: 2, rangeMax: 3, damage: 6, speed: 7,
    color: '#f59e0b', dark: '#b45309', ability: 'Reel In', abilityIcon: '🪝', cooldown: 2,
    abilityText: 'Range 2–3 enemy: 3 damage, pull 1 tile toward Bram, and Mark it (+2 damage from the next hit).',
    blurb: 'Harpoon and rope coil. Deadly at range 2–3, helpless point-blank — positioning is everything.' },
  longlance: { kind: 'longlance', name: 'Sela', role: 'Longlance', icon: '🔱', hp: 20, move: 4, rangeMin: 1, rangeMax: 2, damage: 6, speed: 8,
    color: '#a78bfa', dark: '#6d28d9', ability: 'Piercing Line', abilityIcon: '➶', cooldown: 3,
    abilityText: 'Straight line up to 3 tiles: every enemy in the line takes 5 damage. Line up the shot.',
    blurb: 'A lance longer than she is tall. Rewards straight lines and flanking angles.' },
  flaskwright: { kind: 'flaskwright', name: 'Pim', role: 'Flaskwright', icon: '🧪', hp: 16, move: 3, rangeMin: 2, rangeMax: 2, damage: 5, speed: 6,
    color: '#84cc16', dark: '#3f6212', ability: 'Mend Flask', abilityIcon: '✚', cooldown: 2,
    abilityText: 'Ally within 2 tiles: heal 8 HP. Pim’s basic flask also splashes 2 damage onto enemies beside the target.',
    blurb: 'Round coat, bigger backpack. Splash damage, real healing, fragile.' },
};
export const ENEMY_CLASSES = {
  rustmoth: { kind: 'rustmoth', name: 'Rustmoth', role: 'Flying skirmisher', icon: '🦋', hp: 12, move: 3, rangeMin: 1, rangeMax: 1, damage: 4, speed: 8, fly: true,
    color: '#fb7185', dark: '#9f1239', blurb: 'Flies over water. Fast, fragile, bites the tile it telegraphs.' },
  salthusk: { kind: 'salthusk', name: 'Salthusk', role: 'Brute', icon: '🧂', hp: 18, move: 2, rangeMin: 1, rangeMax: 1, damage: 6, speed: 4, pushOnHit: true,
    color: '#e2e8f0', dark: '#64748b', blurb: 'Slow crystal brute. Its telegraphed slam also shoves the victim 1 tile.' },
  chimewraith: { kind: 'chimewraith', name: 'Chime Wraith', role: 'Ranged bell-ghost', icon: '🔔', hp: 13, move: 3, rangeMin: 2, rangeMax: 2, damage: 5, speed: 6,
    color: '#93c5fd', dark: '#1d4ed8', blurb: 'Telegraphs a tile 2 away. Step out of the marked tile and it rings at empty air.' },
  bellmother: { kind: 'bellmother', name: 'Bellwrack Mother', role: 'BOSS — the drowned bell', icon: '👑', hp: 34, move: 2, rangeMin: 2, rangeMax: 2, damage: 7, speed: 5, boss: true, aoeIntent: true,
    color: '#facc15', dark: '#854d0e', blurb: 'Telegraphs a cross of 5 tiles for 6 damage. Push her and the whole cross moves with her.' },
  lanternbell: { kind: 'lanternbell', name: 'Lantern Bell', role: 'Protect it', icon: '🏮', hp: 18, move: 0, rangeMin: 0, rangeMax: 0, damage: 0, speed: 0, objective: true,
    color: '#fde68a', dark: '#92400e', blurb: 'If the bell falls, the map is lost.' },
};
export function classOf(unit) { return unit.side === 'hero' ? HERO_CLASSES[unit.kind] : ENEMY_CLASSES[unit.kind]; }
