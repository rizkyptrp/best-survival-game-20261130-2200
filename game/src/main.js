// main.js — Emberfall Vale: game state, loop and rules.
// One job: own the whole game — start/pause/over, the day-night clock,
// gathering, combat resolution, wolf spawning, scoring and the deterministic
// screenshot scenes (?scene=day|night|gather|fight).
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createWorld, DAY_LENGTH, WORLD_W, WORLD_H, daylightAt, isNight, timeLabel } from './world.js';
import { createPlayer } from './player.js';
import { createWolf, spawnNightPack } from './enemies.js';
import { createInventory, RECIPES, gatherYield } from './crafting.js';
import { createRenderer } from './render.js';
import { drawHud } from './hud.js';
import { makeRng } from './rng.js';

const canvas = document.getElementById('game');
const SEED = 1337;
const params = new URLSearchParams(window.location.search);
const scene = params.get('scene');

const G = {
  state: 'title',
  scene: scene || null,
  world: createWorld(SEED),
  worldW: WORLD_W,
  worldH: WORLD_H,
  player: createPlayer(WORLD_W / 2, WORLD_H / 2 + 60),
  inv: createInventory(),
  audio: createAudio(),
  input: createInput(canvas),
  renderer: createRenderer(canvas),
  wolves: [],
  floaters: [],
  burstParticles: [],
  toasts: [],
  camera: { x: 0, y: 0 },
  timeOfDay: 20, // seconds into the day
  day: 1,
  score: 0,
  kills: 0,
  gathered: 0,
  night: false,
  nightSpawned: false,
  craftOpen: false,
  animTime: 0,
  objective: 'Gather wood & stone — build a campfire before nightfall',
  nearestNode: null,
  rng: makeRng(SEED + 7),
  get timeLabel() { return timeLabel(this.timeOfDay); },
};

G.input.init();

function toast(text) {
  G.toasts.push({ text, life: 2.6 });
  if (G.toasts.length > 3) G.toasts.shift();
}
function floater(x, y, text, color) {
  G.floaters.push({ x, y, text, color: color || '#fff', life: 1.1 });
}
function burst(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.28, sp = 30 + Math.random() * 70;
    G.burstParticles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, size: 2 + Math.random() * 3, color, life: 0.5, maxLife: 0.5 });
  }
}

function startGame() {
  G.state = 'play';
  G.audio.ensure();
  toast('Day 1 — gather, craft, survive the night');
}

function resetGame() {
  G.world = createWorld(SEED);
  G.player = createPlayer(WORLD_W / 2, WORLD_H / 2 + 60);
  G.inv = createInventory();
  G.wolves = [];
  G.floaters = [];
  G.burstParticles = [];
  G.toasts = [];
  G.timeOfDay = 20;
  G.day = 1;
  G.score = 0;
  G.kills = 0;
  G.gathered = 0;
  G.night = false;
  G.nightSpawned = false;
  G.craftOpen = false;
  G.objective = 'Gather wood & stone — build a campfire before nightfall';
  G.state = 'play';
}

function gameOver() {
  G.state = 'over';
  G.audio.gameOver();
}

