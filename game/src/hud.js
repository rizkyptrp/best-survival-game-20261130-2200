// hud.js — every on-screen readout for Emberfall Vale, drawn on the canvas.
// One job: the big readable HUD (health/hunger/stamina bars WITH numbers,
// day + clock, score), the inventory slots, the crafting menu, toasts,
// title screen, pause and game-over screens — all in the world's own art.
import { RECIPES, RESOURCE_NAMES, RESOURCE_COLORS } from './crafting.js';

export function drawBar(ctx, x, y, w, h, value, max, fill, label) {
  ctx.fillStyle = 'rgba(10,14,10,0.72)';
  roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 7); ctx.fill();
  ctx.fillStyle = '#2a2f28';
  roundRect(ctx, x, y, w, h, 5); ctx.fill();
  const frac = Math.max(0, Math.min(1, value / max));
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, fill); grad.addColorStop(1, shade(fill));
  ctx.fillStyle = grad;
  if (frac > 0.02) { roundRect(ctx, x, y, w * frac, h, 5); ctx.fill(); }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(`${label}  ${Math.ceil(value)} / ${max}`, x + 8, y + h / 2 + 1);
}

function shade(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) + 40);
  const g = Math.min(255, ((n >> 8) & 255) + 40);
  const b = Math.min(255, (n & 255) + 40);
  return `rgb(${r},${g},${b})`;
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawHud(ctx, W, H, G) {
  const p = G.player, inv = G.inv;
  // Top-left: vitals panel.
  ctx.fillStyle = 'rgba(12,18,12,0.55)';
  roundRect(ctx, 12, 10, 348, 118, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,140,0.5)'; ctx.lineWidth = 1.5;
  roundRect(ctx, 12, 10, 348, 118, 12); ctx.stroke();
  drawBar(ctx, 24, 22, 324, 22, p.hp, p.maxHp, '#d84a3a', 'HP');
  drawBar(ctx, 24, 52, 324, 22, p.hunger, p.maxHunger, '#e8a13a', 'HUNGER');
  drawBar(ctx, 24, 82, 324, 18, p.stamina, p.maxStamina, '#4aa3d8', 'STAMINA');
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(`Weapon: ${p.weapon.toUpperCase()}${inv.crafted.torch ? '  + TORCH' : ''}`, 24, 116);

  // Top-right: day, clock, score.
  const night = G.night;
  ctx.fillStyle = 'rgba(12,18,12,0.55)';
  roundRect(ctx, W - 268, 10, 256, 96, 12); ctx.fill();
  ctx.strokeStyle = night ? 'rgba(150,170,255,0.6)' : 'rgba(255,220,140,0.5)';
  roundRect(ctx, W - 268, 10, 256, 96, 12); ctx.stroke();
  ctx.fillStyle = night ? '#aebfff' : '#ffd98a';
  ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`DAY ${G.day}  ${night ? 'NIGHT' : 'DAY'}`, W - 24, 34);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
  ctx.fillText(G.timeLabel, W - 24, 62);
  ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText(`SCORE ${G.score}   KILLS ${G.kills}`, W - 24, 88);

  // Objective banner under the vitals.
  ctx.fillStyle = 'rgba(12,18,12,0.55)';
  roundRect(ctx, 12, 136, 348, 30, 8); ctx.fill();
  ctx.fillStyle = '#e8f2d8';
  ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(G.objective, 22, 152);

  // Bottom: inventory slots with counts and keys.
  const slots = ['wood', 'stone', 'berry', 'fiber'];
  const slotW = 86, gap = 10, totalW = slots.length * slotW + (slots.length - 1) * gap;
  const startX = (W - totalW) / 2, y = H - 66;
  ctx.fillStyle = 'rgba(12,18,12,0.55)';
  roundRect(ctx, startX - 12, y - 10, totalW + 24, 66, 12); ctx.fill();
  slots.forEach((kind, i) => {
    const x = startX + i * (slotW + gap);
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    roundRect(ctx, x, y, slotW, 46, 8); ctx.fill();
    ctx.strokeStyle = kind === 'berry' ? 'rgba(232,74,111,0.9)' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.5;
    roundRect(ctx, x, y, slotW, 46, 8); ctx.stroke();
    ctx.fillStyle = RESOURCE_COLORS[kind];
    ctx.beginPath(); ctx.arc(x + 16, y + 23, 8, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(RESOURCE_NAMES[kind], x + 30, y + 18);
    ctx.font = 'bold 17px "Trebuchet MS", sans-serif';
    ctx.fillText(`x${inv.items[kind] || 0}`, x + 30, y + 37);
  });
  ctx.fillStyle = '#fff';
  ctx.font = '13px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WASD move  •  E / click gather & attack  •  Q eat berry  •  B craft  •  Shift sprint  •  P pause', W / 2, H - 8);

  // Toasts.
  ctx.textAlign = 'center';
  G.toasts.forEach((t, i) => {
    ctx.globalAlpha = Math.max(0, Math.min(1, t.life / 0.8));
    ctx.fillStyle = 'rgba(12,18,12,0.75)';
    const tw = ctx.measureText(t.text).width + 28;
    roundRect(ctx, W / 2 - tw / 2, 178 + i * 34, tw, 28, 8); ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
    ctx.fillText(t.text, W / 2, 193 + i * 34);
    ctx.globalAlpha = 1;
  });

  if (G.craftOpen) drawCraftMenu(ctx, W, H, G);
  if (G.state === 'pause') drawCenterPanel(ctx, W, H, 'PAUSED', 'Press P to keep surviving.  B craft  •  M mute  •  R restart');
  if (G.state === 'title') drawTitle(ctx, W, H, G);
  if (G.state === 'over') drawGameOver(ctx, W, H, G);
}

