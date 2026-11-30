// player.js — the survivor: movement, vitals, gathering and combat swing.
// One job: everything about the player character — position, health, hunger,
// stamina, facing, swing timing and eating.
export function createPlayer(x, y) {
  return {
    x, y, r: 16,
    vx: 0, vy: 0,
    facing: 0, // radians, toward mouse / movement
    hp: 100, maxHp: 100,
    hunger: 100, maxHunger: 100,
    stamina: 100, maxStamina: 100,
    speed: 185,
    swingTimer: 0, swingDur: 0.32, swingHitDone: false,
    gatherTimer: 0,
    hurtTimer: 0, hurtCooldown: 0,
    moving: false, sprinting: false,
    walkPhase: 0,
    weapon: 'hands',
    // Move with WASD, sprint on Shift (costs stamina). Returns distance moved.
    update(dt, axis, sprintKey) {
      this.sprinting = sprintKey && this.stamina > 5 && (axis.x !== 0 || axis.y !== 0);
      const speed = this.speed * (this.sprinting ? 1.55 : 1);
      this.vx = axis.x * speed;
      this.vy = axis.y * speed;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.x = Math.max(30, Math.min(2570, this.x));
      this.y = Math.max(50, Math.min(1770, this.y));
      this.moving = axis.x !== 0 || axis.y !== 0;
      if (this.moving) {
        this.walkPhase += dt * (this.sprinting ? 14 : 9);
        if (Math.abs(axis.x) > 0.1 || Math.abs(axis.y) > 0.1) this.facing = Math.atan2(axis.y, axis.x);
      }
      if (this.sprinting) this.stamina = Math.max(0, this.stamina - 22 * dt);
      else this.stamina = Math.min(this.maxStamina, this.stamina + 14 * dt);
      if (this.swingTimer > 0) this.swingTimer -= dt;
      if (this.gatherTimer > 0) this.gatherTimer -= dt;
      if (this.hurtCooldown > 0) this.hurtCooldown -= dt;
      if (this.hurtTimer > 0) this.hurtTimer -= dt;
    },
    startSwing() {
      if (this.swingTimer > 0) return false;
      this.swingTimer = this.swingDur;
      this.swingHitDone = false;
      return true;
    },
    swingProgress() {
      if (this.swingTimer <= 0) return -1;
      return 1 - this.swingTimer / this.swingDur;
    },
    // Weapon stats: reach, damage, arc.
    weaponStats() {
      if (this.weapon === 'spear') return { reach: 105, damage: 35, arc: 1.5, gatherMult: 1 };
      if (this.weapon === 'axe') return { reach: 82, damage: 25, arc: 1.9, gatherMult: 2 };
      return { reach: 62, damage: 9, arc: 2.1, gatherMult: 1 };
    },
    takeDamage(amount) {
      if (this.hurtCooldown > 0) return false;
      this.hp = Math.max(0, this.hp - amount);
      this.hurtCooldown = 0.7;
      this.hurtTimer = 0.35;
      return true;
    },
    eatBerry(inv) {
      if ((inv.items.berry || 0) < 1) return { ok: false, message: 'No berries — gather from bushes' };
      if (this.hunger >= 100 && this.hp >= 100) return { ok: false, message: 'Already full' };
      inv.items.berry -= 1;
      this.hunger = Math.min(this.maxHunger, this.hunger + 28);
      this.hp = Math.min(this.maxHp, this.hp + 6);
      return { ok: true, message: 'Ate a berry  +28 hunger' };
    },
    // Hunger drains over time; starving drains health instead.
    drainHunger(dt) {
      this.hunger = Math.max(0, this.hunger - dt * (100 / 260));
      if (this.hunger <= 0) this.hp = Math.max(0, this.hp - dt * 2.2);
    },
    healNearFire(dt) { this.hp = Math.min(this.maxHp, this.hp + dt * 2.5); },
    get alive() { return this.hp > 0; },
  };
}
