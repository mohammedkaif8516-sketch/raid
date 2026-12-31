// @broodisle-phase7
import { LIMITS } from '../config.js';
import { ELEMENTS } from '../data/dragons.js';
import { normalizeGenes, RARE_MUTATIONS } from '../data/genes.js';
import { isWildEggLocation } from '../entities/egg.js';

// 12 thematic wild nesting sites across every single biome of Broodisle
export const WILD_EGG_SITES = [
  {
    siteId: 'site_meadow',
    eggId: 'egg_meadow_01',
    name: 'Sunlit Meadow Egg',
    regionName: 'Sunlit Meadow',
    location: 'meadow',
    elements: ['fire', 'earth'],
    spawnPos: { x: -12.5, z: -15.5 },
    palettes: ['ember_peach', 'sunflower_gold'],
    wings: ['rounded', 'feathered'],
    horns: ['nub', 'curved'],
    tails: ['spade', 'tuft'],
    sizes: ['standard', 'petite'],
    mutationChance: 0.08
  },
  {
    siteId: 'site_pond',
    eggId: 'egg_pond_02',
    name: 'Lagoon Pond Egg',
    regionName: 'Home Pond',
    location: 'pond',
    elements: ['water'],
    spawnPos: { x: -18.2, z: 11.4 },
    palettes: ['lagoon_teal', 'snowberry_sky'],
    wings: ['feathered', 'rounded'],
    horns: ['curved', 'nub'],
    tails: ['fin', 'spade'],
    sizes: ['sturdy', 'standard'],
    mutationChance: 0.1
  },
  {
    siteId: 'site_forest',
    eggId: 'egg_forest_03',
    name: 'Mossy Forest Egg',
    regionName: 'Whispering Forest',
    location: 'forest',
    elements: ['earth'],
    spawnPos: { x: -55, z: -38 },
    palettes: ['meadow_sage', 'sunflower_gold'],
    wings: ['rounded', 'feathered'],
    horns: ['antler', 'nub'],
    tails: ['tuft', 'spade'],
    sizes: ['sturdy', 'majestic'],
    mutationChance: 0.12
  },
  {
    siteId: 'site_cliffs',
    eggId: 'egg_cliffs_04',
    name: 'Zephyr Cliff Egg',
    regionName: 'Windswept Cliffs',
    location: 'cliffs',
    elements: ['air'],
    spawnPos: { x: 88, z: -5 },
    palettes: ['snowberry_sky', 'sunflower_gold'],
    wings: ['feathered', 'bat'],
    horns: ['curved', 'crown'],
    tails: ['tuft', 'star'],
    sizes: ['petite', 'standard'],
    mutationChance: 0.14
  },
  {
    siteId: 'site_peak',
    eggId: 'egg_peak_05',
    name: 'Frostcrown Snow Egg',
    regionName: 'Frostcrown Peak',
    location: 'peak',
    elements: ['frost'],
    spawnPos: { x: -9, z: -91 },
    palettes: ['snowberry_sky', 'lagoon_teal'],
    wings: ['crystal', 'feathered'],
    horns: ['crown', 'antler'],
    tails: ['star', 'fin'],
    sizes: ['standard', 'majestic'],
    mutationChance: 0.16
  },
  {
    siteId: 'site_cave',
    eggId: 'egg_cave_06',
    name: 'Starlight Cave Egg',
    regionName: 'Starlight Caves',
    location: 'cave',
    elements: ['shadow'],
    spawnPos: { x: 71.84, y: 3.66, z: 71.84 },
    palettes: ['twilight_plum', 'snowberry_sky'],
    wings: ['bat', 'crystal'],
    horns: ['curved', 'crown'],
    tails: ['star', 'spade'],
    sizes: ['standard', 'sturdy'],
    mutationChance: 0.22,
    preferredMutation: 'starlight_speckles'
  },
  {
    siteId: 'site_sky_main',
    eggId: 'egg_sky_07',
    name: 'Suncrest Sky Egg',
    regionName: 'Floating Sky Rocks',
    location: 'sky',
    elements: ['light'],
    spawnPos: { x: 24, y: 34.7, z: -48 },
    palettes: ['sunflower_gold', 'ember_peach'],
    wings: ['feathered', 'crystal'],
    horns: ['crown', 'curved'],
    tails: ['star', 'tuft'],
    sizes: ['majestic', 'standard'],
    mutationChance: 0.24,
    preferredMutation: 'golden_crest'
  },
  // --- NEW Phase 7 Biome Eggs filling previously empty biomes ---
  {
    siteId: 'site_volcano',
    eggId: 'egg_volcano_08',
    name: 'Caldera Ember Egg',
    regionName: 'Ember Volcano',
    location: 'volcano',
    elements: ['fire'],
    spawnPos: { x: 68, z: -62.5 },
    palettes: ['ember_peach', 'sunflower_gold'],
    wings: ['bat', 'crystal'],
    horns: ['curved', 'crown'],
    tails: ['spade', 'star'],
    sizes: ['sturdy', 'majestic'],
    mutationChance: 0.2,
    preferredMutation: 'golden_crest'
  },
  {
    siteId: 'site_waterfalls',
    eggId: 'egg_waterfall_09',
    name: 'Cascade Mist Egg',
    regionName: 'Cascade Waterfalls',
    location: 'waterfalls',
    elements: ['water', 'air'],
    spawnPos: { x: -69.5, z: 31.2 },
    palettes: ['lagoon_teal', 'snowberry_sky'],
    wings: ['feathered', 'rounded'],
    horns: ['curved', 'antler'],
    tails: ['fin', 'tuft'],
    sizes: ['standard', 'sturdy'],
    mutationChance: 0.18,
    preferredMutation: 'iridescent_wings'
  },
  {
    siteId: 'site_beach',
    eggId: 'egg_beach_10',
    name: 'Sunbeam Tide Egg',
    regionName: 'Sunbeam Beach',
    location: 'beach',
    elements: ['water', 'light'],
    spawnPos: { x: 18.5, z: 92.0 },
    palettes: ['sunflower_gold', 'lagoon_teal'],
    wings: ['rounded', 'feathered'],
    horns: ['nub', 'crown'],
    tails: ['fin', 'spade'],
    sizes: ['petite', 'standard'],
    mutationChance: 0.16,
    preferredMutation: 'iridescent_wings'
  },
  {
    siteId: 'site_sky_high',
    eggId: 'egg_sky_high_11',
    name: 'Cloudspire Egg',
    regionName: 'High Sky Spire',
    location: 'sky_high',
    elements: ['air', 'light'],
    spawnPos: { x: 20, y: 41.25, z: -61 },
    palettes: ['sunflower_gold', 'snowberry_sky'],
    wings: ['crystal', 'feathered'],
    horns: ['crown', 'curved'],
    tails: ['star', 'tuft'],
    sizes: ['petite', 'majestic'],
    mutationChance: 0.25,
    preferredMutation: 'iridescent_wings'
  },
  {
    siteId: 'site_outer_shoal',
    eggId: 'egg_shoal_12',
    name: 'Starbound Shoal Egg',
    regionName: 'Hidden NW Shoal',
    location: 'shoal',
    elements: ['shadow', 'frost', 'light'],
    spawnPos: { x: -78, z: -66 },
    palettes: ['twilight_plum', 'lagoon_teal', 'meadow_sage'],
    wings: ['crystal', 'bat', 'feathered'],
    horns: ['antler', 'crown'],
    tails: ['star', 'fin'],
    sizes: ['standard', 'majestic'],
    mutationChance: 0.3,
    preferredMutation: 'iridescent_wings'
  }
];

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function createWildEggFromSite(site, customId = null, forceRareMutation = false) {
  const element = pick(site.elements);
  let mutation = null;
  if (forceRareMutation || Math.random() < (site.mutationChance || 0.12)) {
    const mutKeys = Object.keys(RARE_MUTATIONS);
    mutation = site.preferredMutation && Math.random() < 0.65 ? site.preferredMutation : pick(mutKeys);
  }

  return {
    id: customId || `egg_wild_${site.siteId}_${Date.now().toString(36)}`,
    siteId: site.siteId,
    name: site.name,
    element,
    location: site.location,
    spawnPos: { ...site.spawnPos },
    progress: 0,
    warmed: false,
    hatched: false,
    generation: 1,
    genes: normalizeGenes({
      paletteId: pick(site.palettes),
      wingStyle: pick(site.wings),
      hornStyle: pick(site.horns),
      tailStyle: pick(site.tails),
      sizeId: pick(site.sizes),
      mutation
    }),
    parents: []
  };
}

