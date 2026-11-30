// crafting.js — inventory, recipes and building for Emberfall Vale.
// One job: own the player's resources, the five recipes, and placing
// campfires and walls in the world. Every recipe spends one resource to
// answer a danger: axe gathers faster, spear fights, torch + campfire light
// the night, wall holds the wolves back.
export const RECIPES = [
  { id: 'axe', name: 'Wood Axe', desc: 'Chop 2x faster, +damage', cost: { wood: 2, stone: 1 }, key: '1' },
  { id: 'spear', name: 'Ember Spear', desc: 'Long reach, 35 dmg', cost: { wood: 3, stone: 1 }, key: '2' },
  { id: 'torch', name: 'Torch', desc: 'Light radius at night', cost: { wood: 1, fiber: 1 }, key: '3' },
  { id: 'campfire', name: 'Campfire', desc: 'Light + heals nearby', cost: { wood: 5, stone: 3 }, key: '4' },
  { id: 'wall', name: 'Wooden Wall', desc: 'Blocks shade wolves', cost: { wood: 4 }, key: '5' },
];

export const RESOURCE_NAMES = { wood: 'Wood', stone: 'Stone', berry: 'Berry', fiber: 'Fiber' };
export const RESOURCE_COLORS = { wood: '#b07a3e', stone: '#9aa3ad', berry: '#e84a6f', fiber: '#7ec850' };

export function createInventory() {
  return {
    items: { wood: 0, stone: 0, berry: 0, fiber: 0 },
    crafted: { axe: false, spear: false, torch: false },
    campfiresBuilt: 0,
    wallsBuilt: 0,
    add(kind, n) { this.items[kind] = (this.items[kind] || 0) + n; },
    canAfford(cost) {
      return Object.entries(cost).every(([k, v]) => (this.items[k] || 0) >= v);
    },
    spend(cost) {
      if (!this.canAfford(cost)) return false;
      for (const [k, v] of Object.entries(cost)) this.items[k] -= v;
      return true;
    },
    // Craft a recipe. Returns {ok, message, placed} — placed is a structure
    // kind when the recipe builds something in the world.
    craft(recipe, world, px, py, facing) {
      if (recipe.id === 'campfire' || recipe.id === 'wall') {
        if (!this.spend(recipe.cost)) return { ok: false, message: 'Not enough resources' };
        const ox = recipe.id === 'wall' ? Math.cos(facing) * 56 : 0;
        const oy = recipe.id === 'wall' ? Math.sin(facing) * 56 : 0;
        world.addStructure(recipe.id, px + ox, py + oy);
        if (recipe.id === 'campfire') this.campfiresBuilt++;
        else this.wallsBuilt++;
        return { ok: true, message: recipe.name + ' built!', placed: recipe.id };
      }
      if (this.crafted[recipe.id]) return { ok: false, message: 'Already crafted' };
      if (!this.spend(recipe.cost)) return { ok: false, message: 'Not enough resources' };
      this.crafted[recipe.id] = true;
      return { ok: true, message: recipe.name + ' crafted!', placed: null };
    },
    bestWeapon() {
      if (this.crafted.spear) return 'spear';
      if (this.crafted.axe) return 'axe';
      return 'hands';
    },
  };
}

// Gathering yield per node kind (axe doubles wood/stone yield speed via hits).
export function gatherYield(kind, hasAxe) {
  if (kind === 'tree') return { res: 'wood', amount: hasAxe ? 2 : 1 };
  if (kind === 'rock') return { res: 'stone', amount: hasAxe ? 2 : 1 };
  if (kind === 'bush') return { res: 'berry', amount: 2 };
  return { res: 'fiber', amount: 1 };
}