// --- Deterministic staged scenes for screenshots (?scene=...) ---
function stageScene(name) {
  G.state = 'play';
  const p = G.player;
  const put = (kind, x, y, hits) => {
    const n = { kind, x, y, id: 'staged-' + kind + x, hits: hits || 0, size: kind === 'tree' ? 34 : kind === 'rock' ? 28 : 20 };
    n.maxHits = kind === 'grass' ? 1 : kind === 'bush' ? 2 : 3;
    G.world.nodes.push(n);
    return n;
  };
  const camp = (x, y) => G.world.addStructure('campfire', x, y);
  const wall = (x, y) => G.world.addStructure('wall', x, y);
  const wolfAt = (x, y, hp) => { const w = createWolf(x, y, G.day); if (hp) w.hp = hp; G.wolves.push(w); return w; };
  p.x = 1300; p.y = 900; p.facing = -0.6;
  if (name === 'day') {
    G.timeOfDay = 30; G.day = 1;
    G.inv.items = { wood: 12, stone: 8, berry: 6, fiber: 5 };
    G.inv.crafted = { axe: true, spear: false, torch: true };
    p.weapon = 'axe'; p.hp = 92; p.hunger = 84; p.stamina = 88;
    camp(1230, 840); wall(1180, 780); wall(1240, 760); wall(1300, 770);
    put('tree', 1120, 1010); put('rock', 1460, 1020); put('bush', 1420, 800);
    wolfAt(1470, 850);
    G.score = 120; G.kills = 1; G.gathered = 14;
    G.objective = 'Campfire lit, walls up — the Vale is yours for now';
  } else if (name === 'night') {
    G.timeOfDay = 88; G.day = 2; G.night = true;
    G.inv.items = { wood: 6, stone: 4, berry: 3, fiber: 2 };
    G.inv.crafted = { axe: true, spear: true, torch: true };
    p.weapon = 'spear'; p.hp = 62; p.hunger = 48; p.stamina = 70;
    camp(1240, 850); wall(1190, 790); wall(1290, 775);
    wolfAt(1380, 800); wolfAt(1440, 990);
    G.score = 340; G.kills = 3; G.gathered = 31;
    G.objective = 'NIGHT — stay in the firelight, wolves fear the flame';
  } else if (name === 'gather') {
    G.timeOfDay = 26; G.day = 1;
    G.inv.items = { wood: 7, stone: 5, berry: 4, fiber: 3 };
    G.inv.crafted = { axe: true, spear: false, torch: false };
    p.weapon = 'axe'; p.hp = 100; p.hunger = 91; p.stamina = 95;
    p.x = 1180; p.y = 900;
    const tree = put('tree', 1240, 880, 1);
    put('rock', 1420, 1010); put('bush', 1080, 1020); put('grass', 1330, 1000);
    G.nearestNode = tree;
    camp(1080, 800);
    G.craftOpen = true;
    G.score = 60; G.gathered = 9;
    G.objective = 'Chop the ember-pine — then craft your axe upgrades';
  } else if (name === 'fight') {
    G.timeOfDay = 70; G.day = 2; G.night = false;
    G.inv.items = { wood: 4, stone: 2, berry: 2, fiber: 1 };
    G.inv.crafted = { axe: true, spear: true, torch: true };
    p.weapon = 'spear'; p.hp = 34; p.hunger = 41; p.stamina = 55;
    p.facing = 0.2;
    camp(1150, 820); wall(1100, 760);
    const w = wolfAt(1400, 900, 12);
    w.maxHp = 52;
    wolfAt(1540, 1020);
    p.swingTimer = 0.18; p.swingDur = 0.32;
    G.floaters.push({ x: 1400, y: 850, text: '-35', color: '#ffd94a', life: 1.1 });
    G.floaters.push({ x: 1430, y: 820, text: 'CRIT!', color: '#ff6a5a', life: 1.1 });
    burst(1390, 890, '#ffd94a', 10);
    G.score = 410; G.kills = 4; G.gathered = 36;
    G.objective = 'A shade wolf is on you — spear it and fall back to the fire!';
  }
  updateCamera(0);
  // Gather scene: shift the view so the player + tree sit left of the craft menu.
  if (name === 'gather') G.camera.x += 450;
}

function updateCamera(dt) {
  const W = canvas.width, H = canvas.height;
  const tx = Math.max(0, Math.min(WORLD_W - W, G.player.x - W / 2));
  const ty = Math.max(0, Math.min(WORLD_H - H, G.player.y - H / 2));
  if (dt === 0) { G.camera.x = tx; G.camera.y = ty; return; }
  G.camera.x += (tx - G.camera.x) * Math.min(1, dt * 6);
  G.camera.y += (ty - G.camera.y) * Math.min(1, dt * 6);
}

