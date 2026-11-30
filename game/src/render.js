// render.js — draws the valley, its people and its night.
// One job: turn game state into pixels — terrain, nodes, structures, the
// player, wolves, particles, floating damage numbers, and the day/night
// lighting with campfire glow. No game logic lives here.
import { daylightAt, isNight } from './world.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  return {
    ctx, W, H,
    render(G) {
      const cam = G.camera;
      const t = G.timeOfDay;
      const light = daylightAt(t);
      const night = isNight(t);
      // Sky-tinted ground.
      const ground = ctx.createLinearGradient(0, 0, 0, H);
      if (light > 0.7) { ground.addColorStop(0, '#7fb069'); ground.addColorStop(1, '#5d8f4e'); }
      else if (light > 0.3) { ground.addColorStop(0, '#6a7a55'); ground.addColorStop(1, '#4a5a3e'); }
      else { ground.addColorStop(0, '#2c3550'); ground.addColorStop(1, '#1c2438'); }
      ctx.fillStyle = ground;
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      ctx.translate(-cam.x, -cam.y);
      this.drawGroundDetail(G);
      this.drawStructures(G);
      this.drawNodes(G);
      this.drawPlayer(G);
      this.drawWolves(G);
      this.drawParticles(G);
      this.drawFloaters(G);
      ctx.restore();

      // Night darkness + firelight.
      if (light < 0.95) {
        ctx.fillStyle = `rgba(6,8,24,${(0.95 - light) * 0.72})`;
        ctx.fillRect(0, 0, W, H);
        this.drawLights(G, light);
      }
      // Vignette for mood.
      const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 0.85);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(0,0,0,0.28)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);
    },
    drawGroundDetail(G) {
      const cam = G.camera;
      // World border: darker forest edge.
      ctx.fillStyle = 'rgba(20,40,20,0.5)';
      ctx.fillRect(0, 0, G.worldW, 46);
      ctx.fillRect(0, G.worldH - 46, G.worldW, 46);
      ctx.fillRect(0, 0, 46, G.worldH);
      ctx.fillRect(G.worldW - 46, 0, 46, G.worldH);
      for (const g of G.world.grassTufts) {
        if (g.x < cam.x - 40 || g.x > cam.x + this.W + 40 || g.y < cam.y - 40 || g.y > cam.y + this.H + 40) continue;
        ctx.strokeStyle = g.hue === 0 ? '#4c7a3d' : g.hue === 1 ? '#6a9a4a' : '#3d6a35';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(g.x - g.s, g.y); ctx.lineTo(g.x - g.s * 0.4, g.y - g.s);
        ctx.moveTo(g.x, g.y); ctx.lineTo(g.x, g.y - g.s - 2);
        ctx.moveTo(g.x + g.s, g.y); ctx.lineTo(g.x + g.s * 0.4, g.y - g.s);
        ctx.stroke();
      }
      for (const f of G.world.flowers) {
        if (f.x < cam.x - 20 || f.x > cam.x + this.W + 20 || f.y < cam.y - 20 || f.y > cam.y + this.H + 20) continue;
        ctx.fillStyle = f.color;
        ctx.beginPath(); ctx.arc(f.x, f.y, 3.5, 0, 6.29); ctx.fill();
        ctx.fillStyle = '#ffe9b0';
        ctx.beginPath(); ctx.arc(f.x, f.y, 1.5, 0, 6.29); ctx.fill();
      }
      // A winding dirt path through the camp clearing.
      ctx.strokeStyle = 'rgba(190,160,110,0.35)';
      ctx.lineWidth = 26; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(G.worldW / 2 - 300, G.worldH / 2 + 260);
      ctx.quadraticCurveTo(G.worldW / 2, G.worldH / 2 + 40, G.worldW / 2 + 320, G.worldH / 2 - 220);
      ctx.stroke();
    },
    drawNodes(G) {
      for (const n of G.world.nodes) {
        const dmg = n.hits / n.maxHits;
        if (n.kind === 'tree') {
          ctx.fillStyle = '#6b4a2a';
          ctx.fillRect(n.x - 6, n.y - 8, 12, 22);
          ctx.fillStyle = dmg > 0.5 ? '#5d8a3c' : '#3f7a2e';
          ctx.beginPath(); ctx.arc(n.x, n.y - 22, n.size, 0, 6.29); ctx.fill();
          ctx.fillStyle = '#4c9a3a';
          ctx.beginPath(); ctx.arc(n.x - n.size * 0.4, n.y - 30, n.size * 0.55, 0, 6.29); ctx.fill();
          ctx.beginPath(); ctx.arc(n.x + n.size * 0.4, n.y - 28, n.size * 0.5, 0, 6.29); ctx.fill();
          if (dmg > 0) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(n.x - 8, n.y - 4); ctx.lineTo(n.x + 8, n.y + 8); ctx.stroke(); }
        } else if (n.kind === 'rock') {
          ctx.fillStyle = '#8a929c';
          ctx.beginPath(); ctx.ellipse(n.x, n.y, n.size, n.size * 0.75, 0.3, 0, 6.29); ctx.fill();
          ctx.fillStyle = '#aab2bd';
          ctx.beginPath(); ctx.ellipse(n.x - 6, n.y - 6, n.size * 0.5, n.size * 0.35, 0.3, 0, 6.29); ctx.fill();
        } else if (n.kind === 'bush') {
          ctx.fillStyle = '#2e6b34';
          ctx.beginPath(); ctx.arc(n.x, n.y, n.size, 0, 6.29); ctx.fill();
          ctx.fillStyle = '#e84a6f';
          for (let i = 0; i < 5; i++) {
            const a = (i / 5) * 6.28 + 0.5;
            ctx.beginPath(); ctx.arc(n.x + Math.cos(a) * n.size * 0.55, n.y + Math.sin(a) * n.size * 0.55, 4, 0, 6.29); ctx.fill();
          }
        } else {
          ctx.strokeStyle = '#7ec850'; ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(n.x - 8, n.y + 6); ctx.lineTo(n.x - 4, n.y - 8);
          ctx.moveTo(n.x, n.y + 6); ctx.lineTo(n.x, n.y - 10);
          ctx.moveTo(n.x + 8, n.y + 6); ctx.lineTo(n.x + 4, n.y - 8);
          ctx.stroke();
        }
        // Prompt ring on the nearest gatherable node.
        if (G.nearestNode === n && G.state === 'play') {
          ctx.strokeStyle = 'rgba(255,217,138,0.95)'; ctx.lineWidth = 2.5;
          ctx.setLineDash([6, 5]);
          ctx.beginPath(); ctx.arc(n.x, n.y - 6, n.size + 14, 0, 6.29); ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#ffd98a';
          ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('E — gather', n.x, n.y - n.size - 22);
        }
      }
    },
    drawStructures(G) {
      for (const s of G.world.structures) {
        if (s.kind === 'campfire') {
          const fl = 1 + Math.sin(G.animTime * 7 + s.flicker) * 0.15;
          ctx.fillStyle = '#7a7a7a';
          ctx.beginPath(); ctx.ellipse(s.x, s.y + 6, 26, 12, 0, 0, 6.29); ctx.fill();
          ctx.strokeStyle = '#5d4030'; ctx.lineWidth = 5; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(s.x - 18, s.y + 2); ctx.lineTo(s.x + 18, s.y + 8); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(s.x + 18, s.y + 2); ctx.lineTo(s.x - 18, s.y + 8); ctx.stroke();
          ctx.fillStyle = '#ff9a2a';
          ctx.beginPath();
          ctx.moveTo(s.x, s.y - 26 * fl);
          ctx.quadraticCurveTo(s.x + 13, s.y - 6, s.x, s.y + 6);
          ctx.quadraticCurveTo(s.x - 13, s.y - 6, s.x, s.y - 26 * fl);
          ctx.fill();
          ctx.fillStyle = '#ffd94a';
          ctx.beginPath();
          ctx.moveTo(s.x, s.y - 14 * fl);
          ctx.quadraticCurveTo(s.x + 7, s.y - 2, s.x, s.y + 5);
          ctx.quadraticCurveTo(s.x - 7, s.y - 2, s.x, s.y - 14 * fl);
          ctx.fill();
        } else if (s.kind === 'wall') {
          ctx.fillStyle = '#8a5a2e';
          ctx.fillRect(s.x - 26, s.y - 34, 52, 40);
          ctx.fillStyle = '#a06a38';
          for (let i = -2; i <= 2; i++) ctx.fillRect(s.x + i * 11 - 4, s.y - 34, 8, 40);
          ctx.fillStyle = '#6b4a2a';
          ctx.fillRect(s.x - 28, s.y - 36, 56, 6);
          ctx.fillRect(s.x - 28, s.y + 2, 56, 6);
          ctx.fillStyle = 'rgba(255,255,255,0.12)';
          ctx.fillRect(s.x - 26, s.y - 34, 52, 6);
        }
      }
    },
    drawPlayer(G) {
      const p = G.player;
      const bob = p.moving ? Math.sin(p.walkPhase) * 2 : 0;
      const flash = p.hurtTimer > 0;
      ctx.save();
      ctx.translate(p.x, p.y + bob);
      // Shadow.
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath(); ctx.ellipse(0, 14 - bob, 14, 5, 0, 0, 6.29); ctx.fill();
      // Cloak body.
      ctx.fillStyle = flash ? '#ff8a7a' : '#3a6ea8';
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.quadraticCurveTo(13, -6, 11, 12);
      ctx.lineTo(-11, 12);
      ctx.quadraticCurveTo(-13, -6, 0, -18);
      ctx.fill();
      // Hood + face.
      ctx.fillStyle = flash ? '#ff8a7a' : '#2c568a';
      ctx.beginPath(); ctx.arc(0, -14, 10, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#ffd9a0';
      ctx.beginPath(); ctx.arc(Math.cos(p.facing) * 3, -14 + Math.sin(p.facing) * 3, 6, 0, 6.29); ctx.fill();
      // Eyes toward facing.
      ctx.fillStyle = '#1a1a1a';
      ctx.beginPath(); ctx.arc(Math.cos(p.facing) * 4 - 2, -15 + Math.sin(p.facing) * 2, 1.4, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.arc(Math.cos(p.facing) * 4 + 2, -13 + Math.sin(p.facing) * 2, 1.4, 0, 6.29); ctx.fill();
      // Weapon in hand.
      const prog = p.swingProgress();
      let armAngle = p.facing;
      if (prog >= 0) armAngle = p.facing - 1.1 + prog * 2.2;
      const hx = Math.cos(armAngle) * 14, hy = Math.sin(armAngle) * 14 - 4;
      ctx.strokeStyle = '#d8c49a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(hx, hy); ctx.stroke();
      if (p.weapon === 'axe') {
        ctx.fillStyle = '#9aa3ad';
        ctx.beginPath(); ctx.arc(hx + Math.cos(armAngle) * 8, hy + Math.sin(armAngle) * 8, 7, 0, 6.29); ctx.fill();
      } else if (p.weapon === 'spear') {
        ctx.strokeStyle = '#8a5a2e'; ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(hx - Math.cos(armAngle) * 12, hy - Math.sin(armAngle) * 12);
        ctx.lineTo(hx + Math.cos(armAngle) * 26, hy + Math.sin(armAngle) * 26);
        ctx.stroke();
        ctx.fillStyle = '#cfd6de';
        ctx.beginPath();
        ctx.moveTo(hx + Math.cos(armAngle) * 34, hy + Math.sin(armAngle) * 34);
        ctx.lineTo(hx + Math.cos(armAngle) * 24, hy + Math.sin(armAngle) * 24 - 4);
        ctx.lineTo(hx + Math.cos(armAngle) * 24, hy + Math.sin(armAngle) * 24 + 4);
        ctx.closePath(); ctx.fill();
      }
      // Torch flame in the off hand.
      if (G.inv.crafted.torch) {
        const tx = -Math.cos(p.facing) * 12, ty = -Math.sin(p.facing) * 12 - 2;
        ctx.fillStyle = '#ff9a2a';
        ctx.beginPath(); ctx.arc(tx, ty - 6, 5 + Math.sin(G.animTime * 9) * 1.2, 0, 6.29); ctx.fill();
        ctx.fillStyle = '#ffd94a';
        ctx.beginPath(); ctx.arc(tx, ty - 5, 2.6, 0, 6.29); ctx.fill();
      }
      ctx.restore();
      // Swing arc flash.
      if (prog >= 0) {
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y - 4, p.weaponStats().reach * 0.8, p.facing - 1.1 + prog * 2.2 - 0.5, p.facing - 1.1 + prog * 2.2 + 0.3);
        ctx.stroke();
      }
    },
    drawWolves(G) {
      for (const w of G.wolves) {
        const bob = Math.sin(w.phase) * 1.5;
        ctx.save();
        ctx.translate(w.x, w.y + bob);
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath(); ctx.ellipse(0, 12 - bob, 13, 4.5, 0, 0, 6.29); ctx.fill();
        const dir = Math.sign(G.player.x - w.x) || 1;
        // Rim-lit silhouette so the wolf reads even in full dark.
        ctx.fillStyle = w.hitFlash > 0 ? '#8a8a9a' : '#2e2e3a';
        ctx.strokeStyle = '#7a7ab0';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(0, 0, 17, 10, 0, 0, 6.29); ctx.fill(); ctx.stroke();
        // Head + ears.
        ctx.beginPath(); ctx.arc(dir * 14, -4, 8, 0, 6.29); ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(dir * 14 - 5, -10); ctx.lineTo(dir * 14 - 7, -18); ctx.lineTo(dir * 14 - 1, -12);
        ctx.moveTo(dir * 14 + 5, -10); ctx.lineTo(dir * 14 + 7, -18); ctx.lineTo(dir * 14 + 1, -12);
        ctx.fill();
        // Tail.
        ctx.strokeStyle = '#2e2e3a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-dir * 15, -2); ctx.lineTo(-dir * 24, -8 + Math.sin(w.phase * 0.7) * 3); ctx.stroke();
        // Glowing eyes — the threat reads at a glance.
        ctx.fillStyle = 'rgba(255,83,64,0.35)';
        ctx.beginPath(); ctx.arc(dir * 16, -6, 5, 0, 6.29); ctx.fill();
        ctx.beginPath(); ctx.arc(dir * 16, -2, 5, 0, 6.29); ctx.fill();
        ctx.fillStyle = '#ff5340';
        ctx.beginPath(); ctx.arc(dir * 16, -6, 2.6, 0, 6.29); ctx.fill();
        ctx.beginPath(); ctx.arc(dir * 16, -2, 2.6, 0, 6.29); ctx.fill();
        ctx.restore();
        // Health bar over hurt wolves.
        if (w.hp < w.maxHp) {
          ctx.fillStyle = 'rgba(0,0,0,0.6)';
          ctx.fillRect(w.x - 18, w.y - 30, 36, 6);
          ctx.fillStyle = '#ff5340';
          ctx.fillRect(w.x - 18, w.y - 30, 36 * Math.max(0, w.hp / w.maxHp), 6);
        }
      }
    },
    drawParticles(G) {
      // Drifting embers at night, fireflies at dusk.
      if (isNight(G.timeOfDay) || daylightAt(G.timeOfDay) < 0.5) {
        for (const e of G.world.embers) {
          const sx = ((e.x + G.animTime * e.drift) % G.worldW + G.worldW) % G.worldW;
          const sy = e.y - (G.animTime * e.v) % 200;
          if (sx < G.camera.x - 10 || sx > G.camera.x + W + 10 || sy < G.camera.y - 10 || sy > G.camera.y + H + 10) continue;
          const tw = 0.5 + 0.5 * Math.sin(G.animTime * 3 + e.phase);
          ctx.fillStyle = `rgba(255,${140 + Math.floor(60 * tw)},60,${0.35 + 0.5 * tw})`;
          ctx.beginPath(); ctx.arc(sx, sy, e.s, 0, 6.29); ctx.fill();
        }
      }
      for (const pt of G.burstParticles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, 6.29); ctx.fill();
        ctx.globalAlpha = 1;
      }
    },
    drawFloaters(G) {
      ctx.textAlign = 'center';
      for (const f of G.floaters) {
        ctx.globalAlpha = Math.max(0, Math.min(1, f.life / 0.5));
        ctx.fillStyle = f.color;
        ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
        ctx.fillText(f.text, f.x, f.y);
        ctx.globalAlpha = 1;
      }
    },
    drawLights(G, light) {
      // Cut light holes out of the darkness: campfires, torch, player.
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const lights = [];
      for (const s of G.world.campfires()) lights.push({ x: s.x, y: s.y, r: 190 + Math.sin(G.animTime * 6 + s.flicker) * 14 });
      if (G.inv.crafted.torch) lights.push({ x: G.player.x, y: G.player.y, r: 130 });
      lights.push({ x: G.player.x, y: G.player.y, r: 70 });
      for (const L of lights) {
        const sx = L.x - G.camera.x, sy = L.y - G.camera.y;
        if (sx < -L.r || sx > W + L.r || sy < -L.r || sy > H + L.r) continue;
        const g = ctx.createRadialGradient(sx, sy, 8, sx, sy, L.r);
        g.addColorStop(0, 'rgba(255,180,80,0.34)');
        g.addColorStop(0.6, 'rgba(255,140,50,0.13)');
        g.addColorStop(1, 'rgba(255,120,40,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(sx, sy, L.r, 0, 6.29); ctx.fill();
      }
      ctx.restore();
    },
  };
}
