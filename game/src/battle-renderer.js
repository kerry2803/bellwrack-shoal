// Battle renderer: canvas art for the board, terrain, overlays and unit
// silhouettes. Every class has a different shape, not just a different colour.
import { GRID_W, GRID_H } from './maps-campaign.js';
import { terrainAt } from './terrain-rules.js';
import { tileHash } from './seeded-random.js';
import { intentTiles } from './enemy-intent.js';
import { attackRangeTiles, unitAt } from './grid-board.js';
import { movementTiles, attackTargets, selected, enemies } from './battle-state.js';
import { abilityTargetTiles, abilityPreviewTiles } from './ability-combos.js';

export const TILE = 84;
export const BOARD_W = GRID_W * TILE;
export const BOARD_H = GRID_H * TILE;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function drawTile(ctx, state, x, y, time, reduced) {
  const px = x * TILE, py = y * TILE, t = terrainAt(state.map, x, y), h = tileHash(x, y, state.mapIndex + 3);
  const checker = (x + y) % 2 === 0;
  if (t.id === 'water') {
    const g = ctx.createLinearGradient(px, py, px, py + TILE);
    g.addColorStop(0, '#0e4d6e'); g.addColorStop(1, '#082f49');
    ctx.fillStyle = g; ctx.fillRect(px, py, TILE, TILE);
    ctx.strokeStyle = 'rgba(125,211,252,.75)'; ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) {
      const wy = py + 18 + i * 22 + (reduced ? 0 : Math.sin(time / 700 + x + i) * 2);
      ctx.beginPath();
      for (let s = 0; s <= 4; s++) ctx.lineTo(px + 8 + s * 17, wy + Math.sin(s * 1.7 + h * 6) * 3);
      ctx.stroke();
    }
  } else if (t.id === 'reef') {
    ctx.fillStyle = '#1e293b'; ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = '#475569';
    ctx.beginPath(); ctx.moveTo(px + 8, py + 74); ctx.lineTo(px + 26, py + 26); ctx.lineTo(px + 46, py + 12);
    ctx.lineTo(px + 68, py + 34); ctx.lineTo(px + 78, py + 74); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath(); ctx.moveTo(px + 26, py + 26); ctx.lineTo(px + 46, py + 12); ctx.lineTo(px + 56, py + 34); ctx.lineTo(px + 40, py + 44); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fda4af'; ctx.beginPath(); ctx.arc(px + 62, py + 58, 5, 0, 7); ctx.arc(px + 20, py + 62, 4, 0, 7); ctx.fill();
  } else {
    ctx.fillStyle = t.id === 'kelp' ? (checker ? '#14532d' : '#166534')
      : t.id === 'highdeck' ? (checker ? '#92600f' : '#a16207')
      : t.id === 'shrine' ? (checker ? '#713f12' : '#854d0e')
      : (checker ? '#8a6a45' : '#7c5c3a');
    ctx.fillRect(px, py, TILE, TILE);
    // dock planks
    ctx.strokeStyle = 'rgba(0,0,0,.22)'; ctx.lineWidth = 2;
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(px, py + i * 21); ctx.lineTo(px + TILE, py + i * 21); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,.10)';
    ctx.beginPath(); ctx.arc(px + 14 + h * 52, py + 14 + tileHash(y, x) * 52, 2.2, 0, 7); ctx.fill();
    if (t.id === 'highdeck') {
      ctx.fillStyle = 'rgba(0,0,0,.30)'; ctx.fillRect(px, py + TILE - 12, TILE, 12);
      ctx.fillStyle = '#fde68a'; ctx.font = 'bold 20px system-ui'; ctx.textAlign = 'left';
      ctx.fillText('▲', px + 5, py + 24);
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3; ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
    }
    if (t.id === 'kelp') {
      ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        const kx = px + 12 + i * 15 + h * 6, sway = reduced ? 0 : Math.sin(time / 900 + i + x) * 3;
        ctx.beginPath(); ctx.moveTo(kx, py + 78);
        ctx.quadraticCurveTo(kx - 7, py + 48, kx + sway, py + 18 + (i % 3) * 8); ctx.stroke();
      }
      ctx.fillStyle = '#bbf7d0'; ctx.font = '16px system-ui'; ctx.textAlign = 'left'; ctx.fillText('🌿', px + 3, py + 20);
    }
    if (t.id === 'shrine') {
      const glow = ctx.createRadialGradient(px + 42, py + 40, 4, px + 42, py + 40, 46);
      glow.addColorStop(0, 'rgba(253,224,71,.85)'); glow.addColorStop(1, 'rgba(253,224,71,0)');
      ctx.fillStyle = glow; ctx.fillRect(px, py, TILE, TILE);
      ctx.fillStyle = '#451a03'; ctx.fillRect(px + 38, py + 34, 8, 42);
      ctx.fillStyle = '#facc15'; rr(ctx, px + 29, py + 12, 26, 28, 5); ctx.fill();
      ctx.strokeStyle = '#451a03'; ctx.lineWidth = 3; rr(ctx, px + 29, py + 12, 26, 28, 5); ctx.stroke();
      ctx.fillStyle = '#fff7ed'; ctx.beginPath(); ctx.arc(px + 42, py + 26, 6, 0, 7); ctx.fill();
    }
  }
  ctx.strokeStyle = 'rgba(2,6,23,.45)'; ctx.lineWidth = 1.5; ctx.strokeRect(px + .75, py + .75, TILE - 1.5, TILE - 1.5);
  if (state.showTerrainLabels && t.id !== 'dock' && t.id !== 'bridge') {
    ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'left';
    const label = { kelp: 'KELP −2', highdeck: 'HIGH +1', water: 'WATER 4', reef: 'WALL', shrine: 'SHRINE +3' }[t.id];
    ctx.fillStyle = 'rgba(2,6,23,.78)'; rr(ctx, px + 4, py + TILE - 20, ctx.measureText(label).width + 10, 16, 4); ctx.fill();
    ctx.fillStyle = '#f8fafc'; ctx.fillText(label, px + 9, py + TILE - 8);
  }
}

