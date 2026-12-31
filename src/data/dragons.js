import { normalizeGenes } from './genes.js';

export const ELEMENTS = {
  fire: {
    id: 'fire',
    name: 'Fire',
    color: '#ef6a42',
    accent: '#ffd166',
    emissive: '#ff7b3b',
    hatchCondition: 'Warmth (hearth nest or embers)',
    abilityName: 'Sunburst Puff',
    abilityDesc: 'Releases a warm golden spark cloud that pushes raiders back.'
  },
  water: {
    id: 'water',
    name: 'Water',
    color: '#3aa6c9',
    accent: '#9be7f2',
    emissive: '#4cd2e8',
    hatchCondition: 'Water (pond or waterfall shore)',
    abilityName: 'Tide Ripple',
    abilityDesc: 'Splashes a cleansing wave that slows nearby invaders.'
  },
  earth: {
    id: 'earth',
    name: 'Earth',
    color: '#6ea35a',
    accent: '#d4b483',
    emissive: '#8cc96b',
    hatchCondition: 'Meadow soil or forest moss',
    abilityName: 'Pebble Ward',
    abilityDesc: 'Raises a brief ring of mossy stones to shield allies.'
  },
  air: {
    id: 'air',
    name: 'Air',
    color: '#7cc6e8',
    accent: '#f7f3d4',
    emissive: '#a8e4ff',
    hatchCondition: 'High cliffs or floating rocks',
    abilityName: 'Gale Swoop',
    abilityDesc: 'Creates a playful updraft that boosts movement speed.'
  },
  frost: {
    id: 'frost',
    name: 'Frost',
    color: '#7fb3e6',
    accent: '#eef7ff',
    emissive: '#a3dcff',
    hatchCondition: 'Snowy peak chill',
    abilityName: 'Snowflake Chime',
    abilityDesc: 'Chills raiders into slow-motion snowdrifts.'
  },
  light: {
    id: 'light',
    name: 'Light',
    color: '#f5cb5c',
    accent: '#fff6cc',
    emissive: '#ffe082',
    hatchCondition: 'Sunlit hilltop shrine',
    abilityName: 'Dawn Halo',
    abilityDesc: 'Restores stamina and lifts nearby dragons’ spirits.'
  },
  shadow: {
    id: 'shadow',
    name: 'Shadow',
    color: '#6b5b95',
    accent: '#c3b1e1',
    emissive: '#9b7ede',
    hatchCondition: 'Moonlight or quiet caves',
    abilityName: 'Starlight Blink',
    abilityDesc: 'Dashes through a puff of stardust to startle raiders.'
  }
};

export const GROWTH_STAGES = [
  { id: 'hatchling', name: 'Hatchling', minXp: 0, scale: 0.62, headScale: 1.24, wingScale: 0.72, canRide: false, canBreed: false },
  { id: 'juvenile', name: 'Juvenile', minXp: 100, scale: 0.92, headScale: 1.06, wingScale: 0.95, canRide: false, canBreed: false },
  { id: 'adult', name: 'Adult', minXp: 260, scale: 1.32, headScale: 0.96, wingScale: 1.18, canRide: true, canBreed: true },
  { id: 'elder', name: 'Elder', minXp: 520, scale: 1.54, headScale: 0.94, wingScale: 1.28, canRide: true, canBreed: true }
];

export const TEMPERAMENTS = ['Gentle', 'Playful', 'Brave', 'Curious', 'Serene'];

export function getGrowthStage(xp) {
  let current = GROWTH_STAGES[0];
  for (const stage of GROWTH_STAGES) {
    if (xp >= stage.minXp) current = stage;
  }
  return current;
}

export function getNextGrowthStage(xp) {
  for (const stage of GROWTH_STAGES) {
    if (xp < stage.minXp) return stage;
  }
  return null;
}

export const STARTER_EGG_TEMPLATE = {
  id: 'egg_meadow_01',
  name: 'Sunlit Meadow Egg',
  element: 'fire',
  location: 'meadow', // 'meadow' | 'carried' | 'nest'
  progress: 0,
  warmed: false,
  hatched: false,
  genes: normalizeGenes({
    paletteId: 'ember_peach',
    wingStyle: 'rounded',
    hornStyle: 'nub',
    tailStyle: 'spade',
    sizeId: 'standard',
    mutation: null
  }),
  parents: []
};

export const POND_EGG_TEMPLATE = {
  id: 'egg_pond_02',
  name: 'Lagoon Pond Egg',
  element: 'water',
  location: 'pond',
  progress: 0,
  warmed: false,
  hatched: false,
  generation: 1,
  genes: normalizeGenes({
    paletteId: 'lagoon_teal',
    wingStyle: 'feathered',
    hornStyle: 'curved',
    tailStyle: 'fin',
    sizeId: 'sturdy',
    mutation: null
  }),
  parents: []
};

const DRAGON_NAME_POOL = {
  fire: ['Pip', 'Ember', 'Cinder', 'Sunny', 'Blaze'],
  water: ['Marina', 'Ripple', 'Brook', 'Coral', 'Dew'],
  earth: ['Moss', 'Pebble', 'Clover', 'Bramble', 'Fern'],
  air: ['Zephyr', 'Breeze', 'Skylark', 'Cloud', 'Plume'],
  frost: ['Flurry', 'Frosty', 'glimmer', 'Snowdrop', 'Chime'],
  light: ['Aurora', 'Dawn', 'Lumen', 'Sol', 'Halo'],
  shadow: ['Luna', 'Nova', 'Umbra', 'Starling', 'Velvet']
};

export function pickDragonName(element, usedNames = new Set(), count = 0) {
  const pool = DRAGON_NAME_POOL[element] || DRAGON_NAME_POOL.fire;
  for (const raw of pool) {
    const clean = raw.charAt(0).toUpperCase() + raw.slice(1);
    if (!usedNames.has(clean)) return clean;
  }
  return `Hatchling ${count + 1}`;
}

export function createDragonRecordFromEgg(egg, customName = 'Pip') {
  return {
    id: `dragon_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    name: customName,
    element: egg.element || 'fire',
    genes: normalizeGenes(egg.genes),
    xp: 0,
    hunger: 76,
    mood: 84,
    bond: 18,
    stamina: 100,
    resting: false,
    temperament: egg.temperamentHint || 'Curious',
    order: 'Follow',
    generation: egg.generation || 1,
    parents: egg.parents ? [...egg.parents] : [],
    parentNames: egg.parentNames ? [...egg.parentNames] : [],
    breedCooldown: 0,
    birthDay: 1,
    pos: { x: 4.8, z: 3.4 }
  };
}