function drawCraftMenu(ctx, W, H, G) {
  const pw = 520, ph = 300, x = (W - pw) / 2, y = (H - ph) / 2 - 20;
  ctx.fillStyle = 'rgba(8,12,8,0.88)';
  roundRect(ctx, x, y, pw, ph, 14); ctx.fill();
  ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 2;
  roundRect(ctx, x, y, pw, ph, 14); ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CRAFT & BUILD  —  press 1-5', x + 22, y + 36);
  ctx.font = '14px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#cfe0c0';
  ctx.fillText('Click a recipe or press its number key. Campfire & wall are placed in the world.', x + 22, y + 60);
  RECIPES.forEach((r, i) => {
    const ry = y + 78 + i * 42;
    const afford = G.inv.canAfford(r.cost);
    const owned = r.id !== 'campfire' && r.id !== 'wall' && G.inv.crafted[r.id];
    ctx.fillStyle = owned ? 'rgba(120,200,90,0.25)' : afford ? 'rgba(255,217,138,0.16)' : 'rgba(255,255,255,0.06)';
    roundRect(ctx, x + 16, ry, pw - 32, 36, 8); ctx.fill();
    ctx.fillStyle = afford || owned ? '#fff' : '#9aa39a';
    ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
    ctx.fillText(`[${r.key}]  ${r.name}`, x + 28, ry + 19);
    ctx.font = '14px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#cfe0c0';
    ctx.fillText(r.desc, x + 210, ry + 19);
    const cost = Object.entries(r.cost).map(([k, v]) => `${v} ${RESOURCE_NAMES[k]}`).join(' + ');
    ctx.textAlign = 'right';
    ctx.fillStyle = owned ? '#8fd97a' : afford ? '#ffd98a' : '#ff9a8a';
    ctx.fillText(owned ? 'OWNED' : cost, x + pw - 28, ry + 19);
    ctx.textAlign = 'left';
  });
}

function drawCenterPanel(ctx, W, H, title, sub) {
  ctx.fillStyle = 'rgba(5,8,5,0.6)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 44px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, W / 2, H / 2 - 10);
  ctx.fillStyle = '#fff';
  ctx.font = '18px "Trebuchet MS", sans-serif';
  ctx.fillText(sub, W / 2, H / 2 + 28);
}

function drawTitle(ctx, W, H, G) {
  ctx.fillStyle = 'rgba(5,8,5,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 64px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EMBERFALL VALE', W / 2, H / 2 - 96);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
  ctx.fillText('A valley where ember-storms fall at night. Survive. Build. Endure.', W / 2, H / 2 - 58);
  ctx.fillStyle = '#fff';
  ctx.font = '17px "Trebuchet MS", sans-serif';
  ctx.fillText('Gather wood, stone, berries and fiber  •  Craft an axe, spear, torch and campfire', W / 2, H / 2 - 16);
  ctx.fillText('Build walls before dark — shade wolves hunt at night and fear firelight.', W / 2, H / 2 + 10);
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
  ctx.fillText('Click or press ENTER to start  •  WASD move  •  E gather  •  B craft  •  Q eat', W / 2, H / 2 + 56);
  ctx.fillStyle = '#cfe0c0';
  ctx.font = '15px "Trebuchet MS", sans-serif';
  ctx.fillText('How long can you last in the Vale?', W / 2, H / 2 + 92);
}

function drawGameOver(ctx, W, H, G) {
  ctx.fillStyle = 'rgba(20,4,4,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ff6a5a';
  ctx.font = 'bold 56px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('THE VALE CLAIMS YOU', W / 2, H / 2 - 70);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
  ctx.fillText(`You survived ${G.day} day${G.day === 1 ? '' : 's'}  •  Score ${G.score}  •  ${G.kills} wolves slain  •  ${G.gathered} gathered`, W / 2, H / 2 - 22);
  ctx.font = '18px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText('Press R to try again — the ember-storms are waiting.', W / 2, H / 2 + 22);
}