// --- Gathering & combat ---
function tryGather() {
  const p = G.player;
  const node = G.world.nearestNode(p.x, p.y, 78);
  if (!node || p.gatherTimer > 0) return;
  p.gatherTimer = 0.45;
  const hasAxe = G.inv.crafted.axe;
  const y = gatherYield(node.kind, hasAxe);
  node.hits++;
  G.inv.add(y.res, y.amount);
  G.gathered += y.amount;
  G.score += 2;
  floater(node.x, node.y - 30, `+${y.amount} ${y.res}`, '#8fd97a');
  burst(node.x, node.y - 10, '#c9a86a', 6);
  G.audio.chop();
  if (node.hits >= node.maxHits) {
    G.world.removeNode(node);
    toast(`${node.kind === 'tree' ? 'Ember-pine' : node.kind === 'rock' ? 'Stone' : node.kind === 'bush' ? 'Berry bush' : 'Fiber grass'} cleared`);
  }
}

function tryAttack() {
  const p = G.player;
  if (!p.startSwing()) return;
  G.audio.swing();
  const stats = p.weaponStats();
  const reach = stats.reach;
  setTimeout(() => {
    for (const w of [...G.wolves]) {
      const d = Math.hypot(w.x - p.x, w.y - p.y);
      if (d > reach + w.r) continue;
      const ang = Math.atan2(w.y - p.y, w.x - p.x);
      let diff = Math.abs(ang - p.facing);
      if (diff > Math.PI) diff = 2 * Math.PI - diff;
      if (diff > stats.arc) continue;
      const crit = Math.random() < 0.15;
      const dmg = crit ? Math.round(stats.damage * 1.6) : stats.damage;
      const dead = w.takeDamage(dmg);
      w.knockback(p.x, p.y, 46);
      floater(w.x, w.y - 26, crit ? `-${dmg} CRIT!` : `-${dmg}`, '#ffd94a');
      burst(w.x, w.y, '#ff6a5a', 8);
      G.audio.hit();
      if (dead) {
        G.wolves.splice(G.wolves.indexOf(w), 1);
        G.kills++;
        G.score += 25;
        G.inv.add('fiber', 1);
        floater(w.x, w.y - 40, '+25  +1 fiber', '#8fd97a');
        G.audio.wolfDie();
        toast('Shade wolf slain! +25 score');
      }
    }
  }, 90);
}

function craftByKey(key) {
  const recipe = RECIPES.find((r) => r.key === key);
  if (!recipe) return;
  const res = G.inv.craft(recipe, G.world, G.player.x, G.player.y, G.player.facing);
  if (res.ok) {
    G.audio.craft();
    toast(res.message);
    G.score += 10;
    if (recipe.id === 'axe' || recipe.id === 'spear') G.player.weapon = G.inv.bestWeapon();
  } else {
    G.audio.denied();
    toast(res.message);
  }
}