function drawOverlays(ctx, state, time) {
  // Telegraphed enemy tiles first: red hatch + warning, board stays visible.
  for (const e of enemies(state)) {
    if (e.hp <= 0) continue;
    for (const t of intentTiles(e)) {
      const px = t.x * TILE, py = t.y * TILE;
      ctx.fillStyle = 'rgba(220,38,38,.34)'; ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3; ctx.setLineDash([8, 5]); ctx.strokeRect(px + 4, py + 4, TILE - 8, TILE - 8); ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(254,202,202,.8)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(px + 8, py + TILE - 8); ctx.lineTo(px + TILE - 8, py + 8); ctx.stroke();
    }
    if (e.intent) { // arrow from enemy toward its marked tile
      const cx = e.x * TILE + 42, cy = e.y * TILE + 42;
      const tx = cx + e.intent.dx * TILE * e.intent.dist, ty = cy + e.intent.dy * TILE * e.intent.dist;
      ctx.strokeStyle = 'rgba(239,68,68,.9)'; ctx.lineWidth = 4; ctx.setLineDash([7, 6]);
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(tx, ty); ctx.stroke(); ctx.setLineDash([]);
      const a = Math.atan2(ty - cy, tx - cx);
      ctx.fillStyle = '#ef4444'; ctx.beginPath();
      ctx.moveTo(tx, ty); ctx.lineTo(tx - Math.cos(a - .45) * 16, ty - Math.sin(a - .45) * 16);
      ctx.lineTo(tx - Math.cos(a + .45) * 16, ty - Math.sin(a + .45) * 16); ctx.closePath(); ctx.fill();
    }
  }
  const sel = selected(state);
  if (state.screen === 'battle' && state.phase === 'player' && sel && sel.side === 'hero' && !sel.acted) {
    if (state.mode === 'ability') {
      for (const t of abilityTargetTiles(state.map, state.units, sel)) {
        ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 4; rr(ctx, t.x * TILE + 5, t.y * TILE + 5, TILE - 10, TILE - 10, 10); ctx.stroke();
      }
      if (state.hover) for (const t of abilityPreviewTiles(state.map, state.units, sel, state.hover.x, state.hover.y)) {
        ctx.fillStyle = 'rgba(192,132,252,.38)'; ctx.fillRect(t.x * TILE + 3, t.y * TILE + 3, TILE - 6, TILE - 6);
      }
    } else {
      for (const t of movementTiles(state, sel)) {
        ctx.fillStyle = 'rgba(34,211,238,.30)'; ctx.fillRect(t.x * TILE + 3, t.y * TILE + 3, TILE - 6, TILE - 6);
        ctx.fillStyle = 'rgba(224,242,254,.95)'; ctx.beginPath(); ctx.arc(t.x * TILE + 42, t.y * TILE + 42, 5, 0, 7); ctx.fill();
      }
      // attack range: orange outline only, never a filled blanket
      for (const t of attackRangeTiles(state.map, sel)) {
        if (t.x === sel.x && t.y === sel.y) continue;
        ctx.strokeStyle = 'rgba(251,146,60,.85)'; ctx.lineWidth = 2.5;
        const px = t.x * TILE, py = t.y * TILE, L = 15;
        ctx.beginPath();
        ctx.moveTo(px + 4, py + 4 + L); ctx.lineTo(px + 4, py + 4); ctx.lineTo(px + 4 + L, py + 4);
        ctx.moveTo(px + TILE - 4 - L, py + 4); ctx.lineTo(px + TILE - 4, py + 4); ctx.lineTo(px + TILE - 4, py + 4 + L);
        ctx.moveTo(px + TILE - 4, py + TILE - 4 - L); ctx.lineTo(px + TILE - 4, py + TILE - 4); ctx.lineTo(px + TILE - 4 - L, py + TILE - 4);
        ctx.moveTo(px + 4 + L, py + TILE - 4); ctx.lineTo(px + 4, py + TILE - 4); ctx.lineTo(px + 4, py + TILE - 4 - L);
        ctx.stroke();
      }
      for (const e of attackTargets(state, sel)) {
        ctx.strokeStyle = '#f97316'; ctx.lineWidth = 4.5; rr(ctx, e.x * TILE + 4, e.y * TILE + 4, TILE - 8, TILE - 8, 12); ctx.stroke();
        ctx.fillStyle = '#7c2d12'; rr(ctx, e.x * TILE + 22, e.y * TILE + TILE - 24, 40, 18, 5); ctx.fill();
        ctx.fillStyle = '#ffedd5'; ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'center';
        ctx.fillText('ATTACK', e.x * TILE + 42, e.y * TILE + TILE - 11);
      }
    }
    // selected ring + name flag
    const px = sel.x * TILE, py = sel.y * TILE;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; rr(ctx, px + 3, py + 3, TILE - 6, TILE - 6, 12); ctx.stroke();
    ctx.strokeStyle = sel.color; ctx.lineWidth = 2; rr(ctx, px + 8, py + 8, TILE - 16, TILE - 16, 9); ctx.stroke();
  }
  if (state.hover && state.screen === 'battle') {
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2.5;
    ctx.strokeRect(state.hover.x * TILE + 6, state.hover.y * TILE + 6, TILE - 12, TILE - 12);
  }
  if (state.cursor && state.screen === 'battle') {
    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3; ctx.setLineDash([5, 4]);
    ctx.strokeRect(state.cursor.x * TILE + 9, state.cursor.y * TILE + 9, TILE - 18, TILE - 18); ctx.setLineDash([]);
  }
}

