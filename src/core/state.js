// @broodisle-phase3
import { SAVE_KEY, SAVE_VERSION, WORLD } from '../config.js';
import { POND_EGG_TEMPLATE, STARTER_EGG_TEMPLATE } from '../data/dragons.js';

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function detectDefaultGraphics() {
  const isTouch = typeof window !== 'undefined' &&
    ('ontouchstart' in window || navigator.maxTouchPoints > 0);
  const smallScreen = typeof window !== 'undefined' && window.innerWidth < 820;
  return isTouch || smallScreen ? 'low' : 'medium';
}

export function createDefaultNests() {
  return [
    { id: 'nest_hearth', name: 'Hearth Nest', kind: 'warmth', x: WORLD.nestPosition.x, z: WORLD.nestPosition.z },
    { id: 'nest_pond', name: 'Pond Lily Nest', kind: 'water', x: WORLD.pondNestPosition.x, z: WORLD.pondNestPosition.z },
    { id: 'nest_sanctuary', name: 'Moonlit Arch Nest', kind: 'moonlight', x: WORLD.sanctuaryPosition.x, z: WORLD.sanctuaryPosition.z }
  ];
}

export function createInitialState() {
  return {
    version: SAVE_VERSION,
    settings: {
      graphics: detectDefaultGraphics(),
      muted: false,
      difficulty: 'normal'
    },
    world: {
      day: 1,
      timeOfDay: WORLD.startTimeOfDay,
      nestEmbersUsed: 0,
      nests: createDefaultNests(),
      pondEggMigrated: true
    },
    player: {
      pos: { x: 0.4, z: 5.5 },
      yaw: Math.PI,
      carryingEggId: null,
      inventory: {
        sunberry: 3,
        honey_apple: 1,
        warm_ember: 2,
        driftwood: 2,
        meadow_stone: 2
      }
    },
    eggs: [clone(STARTER_EGG_TEMPLATE), clone(POND_EGG_TEMPLATE)],
    dragons: [],
    selectedDragonId: null,
    tutorialStep: 0,
    stats: {
      berriesPicked: 0,
      eggsHatched: 0,
      dragonCares: 0,
      dragonsBred: 0
    }
  };
}

class StateStore {
  constructor() {
    this.state = this.load();
    this.listeners = new Set();
  }

  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return createInitialState();
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== SAVE_VERSION) {
        return createInitialState();
      }
      const base = createInitialState();
      const merged = {
        ...base,
        ...parsed,
        settings: { ...base.settings, ...(parsed.settings || {}) },
        world: { ...base.world, ...(parsed.world || {}) },
        player: {
          ...base.player,
          ...(parsed.player || {}),
          inventory: { ...base.player.inventory, ...(parsed.player?.inventory || {}) }
        },
        stats: { ...base.stats, ...(parsed.stats || {}) }
      };

      // Safe Phase 3 migration for Phase 1 / Phase 2 saves
      if (!Array.isArray(merged.world.nests) || merged.world.nests.length < 3) {
        const existingIds = new Set((merged.world.nests || []).map((n) => n.id));
        const defaults = createDefaultNests();
        merged.world.nests = [...(merged.world.nests || [])];
        for (const dn of defaults) {
          if (!existingIds.has(dn.id)) merged.world.nests.push(dn);
        }
      }

      if (!Array.isArray(merged.eggs)) merged.eggs = [];
      for (const egg of merged.eggs) {
        if (egg.location === 'nest' && !egg.nestId) {
          egg.nestId = 'nest_hearth';
        }
      }

      if (!merged.world.pondEggMigrated) {
        const hasPondEgg = merged.eggs.some((e) => e.id === POND_EGG_TEMPLATE.id);
        if (!hasPondEgg && merged.dragons.length < 2) {
          merged.eggs.push(clone(POND_EGG_TEMPLATE));
        }
        merged.world.pondEggMigrated = true;
      }

      if (!Array.isArray(merged.dragons)) merged.dragons = [];
      for (const d of merged.dragons) {
        if (!Array.isArray(d.parents)) d.parents = [];
        if (typeof d.generation !== 'number') d.generation = 1;
        if (typeof d.breedCooldown !== 'number') d.breedCooldown = 0;
      }

      return merged;
    } catch {
      return createInitialState();
    }
  }

  save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.state));
      return true;
    } catch {
      return false;
    }
  }

  reset() {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // Ignore storage restrictions
    }
    this.state = createInitialState();
    this.notify();
    return this.state;
  }

  get() {
    return this.state;
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify() {
    for (const fn of this.listeners) {
      fn(this.state);
    }
  }

  addItem(itemId, qty = 1) {
    const inv = this.state.player.inventory;
    inv[itemId] = (inv[itemId] || 0) + qty;
    this.notify();
  }

  consumeItem(itemId, qty = 1) {
    const inv = this.state.player.inventory;
    if ((inv[itemId] || 0) < qty) return false;
    inv[itemId] -= qty;
    this.notify();
    return true;
  }

  getItemCount(itemId) {
    return this.state.player.inventory[itemId] || 0;
  }

  getDragonById(id) {
    return this.state.dragons.find((d) => d.id === id) || null;
  }

  getActiveDragon() {
    const { dragons, selectedDragonId } = this.state;
    if (!dragons.length) return null;
    return dragons.find((d) => d.id === selectedDragonId) || dragons[0];
  }
}

export const store = new StateStore();