// --- Main update ---
function update(dt) {
  G.animTime += dt;
  const p = G.player;
  const inp = G.input;

  // Global keys.
  if (inp.wasPressed('m')) { const m = G.audio.toggleMute(); toast(m ? 'Sound muted' : 'Sound on'); }
  if (G.state === 'title') {
    if (inp.wasPressed('Enter', ' ') || inp.mouse.clicked) startGame();
    return;
  }
  if (G.state === 'over') {
    if (inp.wasPressed('r', 'Enter', ' ')) resetGame();
    return;
  }
  if (inp.wasPressed('p', 'Escape')) {
    G.state = G.state === 'pause' ? 'play' : 'pause';
    G.craftOpen = false;
  }
  if (G.state === 'pause') {
    if (inp.wasPressed('r')) resetGame();
    return;
  }
  if (inp.wasPressed('r')) resetGame();

  // Crafting menu.
  if (inp.wasPressed('b', 'Tab')) G.craftOpen = !G.craftOpen;
  if (G.craftOpen) {
    for (const r of RECIPES) if (inp.wasPressed(r.key)) craftByKey(r.key);
    if (inp.mouse.clicked) {
      const W = canvas.width, H = canvas.height;
      const pw = 520, ph = 300, x = (W - pw) / 2, y = (H - ph) / 2 - 20;
      const mx = inp.mouse.x, my = inp.mouse.y;
      RECIPES.forEach((r, i) => {
        const ry = y + 78 + i * 42;
        if (mx >= x + 16 && mx <= x + pw - 16 && my >= ry && my <= ry + 36) craftByKey(r.key);
      });
    }
  }

  // Face the mouse.
  const mwx = inp.mouse.x + G.camera.x, mwy = inp.mouse.y + G.camera.y;
  if (Math.hypot(mwx - p.x, mwy - p.y) > 30) p.facing = Math.atan2(mwy - p.y, mwx - p.x);

  // Movement.
  const axis = inp.moveAxis();
  p.update(dt, axis, inp.isDown('Shift'));
  p.weapon = G.inv.bestWeapon();

  // Day clock.
  const wasNight = G.night;
  G.timeOfDay += dt;
  if (G.timeOfDay >= DAY_LENGTH) {
    G.timeOfDay -= DAY_LENGTH;
    G.day++;
    G.score += 100;
    G.nightSpawned = false;
    G.world.dawnRegrow(G.rng);
    toast(`Day ${G.day} — you survived the night! +100`);
    G.audio.dawn();
  }
  G.night = isNight(G.timeOfDay);
  if (G.night && !wasNight) {
    G.audio.nightfall();
    toast('Night falls — shade wolves are coming!');
    G.objective = 'NIGHT — stay in the firelight, wolves fear the flame';
  }
  if (!G.night && wasNight) G.objective = 'Gather wood & stone — build a campfire before nightfall';
  if (G.night && !G.nightSpawned) {
    G.nightSpawned = true;
    G.wolves.push(...spawnNightPack(G.world, p, G.day, G.rng));
    toast(`${G.wolves.length} shade wolves stalk the dark…`);
  }

  // Vitals.
  p.drainHunger(dt);
  const fire = G.world.nearestCampfire(p.x, p.y);
  if (fire && fire.dist < 130) p.healNearFire(dt);
  if (p.hunger < 25 && Math.floor(G.animTime) % 5 === 0 && G.animTime % 1 < dt) toast('You are starving — eat berries (Q)');

  // Gather / attack.
  G.nearestNode = G.world.nearestNode(p.x, p.y, 78);
  if (inp.wasPressed('e')) tryGather();
  if (inp.mouse.clicked) {
    if (G.nearestNode && Math.hypot(G.nearestNode.x - mwx, G.nearestNode.y - mwy) < 60) tryGather();
    else tryAttack();
  }
  if (inp.wasPressed('q')) {
    const res = p.eatBerry(G.inv);
    if (res.ok) { G.audio.eat(); toast(res.message); }
    else { G.audio.denied(); toast(res.message); }
  }

  // Wolves.
  for (const w of [...G.wolves]) {
    const hit = w.update(dt, p, G.world, G.audio);
    if (hit && hit.hitPlayer) {
      if (p.takeDamage(hit.damage)) {
        G.audio.hurt();
        floater(p.x, p.y - 30, `-${hit.damage}`, '#ff6a5a');
        burst(p.x, p.y, '#ff6a5a', 8);
      }
    }
  }

  // Particles & floaters.
  for (const pt of [...G.burstParticles]) {
    pt.life -= dt;
    pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    if (pt.life <= 0) G.burstParticles.splice(G.burstParticles.indexOf(pt), 1);
  }
  for (const f of [...G.floaters]) {
    f.life -= dt; f.y -= 34 * dt;
    if (f.life <= 0) G.floaters.splice(G.floaters.indexOf(f), 1);
  }
  for (const t of [...G.toasts]) {
    t.life -= dt;
    if (t.life <= 0) G.toasts.splice(G.toasts.indexOf(t), 1);
  }

  updateCamera(dt);
  if (!p.alive) gameOver();
}

// --- Loop ---
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!G.scene) update(dt);
  else G.animTime += dt; // staged scenes: render only, world frozen
  G.renderer.render(G);
  drawHud(G.renderer.ctx, canvas.width, canvas.height, G);
  G.input.endFrame();
  requestAnimationFrame(frame);
}

if (scene) stageScene(scene);
else updateCamera(0); // stageScene already centres (and shifts) its own camera
window.__emberfall = G; // debug handle for play-testing
requestAnimationFrame(frame);