function bodyBase(ctx, u, cx, cy, s) {
  ctx.fillStyle = 'rgba(2,6,23,.38)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 27 * s, 24 * s, 8 * s, 0, 0, 7); ctx.fill();
}
function drawHero(ctx, u, cx, cy, time, reduced) {
  const bob = reduced ? 0 : Math.sin(time / 480 + u.x * 2 + u.y) * 1.6;
  cy += bob;
  bodyBase(ctx, u, cx, cy, 1);
  ctx.lineCap = 'round';
  if (u.kind === 'tideblade') { // teal cloak triangle + curved blade
    ctx.fillStyle = u.dark; ctx.beginPath(); ctx.moveTo(cx, cy - 30); ctx.lineTo(cx + 22, cy + 28); ctx.lineTo(cx - 22, cy + 28); ctx.closePath(); ctx.fill();
    ctx.fillStyle = u.color; ctx.beginPath(); ctx.moveTo(cx, cy - 30); ctx.lineTo(cx + 13, cy + 28); ctx.lineTo(cx - 13, cy + 28); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.arc(cx, cy - 20, 9, 0, 7); ctx.fill();
    ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(cx + 14, cy + 2); ctx.quadraticCurveTo(cx + 36, cy - 8, cx + 34, cy - 30); ctx.stroke();
  } else if (u.kind === 'harpooner') { // broad orange coat + harpoon + rope coil
    ctx.fillStyle = u.dark; rr(ctx, cx - 20, cy - 16, 40, 44, 10); ctx.fill();
    ctx.fillStyle = u.color; rr(ctx, cx - 14, cy - 16, 28, 44, 8); ctx.fill();
    ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.arc(cx, cy - 24, 10, 0, 7); ctx.fill();
    ctx.fillStyle = '#78350f'; ctx.fillRect(cx - 13, cy - 36, 26, 7);
    ctx.strokeStyle = '#e7e5e4'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx + 10, cy + 18); ctx.lineTo(cx + 34, cy - 26); ctx.stroke();
    ctx.fillStyle = '#e7e5e4'; ctx.beginPath(); ctx.moveTo(cx + 34, cy - 32); ctx.lineTo(cx + 28, cy - 18); ctx.lineTo(cx + 40, cy - 20); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#d6d3d1'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(cx - 20, cy + 12, 9, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx - 20, cy + 12, 4.5, 0, 7); ctx.stroke();
  } else if (u.kind === 'longlance') { // slim violet + very long diagonal lance
    ctx.strokeStyle = '#e9d5ff'; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(cx - 30, cy + 30); ctx.lineTo(cx + 30, cy - 34); ctx.stroke();
    ctx.fillStyle = '#f5d0fe'; ctx.beginPath(); ctx.moveTo(cx + 36, cy - 40); ctx.lineTo(cx + 24, cy - 26); ctx.lineTo(cx + 34, cy - 24); ctx.closePath(); ctx.fill();
    ctx.fillStyle = u.dark; ctx.beginPath(); ctx.moveTo(cx - 4, cy - 28); ctx.lineTo(cx + 14, cy + 28); ctx.lineTo(cx - 16, cy + 28); ctx.closePath(); ctx.fill();
    ctx.fillStyle = u.color; ctx.beginPath(); ctx.moveTo(cx - 4, cy - 28); ctx.lineTo(cx + 7, cy + 28); ctx.lineTo(cx - 9, cy + 28); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.arc(cx - 3, cy - 21, 8.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#581c87'; ctx.beginPath(); ctx.arc(cx - 3, cy - 27, 9, Math.PI, 0); ctx.fill();
  } else { // flaskwright: round green coat, big backpack, flask in hand
    ctx.fillStyle = '#365314'; rr(ctx, cx - 26, cy - 26, 20, 38, 7); ctx.fill();
    ctx.fillStyle = '#a3e635'; ctx.beginPath(); ctx.arc(cx - 16, cy - 30, 6, 0, 7); ctx.arc(cx - 16, cy - 16, 5, 0, 7); ctx.fill();
    ctx.fillStyle = u.dark; ctx.beginPath(); ctx.arc(cx + 2, cy + 4, 23, 0, 7); ctx.fill();
    ctx.fillStyle = u.color; ctx.beginPath(); ctx.arc(cx + 2, cy + 1, 18, 0, 7); ctx.fill();
    ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.arc(cx + 2, cy - 20, 10, 0, 7); ctx.fill();
    ctx.fillStyle = '#3f6212'; ctx.fillRect(cx - 8, cy - 33, 20, 7);
    ctx.fillStyle = '#22d3ee'; ctx.beginPath(); ctx.arc(cx + 26, cy - 4, 9, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ecfeff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(cx + 26, cy - 4, 9, 0, 7); ctx.stroke();
    ctx.fillStyle = '#ecfeff'; ctx.beginPath(); ctx.arc(cx + 23, cy - 8, 2.6, 0, 7); ctx.fill();
  }
}
function drawEnemy(ctx, u, cx, cy, time, reduced) {
  const bob = reduced ? 0 : Math.sin(time / 560 + u.x + u.y * 3) * 2;
  cy += bob;
  bodyBase(ctx, u, cx, cy, u.boss ? 1.5 : 1);
  ctx.lineCap = 'round';
  if (u.kind === 'rustmoth') {
    const flap = reduced ? 0 : Math.sin(time / 130 + u.x) * 7;
    ctx.fillStyle = 'rgba(251,113,133,.82)';
    ctx.beginPath(); ctx.ellipse(cx - 24, cy - 14 - flap, 22, 11, -.6, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 24, cy - 14 - flap, 22, 11, .6, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(159,18,57,.9)';
    ctx.beginPath(); ctx.ellipse(cx - 20, cy + 8 + flap * .5, 16, 8, .5, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 20, cy + 8 + flap * .5, 16, 8, -.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#881337'; ctx.beginPath(); ctx.ellipse(cx, cy, 11, 24, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#fda4af'; ctx.beginPath(); ctx.arc(cx - 5, cy - 16, 4, 0, 7); ctx.arc(cx + 5, cy - 16, 4, 0, 7); ctx.fill();
    ctx.strokeStyle = '#881337'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - 4, cy - 22); ctx.quadraticCurveTo(cx - 16, cy - 34, cx - 22, cy - 30); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 4, cy - 22); ctx.quadraticCurveTo(cx + 16, cy - 34, cx + 22, cy - 30); ctx.stroke();
  } else if (u.kind === 'salthusk') {
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath(); ctx.moveTo(cx - 24, cy + 28); ctx.lineTo(cx - 20, cy - 14); ctx.lineTo(cx - 6, cy - 32); ctx.lineTo(cx + 12, cy - 26);
    ctx.lineTo(cx + 24, cy - 6); ctx.lineTo(cx + 22, cy + 28); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f1f5f9';
    ctx.beginPath(); ctx.moveTo(cx - 6, cy - 32); ctx.lineTo(cx + 12, cy - 26); ctx.lineTo(cx + 8, cy + 28); ctx.lineTo(cx - 10, cy + 28); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - 18, cy - 2); ctx.lineTo(cx - 34, cy + 18); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 20, cy - 2); ctx.lineTo(cx + 34, cy + 16); ctx.stroke();
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(cx - 6, cy - 12, 3.6, 0, 7); ctx.arc(cx + 7, cy - 12, 3.6, 0, 7); ctx.fill();
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - 8, cy + 2); ctx.lineTo(cx + 9, cy + 2); ctx.stroke();
  } else if (u.kind === 'chimewraith') {
    ctx.fillStyle = 'rgba(147,197,253,.92)';
    ctx.beginPath(); ctx.moveTo(cx, cy - 34); ctx.quadraticCurveTo(cx + 24, cy - 30, cx + 22, cy + 8);
    ctx.lineTo(cx + 28, cy + 24); ctx.lineTo(cx + 12, cy + 16); ctx.lineTo(cx, cy + 26); ctx.lineTo(cx - 12, cy + 16);
    ctx.lineTo(cx - 28, cy + 24); ctx.lineTo(cx - 22, cy + 8); ctx.quadraticCurveTo(cx - 24, cy - 30, cx, cy - 34); ctx.fill();
    ctx.fillStyle = '#1e3a8a'; ctx.beginPath(); ctx.arc(cx, cy - 38, 6, 0, 7); ctx.fill();
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(cx - 8, cy - 12, 4, 0, 7); ctx.arc(cx + 8, cy - 12, 4, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx, cy + 2, 6, 9, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#dbeafe'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - 22, cy + 10); ctx.lineTo(cx + 22, cy + 10); ctx.stroke();
  } else if (u.kind === 'lanternbell') {
    ctx.fillStyle = '#451a03'; ctx.fillRect(cx - 26, cy - 34, 52, 8); ctx.fillRect(cx - 30, cy - 34, 7, 62); ctx.fillRect(cx + 23, cy - 34, 7, 62);
    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 48);
    glow.addColorStop(0, 'rgba(253,224,71,.8)'); glow.addColorStop(1, 'rgba(253,224,71,0)');
    ctx.fillStyle = glow; ctx.fillRect(cx - 48, cy - 48, 96, 96);
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath(); ctx.moveTo(cx, cy - 26); ctx.quadraticCurveTo(cx + 20, cy - 22, cx + 18, cy + 10); ctx.lineTo(cx + 24, cy + 20);
    ctx.lineTo(cx - 24, cy + 20); ctx.lineTo(cx - 18, cy + 10); ctx.quadraticCurveTo(cx - 20, cy - 22, cx, cy - 26); ctx.fill();
    ctx.fillStyle = '#fff7ed'; ctx.beginPath(); ctx.arc(cx, cy + 24, 6, 0, 7); ctx.fill();
  } else { // boss: a huge drowned bell with crab legs and a crown of rust
    ctx.strokeStyle = '#713f12'; ctx.lineWidth = 6;
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(cx + s * 22, cy + 8 + i * 8);
      ctx.quadraticCurveTo(cx + s * 42, cy + 2 + i * 10, cx + s * 38, cy + 26 + i * 4); ctx.stroke();
    }
    const g = ctx.createLinearGradient(cx - 34, cy - 40, cx + 34, cy + 30);
    g.addColorStop(0, '#fde047'); g.addColorStop(.55, '#d97706'); g.addColorStop(1, '#92400e');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(cx, cy - 42); ctx.quadraticCurveTo(cx + 34, cy - 36, cx + 30, cy + 12);
    ctx.lineTo(cx + 38, cy + 26); ctx.lineTo(cx - 38, cy + 26); ctx.lineTo(cx - 30, cy + 12);
    ctx.quadraticCurveTo(cx - 34, cy - 36, cx, cy - 42); ctx.fill();
    ctx.strokeStyle = '#451a03'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(cx - 36, cy + 18); ctx.lineTo(cx + 36, cy + 18); ctx.stroke();
    ctx.fillStyle = '#451a03';
    ctx.beginPath(); ctx.arc(cx - 12, cy - 14, 5.5, 0, 7); ctx.arc(cx + 12, cy - 14, 5.5, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx, cy + 2, 10, 13, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.moveTo(cx - 16, cy - 42); ctx.lineTo(cx - 10, cy - 56); ctx.lineTo(cx - 3, cy - 44);
    ctx.lineTo(cx + 3, cy - 58); ctx.lineTo(cx + 10, cy - 44); ctx.lineTo(cx + 16, cy - 54); ctx.lineTo(cx + 17, cy - 40);
    ctx.lineTo(cx - 17, cy - 40); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#78350f'; ctx.beginPath(); ctx.arc(cx, cy + 32, 8, 0, 7); ctx.fill();
  }
}

