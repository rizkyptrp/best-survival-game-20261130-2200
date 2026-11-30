// enemies.js — shade wolves, the night threat of Emberfall Vale.
// One job: spawn, chase, attack and die. Wolves fear campfire light, hunt
// harder each night, and telegraph with glowing eyes and a growl.
export function createWolf(x, y, day) {
  const hp = 40 + (day - 1) * 12;
  return {
    kind: 'wolf',
    x, y, r: 15,
    hp, maxHp: hp,
    speed: 118 + day * 7 + Math.random() * 14,
    damage: 9 + day,
    attackCooldown: 0,
    hitFlash: 0,
    growlTimer: 2 + Math.random() * 3,
    phase: Math.random() * 6.28,
    state: 'hunt',
    update(dt, player, world, audio) {
      if (this.attackCooldown > 0) this.attackCooldown -= dt;
      if (this.hitFlash > 0) this.hitFlash -= dt;
      if (this.growlTimer > 0) this.growlTimer -= dt;
      else { this.growlTimer = 5 + Math.random() * 4; if (audio) audio.growl(); }
      this.phase += dt * 6;
      const dx = player.x - this.x;
      const dy = player.y - this.y;
      const dist = Math.hypot(dx, dy) || 1;
      // Wolves shy away from a lit campfire unless very close to the player.
      const fire = world.nearestCampfire(this.x, this.y);
      let mx = dx / dist, my = dy / dist;
      if (fire && fire.dist < 150 && dist > 90) {
        const fx = this.x - fire.fire.x, fy = this.y - fire.fire.y;
        const fd = Math.hypot(fx, fy) || 1;
        mx = fx / fd; my = fy / fd;
      }
      // Walls block: push the wolf out of a wall's circle.
      for (const s of world.structures) {
        if (s.kind !== 'wall') continue;
        const wx = this.x - s.x, wy = this.y - s.y;
        const wd = Math.hypot(wx, wy);
        if (wd < 46 && wd > 0.01) { this.x = s.x + (wx / wd) * 46; this.y = s.y + (wy / wd) * 46; }
      }
      const sp = this.state === 'hunt' ? this.speed : this.speed * 0.4;
      this.x += mx * sp * dt;
      this.y += my * sp * dt;
      this.x = Math.max(30, Math.min(2570, this.x));
      this.y = Math.max(50, Math.min(1770, this.y));
      if (dist < this.r + player.r + 4 && this.attackCooldown <= 0) {
        this.attackCooldown = 1.1;
        return { hitPlayer: true, damage: this.damage };
      }
      return null;
    },
    takeDamage(amount) {
      this.hp -= amount;
      this.hitFlash = 0.18;
      return this.hp <= 0;
    },
    knockback(fromX, fromY, force) {
      const dx = this.x - fromX, dy = this.y - fromY;
      const d = Math.hypot(dx, dy) || 1;
      this.x += (dx / d) * force;
      this.y += (dy / d) * force;
    },
    get alive() { return this.hp > 0; },
  };
}

// Spawn the night's pack at the world edges, away from the player.
export function spawnNightPack(world, player, day, rng) {
  const count = Math.min(2 + day, 7);
  const wolves = [];
  for (let i = 0; i < count; i++) {
    let x, y, tries = 0;
    do {
      const edge = rng.int(0, 3);
      if (edge === 0) { x = rng.range(60, 2540); y = 70; }
      else if (edge === 1) { x = rng.range(60, 2540); y = 1730; }
      else if (edge === 2) { x = 60; y = rng.range(90, 1730); }
      else { x = 2540; y = rng.range(90, 1730); }
      tries++;
    } while (Math.hypot(x - player.x, y - player.y) < 420 && tries < 20);
    wolves.push(createWolf(x, y, day));
  }
  return wolves;
}