// Seeds the 5 new Phase 7 biome eggs cleanly into any new or existing save
export function seedPhase7BiomeEggs(state) {
  const newSiteIds = ['site_volcano', 'site_waterfalls', 'site_beach', 'site_sky_high', 'site_outer_shoal'];
  let added = 0;
  for (const sid of newSiteIds) {
    const site = WILD_EGG_SITES.find((s) => s.siteId === sid);
    if (!site) continue;
    const alreadyExists = state.eggs.some((e) => e.id === site.eggId || (e.siteId === sid && !e.hatched));
    if (!alreadyExists) {
      state.eggs.push(createWildEggFromSite(site, site.eggId, sid === 'site_outer_shoal'));
      added++;
    }
  }
  return added;
}

// Spawns 1 fresh wild egg on a random unoccupied biome site each new day (up to 4 active wild eggs)
export function maybeSpawnDailyWildEgg(state) {
  const activeWilds = state.eggs.filter((e) => !e.hatched && isWildEggLocation(e.location));
  if (activeWilds.length >= 4) return null;
  if (state.dragons.length >= LIMITS.maxDragons) return null;

  const occupiedLocs = new Set(activeWilds.map((e) => e.location));
  const candidates = WILD_EGG_SITES.filter((s) => !occupiedLocs.has(s.location) && s.siteId !== 'site_meadow' && s.siteId !== 'site_pond');
  if (!candidates.length) return null;

  const chosen = pick(candidates);
  const newEgg = createWildEggFromSite(chosen);
  state.eggs.push(newEgg);
  return { egg: newEgg, regionName: chosen.regionName };
}

// Spawns a guaranteed rare-mutation Starlight Sanctuary Egg on the Starlight Cave dais
export function spawnCaveSanctuaryEgg(state) {
  const caveSite = WILD_EGG_SITES.find((s) => s.siteId === 'site_cave');
  const existingWildAtDais = state.eggs.find((e) => !e.hatched && e.location === 'cave');
  if (existingWildAtDais) return null;

  const elemChoice = Math.random() < 0.5 ? 'shadow' : 'light';
  const elemSpec = ELEMENTS[elemChoice] || ELEMENTS.shadow;
  const egg = createWildEggFromSite(
    {
      ...caveSite,
      elements: [elemChoice],
      name: `Radiant ${elemSpec.name} Sanctuary Egg`
    },
    `egg_cave_blessed_${Date.now().toString(36)}`,
    true
  );
  state.eggs.push(egg);
  return egg;
}