function drawUnitPlate(ctx, u) {
  const px = u.x * TILE, py = u.y * TILE;
  // HP bar with numbers (meaning never by colour alone)
  ctx.fillStyle = 'rgba(2,6,23,.82)'; rr(ctx, px + 8, py + 4, TILE - 16, 15, 5); ctx.fill();
  const frac = Math.max(0, u.hp / u.maxHp);
  ctx.fillStyle = u.side === 'hero' ? '#22c55e' : (u.boss ? '#eab308' : '#ef4444');
  if (frac > 0) { rr(ctx, px + 10, py + 6, (TILE - 20) * frac, 11, 4); ctx.fill(); }
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(`${u.hp}/${u.maxHp}`, px + 42, py + 15.5);
  // name plate
  ctx.font = 'bold 12.5px system-ui';
  const label = (u.side === 'hero' && u.acted ? '✓ ' : '') + u.name;
  const w = ctx.measureText(label).width + 14;
  ctx.fillStyle = u.side === 'hero' ? 'rgba(8,47,73,.88)' : 'rgba(69,10,10,.88)';
  rr(ctx, px + 42 - w / 2, py + TILE - 19, w, 16, 5); ctx.fill();
  ctx.fillStyle = u.side === 'hero' && u.acted ? '#94a3b8' : '#f8fafc';
  ctx.fillText(label, px + 42, py + TILE - 6.5);
  // class / intent badges
  if (u.side === 'hero') {
    ctx.fillStyle = u.dark; ctx.beginPath(); ctx.arc(px + 15, py + 30, 11, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px + 15, py + 30, 11, 0, 7); ctx.stroke();
    ctx.font = '12px system-ui'; ctx.fillText(u.icon, px + 15, py + 34.5);
    if (u.cooldown > 0) {
      ctx.fillStyle = '#312e81'; ctx.beginPath(); ctx.arc(px + TILE - 15, py + 30, 11, 0, 7); ctx.fill();
      ctx.fillStyle = '#e0e7ff'; ctx.font = 'bold 12px system-ui'; ctx.fillText('⏳' + u.cooldown, px + TILE - 15, py + 34.5);
    }
  } else if (u.intent && u.hp > 0) {
    ctx.fillStyle = '#dc2626'; rr(ctx, px + TILE - 43, py + 21, 40, 20, 6); ctx.fill();
    ctx.strokeStyle = '#fecaca'; ctx.lineWidth = 2; rr(ctx, px + TILE - 43, py + 21, 40, 20, 6); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 14px system-ui';
    ctx.fillText('⚠' + u.intent.damage, px + TILE - 23, py + 36);
  }
  if (u.marked) {
    ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.arc(px + 15, py + 30, 11, 0, 7); ctx.fill();
    ctx.fillStyle = '#451a03'; ctx.font = 'bold 12px system-ui'; ctx.fillText('◎+2', px + 15, py + 34.5);
  }
}

