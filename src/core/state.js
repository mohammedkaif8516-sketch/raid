import { SAVE_KEY, SAVE_VERSION, WORLD } from '../config.js';
import { STARTER_EGG_TEMPLATE } from '../data/dragons.js';

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function detectDefaultGraphics() {
  const isTouch = typeof window !== 'undefined' &&
    ('ontouchstart' in window || navigator.maxTouchPoints > 0);
  const smallScreen = typeof window !== 'undefined' && window.innerWidth < 820;
  return isTouch || smallScreen ? 'low' : 'medium';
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
      nestEmbersUsed: 0
    },
    player: {
      pos: { x: 0.4, z: 5.5 },
      yaw: Math.PI,
      carryingEggId: null,
      inventory: {
        sunberry: 2,
        honey_apple: 0,
        warm_ember: 1,
        driftwood: 0,
        meadow_stone: 0
      }
    },
    eggs: [clone(STARTER_EGG_TEMPLATE)],
    dragons: [],
    selectedDragonId: null,
    tutorialStep: 0,
    // Tutorial steps:
    // 0: Find the glowing Sunlit Egg in the northwest meadow
    // 1: Carry the egg to the cozy Village Hearth Nest
    // 2: Wait for it to warm & hatch (press Warm or use a Hearth Ember)
    // 3: Greet your hatchling — Feed, Pet, or Play with it!
    // 4: Complete (banner hides gently)
    stats: {
      berriesPicked: 0,
      eggsHatched: 0,
      dragonCares: 0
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
      return {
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

  getActiveDragon() {
    const { dragons, selectedDragonId } = this.state;
    if (!dragons.length) return null;
    return dragons.find((d) => d.id === selectedDragonId) || dragons[0];
  }
}

export const store = new StateStore();
