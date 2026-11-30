// world.js — the valley itself: terrain, resource nodes, structures.
// One job: generate the world deterministically from a seed, hold every node
// and built structure, and answer "what is near this point".
import { makeRng } from './rng.js';

export const WORLD_W = 2600;
export const WORLD_H = 1800;
export const DAY_LENGTH = 120; // seconds per full day

export function createWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    seed,
    nodes: [],
    structures: [],
    embers: [],
    grassTufts: [],
    flowers: [],
    init() {
      // Scatter resource nodes with clear spacing so the valley reads well.
      const place = (kind, count, minGap) => {
        let tries = 0;
        let placed = 0;
        while (placed < count && tries < count * 40) {
          tries++;
          const x = rng.range(120, WORLD_W - 120);
          const y = rng.range(140, WORLD_H - 120);
          if (this.nodes.some((n) => Math.hypot(n.x - x, n.y - y) < minGap)) continue;
          const base = { kind, x, y, id: placed + kind, hits: 0 };
          if (kind === 'tree') { base.maxHits = 3; base.size = rng.range(26, 40); }
          if (kind === 'rock') { base.maxHits = 3; base.size = rng.range(22, 34); }
          if (kind === 'bush') { base.maxHits = 2; base.size = rng.range(18, 24); }
          if (kind === 'grass') { base.maxHits = 1; base.size = rng.range(12, 16); }
          this.nodes.push(base);
          placed++;
        }
      };
      place('tree', 34, 150);
      place('rock', 22, 140);
      place('bush', 18, 130);
      place('grass', 26, 110);
      for (let i = 0; i < 320; i++) {
        this.grassTufts.push({ x: rng.range(40, WORLD_W - 40), y: rng.range(60, WORLD_H - 40), s: rng.range(6, 14), hue: rng.pick([0, 1, 2]) });
      }
      for (let i = 0; i < 46; i++) {
        this.flowers.push({ x: rng.range(60, WORLD_W - 60), y: rng.range(80, WORLD_H - 60), color: rng.pick(['#e86a8a', '#f2c14e', '#b78cf2', '#ff8c5a']) });
      }
      for (let i = 0; i < 70; i++) {
        this.embers.push({ x: rng.range(0, WORLD_W), y: rng.range(0, WORLD_H), s: rng.range(1.5, 3.5), v: rng.range(8, 26), drift: rng.range(-12, 12), phase: rng.range(0, 6.28) });
      }
    },
    nearestNode(x, y, maxDist) {
      let best = null; let bestD = maxDist;
      for (const n of this.nodes) {
        const d = Math.hypot(n.x - x, n.y - y);
        if (d < bestD) { bestD = d; best = n; }
      }
      return best;
    },
    removeNode(node) {
      const i = this.nodes.indexOf(node);
      if (i >= 0) this.nodes.splice(i, 1);
    },
    addStructure(kind, x, y) {
      const s = { kind, x, y, hp: kind === 'wall' ? 60 : 999, lit: kind === 'campfire', flicker: Math.random() * 6.28 };
      this.structures.push(s);
      return s;
    },
    campfires() { return this.structures.filter((s) => s.kind === 'campfire'); },
    nearestCampfire(x, y) {
      let best = null; let bestD = Infinity;
      for (const c of this.campfires()) {
        const d = Math.hypot(c.x - x, c.y - y);
        if (d < bestD) { bestD = d; best = c; }
      }
      return best ? { fire: best, dist: bestD } : null;
    },
    // Regrow a few nodes each dawn so the valley never runs dry.
    dawnRegrow(rng2) {
      const kinds = ['tree', 'rock', 'bush', 'grass'];
      for (let i = 0; i < 5; i++) {
        const kind = kinds[Math.floor(rng2.next() * kinds.length)];
        const x = rng2.range(120, WORLD_W - 120);
        const y = rng2.range(140, WORLD_H - 120);
        if (this.nodes.some((n) => Math.hypot(n.x - x, n.y - y) < 120)) continue;
        const base = { kind, x, y, id: 'regrow' + i + kind, hits: 0, size: kind === 'tree' ? 32 : kind === 'rock' ? 26 : kind === 'bush' ? 20 : 14 };
        base.maxHits = kind === 'grass' ? 1 : kind === 'bush' ? 2 : 3;
        this.nodes.push(base);
      }
    },
  };
  world.init();
  return world;
}

// Daylight factor 0..1 from seconds-into-day (0 = dawn). Night is dark.
export function daylightAt(t) {
  if (t < 8) return 0.25 + (t / 8) * 0.75;          // dawn
  if (t < 62) return 1;                              // day
  if (t < 74) return 1 - ((t - 62) / 12) * 0.9;      // dusk
  if (t < 108) return 0.1;                           // night
  return 0.1 + ((t - 108) / 12) * 0.9;               // pre-dawn
}

export function isNight(t) { return t >= 74 && t < 108; }
export function timeLabel(t) {
  const h = Math.floor((t / DAY_LENGTH) * 24);
  const m = Math.floor(((t / DAY_LENGTH) * 24 * 60) % 60);
  const hh = ((h + 6) % 24);
  return `${String(hh).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