export function drawBattle(ctx, state, time = 0, reduced = false) {
  ctx.clearRect(0, 0, BOARD_W, BOARD_H);
  for (let y = 0; y < GRID_H; y++) for (let x = 0; x < GRID_W; x++) drawTile(ctx, state, x, y, time, reduced);
  drawOverlays(ctx, state, time);
  const units = [...state.units].filter(u => u.hp > 0).sort((a, b) => a.y - b.y || a.x - b.x);
  for (const u of units) {
    const cx = u.x * TILE + 42, cy = u.y * TILE + 44;
    if (u.side === 'hero' && u.acted && state.phase === 'player') ctx.globalAlpha = .62;
    if (u.side === 'hero') drawHero(ctx, u, cx, cy, time, reduced); else drawEnemy(ctx, u, cx, cy, time, reduced);
    ctx.globalAlpha = 1;
  }
  for (const u of units) drawUnitPlate(ctx, u);
  // floating combat text
  for (const f of state.fx) {
    if (!f.text) continue;
    const px = f.x * TILE + 42, py = f.y * TILE + 26 - f.t * 34;
    ctx.globalAlpha = Math.max(0, 1 - f.t);
    ctx.font = 'bold 24px system-ui'; ctx.textAlign = 'center';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(2,6,23,.9)';
    ctx.strokeText(f.text, px, py); ctx.fillStyle = f.color; ctx.fillText(f.text, px, py);
    ctx.globalAlpha = 1;
  }
  const hoverUnit = state.hover ? unitAt(state.units, state.hover.x, state.hover.y) : null;
  if (hoverUnit && state.screen === 'battle') {
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
    rr(ctx, hoverUnit.x * TILE + 6, hoverUnit.y * TILE + 6, TILE - 12, TILE - 12, 10); ctx.stroke(); ctx.setLineDash([]);
  }
}
