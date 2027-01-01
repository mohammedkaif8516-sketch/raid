// @broodisle-phase5
import { SAVE_KEY, SAVE_VERSION, WORLD } from '../config.js';
import { POND_EGG_TEMPLATE, STARTER_EGG_TEMPLATE } from '../data/dragons.js';
import { BIOME_EGG_TEMPLATES } from '../data/landmarks.js';
import { seedPhase7BiomeEggs } from '../systems/wildEggs.js';
import { CAVE_NEST_WORLD } from '../world/starlightCave.js';
import { WF_NEST_WORLD } from '../world/waterfallCave.js';
import { ensureStoryState } from '../systems/progression.js';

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
    { id: 'nest_sanctuary', name: 'Moonlit Arch Nest', kind: 'moonlight', x: WORLD.sanctuaryPosition.x, z: WORLD.sanctuaryPosition.z },
    { id: 'nest_cave_starlight', name: 'Starlight Cavern Nest', kind: 'moonlight', x: CAVE_NEST_WORLD.x, z: CAVE_NEST_WORLD.z },
    { id: 'nest_waterfall_grotto', name: 'Tidewater Grotto Nest', kind: 'water', x: WF_NEST_WORLD.x, z: WF_NEST_WORLD.z }
  ];
}

export function createInitialState() {
  return {
    version: SAVE_VERSION,
    settings: {
      graphics: detectDefaultGraphics(),
      muted: false,
      difficulty: 'normal',
      arrowFlightAltitude: true
    },
    world: {
      day: 1,
      timeOfDay: WORLD.startTimeOfDay,
      weather: 'clear',
      weatherTimer: 95,
      nestEmbersUsed: 0,
      nests: createDefaultNests(),
      discoveredLandmarks: ['home_village'],
      defenses: {
        villageHp: 100,
        villageMaxHp: 100,
        towers: [],
        walls: []
      },
      raid: {
        waveNumber: 0,
        nextRaidDay: 2,
        raidsRepelled: 0,
        stolenEggIds: []
      },
      caveMonoliths: [false, false, false],
      pondEggMigrated: true,
      biomeEggsMigrated: true,
      phase7EggsMigrated: false
    },
    player: {
      pos: { x: 0.4, z: 5.5 },
      yaw: Math.PI,
      carryingEggId: null,
      inventory: {
        sunberry: 3,
        honey_apple: 1,
        moonshroom: 0,
        frostberry: 0,
        star_fruit: 0,
        warm_ember: 2,
        tide_pearl: 0,
        starlight_shard: 0,
        driftwood: 4,
        meadow_stone: 4
      }
    },
    eggs: [
      clone(STARTER_EGG_TEMPLATE),
      clone(POND_EGG_TEMPLATE),
      ...BIOME_EGG_TEMPLATES.map((e) => clone(e))
    ],
    dragons: [],
    selectedDragonId: null,
    tutorialStep: 0,
    stats: {
      berriesPicked: 0,
      eggsHatched: 0,
      dragonCares: 0,
      dragonsBred: 0,
      raidersRepelled: 0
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
        world: {
          ...base.world,
          ...(parsed.world || {}),
          defenses: { ...base.world.defenses, ...(parsed.world?.defenses || {}) },
          raid: { ...base.world.raid, ...(parsed.world?.raid || {}) }
        },
        player: {
          ...base.player,
          ...(parsed.player || {}),
          inventory: { ...base.player.inventory, ...(parsed.player?.inventory || {}) }
        },
        stats: { ...base.stats, ...(parsed.stats || {}) }
      };

      if (!Array.isArray(merged.world.nests) || merged.world.nests.length < 3) {
        const existingIds = new Set((merged.world.nests || []).map((n) => n.id));
        merged.world.nests = [...(merged.world.nests || [])];
        for (const dn of createDefaultNests()) {
          if (!existingIds.has(dn.id)) merged.world.nests.push(dn);
        }
      }

      if (!Array.isArray(merged.world.discoveredLandmarks) || !merged.world.discoveredLandmarks.length) {
        merged.world.discoveredLandmarks = ['home_village'];
      }
      if (!merged.world.weather) merged.world.weather = 'clear';
      if (typeof merged.world.weatherTimer !== 'number') merged.world.weatherTimer = 95;
      if (!Array.isArray(merged.world.defenses.towers)) merged.world.defenses.towers = [];
      if (!Array.isArray(merged.world.defenses.walls)) merged.world.defenses.walls = [];
      if (!Array.isArray(merged.world.raid.stolenEggIds)) merged.world.raid.stolenEggIds = [];

      if (!Array.isArray(merged.eggs)) merged.eggs = [];
      for (const egg of merged.eggs) {
        if (egg.location === 'nest' && !egg.nestId) egg.nestId = 'nest_hearth';
        // Recover any egg stuck mid-raider-carry on reload
        if (egg.location === 'raider_carried') {
          egg.location = 'nest';
          egg.nestId = egg.previousNestId || 'nest_hearth';
        }
      }

      if (!merged.world.pondEggMigrated) {
        if (!merged.eggs.some((e) => e.id === POND_EGG_TEMPLATE.id)) {
          merged.eggs.push(clone(POND_EGG_TEMPLATE));
        }
        merged.world.pondEggMigrated = true;
      }

      if (!merged.world.biomeEggsMigrated) {
        for (const tpl of BIOME_EGG_TEMPLATES) {
          if (!merged.eggs.some((e) => e.id === tpl.id)) {
            merged.eggs.push(clone(tpl));
          }
        }
        merged.world.biomeEggsMigrated = true;
      }

      const caveEgg = merged.eggs.find((e) => e.id === 'egg_cave_06' && e.location === 'cave');
      if (caveEgg) {
        caveEgg.spawnPos = { x: 71.84, y: 3.66, z: 71.84 };
      }

      if (!Array.isArray(merged.world.caveMonoliths) || merged.world.caveMonoliths.length !== 3) {
        merged.world.caveMonoliths = [false, false, false];
      }
      if (!merged.world.nests.some((n) => n.id === 'nest_cave_starlight')) {
        merged.world.nests.push({
          id: 'nest_cave_starlight',
          name: 'Starlight Cavern Nest',
          kind: 'moonlight',
          x: CAVE_NEST_WORLD.x,
          z: CAVE_NEST_WORLD.z
        });
      }
      if (!merged.world.gardenPlots) merged.world.gardenPlots = {};
      if (!merged.world.forestState) {
        merged.world.forestState = { runesActivated: [], veyraMet: false, wispsCaught: 0, blessingsBestowed: 0 };
      }
      if (!merged.world.outerStats) {
        merged.world.outerStats = { gardenHarvests: 0, teasBrewed: 0, storedEggsHatched: 0, claimedOuterObjectives: [] };
      }
      if (!merged.world.nests.some((n) => n.id === 'nest_waterfall_grotto')) {
        merged.world.nests.push({
          id: 'nest_waterfall_grotto',
          name: 'Tidewater Grotto Nest',
          kind: 'water',
          x: WF_NEST_WORLD.x,
          z: WF_NEST_WORLD.z
        });
      }
      if (!merged.world.phase7EggsMigrated) {
        seedPhase7BiomeEggs(merged);
        merged.world.phase7EggsMigrated = true;
      }

      if (!Array.isArray(merged.dragons)) merged.dragons = [];
      for (const d of merged.dragons) {
        if (!Array.isArray(d.parents)) d.parents = [];
        if (typeof d.generation !== 'number') d.generation = 1;
        if (typeof d.breedCooldown !== 'number') d.breedCooldown = 0;
        if (typeof d.hp !== 'number') d.hp = 100;
        if (typeof d.maxHp !== 'number') d.maxHp = 100;
        if (typeof d.injured !== 'boolean') d.injured = false;
        if (!d.accessory) d.accessory = 'none';
        if (typeof d.hibernatingNestId === 'undefined') d.hibernatingNestId = null;
      }

      ensureStoryState(merged);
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
    for (const fn of this.listeners) fn(this.state);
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
