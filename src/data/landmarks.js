// @broodisle-phase4
import { normalizeGenes } from './genes.js';

export const LANDMARKS = [
  {
    id: 'magical_forest',
    name: 'Magical Forest',
    icon: '🌿',
    x: -10,
    z: 158,
    radius: 66,
    desc: 'An ancient 4-zone enchanted woodland with the Elder World-Tree, Whispering Brook, Fairy Ring, and Arcane Enchantment Altar.'
  },
  {
    id: 'sporeglow_marsh',
    name: 'Sporeglow Marsh',
    icon: '🍄',
    x: -132,
    z: -24,
    radius: 36,
    desc: 'A bioluminescent giant mushroom forest with a 6-plot Rare Treat Garden.'
  },
  {
    id: 'blossom_terraces',
    name: 'Blossom Terraces',
    icon: '🌸',
    x: 24,
    z: -148,
    radius: 38,
    desc: 'Tiered sakura hills, koi ponds, and a hilltop Tea Pavilion for brewing Dragon Elixirs.'
  },
  {
    id: 'slumber_sanctuary',
    name: 'Slumbering Sanctuary',
    icon: '🍂',
    x: 126,
    z: 42,
    radius: 38,
    desc: 'A golden-autumn eastern isle housing the Great Hibernation Cavern (12 elemental dragon nests).'
  },
  {
    id: 'home_village',
    name: 'Home Village',
    x: 0,
    z: 0,
    yHint: 1.4,
    radius: 15,
    icon: '🏡',
    color: '#e59a4c',
    element: 'fire',
    description: 'Your cozy cottage, Hearth Nest, and welcoming village green.'
  },
  {
    id: 'sunlit_meadow',
    name: 'Sunlit Meadow',
    x: -12.5,
    z: -15.5,
    yHint: 2.1,
    radius: 14,
    icon: '🌼',
    color: '#9ed164',
    element: 'earth',
    description: 'Rolling golden clover hills where butterflies and fireflies dance.'
  },
  {
    id: 'whispering_forest',
    name: 'Whispering Forest',
    x: -54,
    z: -40,
    yHint: 4.5,
    radius: 26,
    icon: '🌲',
    color: '#4c9452',
    element: 'earth',
    description: 'Ancient mossy woodland dotted with glowing storybook mushrooms.'
  },
  {
    id: 'cascade_waterfalls',
    name: 'Cascade Waterfalls',
    x: -70,
    z: 24,
    yHint: 2.0,
    radius: 24,
    icon: '💧',
    color: '#49b8d4',
    element: 'water',
    description: 'Twin sparkling falls tumbling into a misty turquoise plunge pool.'
  },
  {
    id: 'sunbeam_beach',
    name: 'Sunbeam Beach',
    x: 4,
    z: 96,
    yHint: 0.9,
    radius: 26,
    icon: '🏖️',
    color: '#f2cf7e',
    element: 'water',
    description: 'Warm sandy crescent bay lined with palms, shells, and calm swimmable water.'
  },
  {
    id: 'crystal_caves',
    name: 'Starlight Caves',
    x: 56,
    z: 56,
    yHint: 3.4,
    radius: 20,
    icon: '🔮',
    color: '#8872c4',
    element: 'shadow',
    description: 'A deep 3-room crystal cavern with a subterranean moonpool, glowing fungi, and an inner starlight sanctuary.'
  },
  {
    id: 'windswept_cliffs',
    name: 'Windswept Cliffs',
    x: 90,
    z: -6,
    yHint: 11.5,
    radius: 22,
    icon: '🪁',
    color: '#7cc6e8',
    element: 'air',
    description: 'Climbable terraced sea cliffs with crisp breezes and fluttering pennants.'
  },
  {
    id: 'frostcrown_peak',
    name: 'Frostcrown Peak',
    x: -8,
    z: -94,
    yHint: 22.0,
    radius: 26,
    icon: '❄️',
    color: '#a8d8ff',
    element: 'frost',
    description: 'Broodisle’s snow-dusted northern summit with crystal frost chimes.'
  },
  {
    id: 'ember_volcano',
    name: 'Ember Volcano',
    x: 68,
    z: -74,
    yHint: 24.0,
    radius: 26,
    icon: '🌋',
    color: '#e86843',
    element: 'fire',
    description: 'A slumbering volcanic peak cradling a warm glowing caldera pool.'
  },
  {
    id: 'sky_isles',
    name: 'Floating Sky Rocks',
    x: 24,
    z: -48,
    yHint: 36.0,
    radius: 24,
    altitudeMin: 20,
    icon: '☁️',
    color: '#ffe07d',
    element: 'light',
    description: 'Levitating mossy sky stones suspended above the clouds—best reached by dragon.'
  }
];

export const FLOATING_PLATFORMS = [
  { id: 'sky_main', x: 24, y: 34.5, z: -48, radius: 7.4, thickness: 4.8 },
  { id: 'sky_west', x: 9, y: 28.5, z: -42, radius: 4.8, thickness: 3.6 },
  { id: 'sky_east', x: 38, y: 31.0, z: -55, radius: 5.2, thickness: 3.9 },
  { id: 'sky_high', x: 20, y: 41.0, z: -61, radius: 4.4, thickness: 3.4 }
];

export const BIOME_EGG_TEMPLATES = [
  {
    id: 'egg_forest_03',
    name: 'Mossy Forest Egg',
    element: 'earth',
    location: 'forest',
    spawnPos: { x: -55, z: -38 },
    progress: 0,
    warmed: false,
    hatched: false,
    generation: 1,
    genes: normalizeGenes({
      paletteId: 'meadow_sage',
      wingStyle: 'rounded',
      hornStyle: 'antler',
      tailStyle: 'tuft',
      sizeId: 'sturdy',
      mutation: null
    }),
    parents: []
  },
  {
    id: 'egg_cliffs_04',
    name: 'Zephyr Cliff Egg',
    element: 'air',
    location: 'cliffs',
    spawnPos: { x: 88, z: -5 },
    progress: 0,
    warmed: false,
    hatched: false,
    generation: 1,
    genes: normalizeGenes({
      paletteId: 'snowberry_sky',
      wingStyle: 'feathered',
      hornStyle: 'curved',
      tailStyle: 'tuft',
      sizeId: 'petite',
      mutation: null
    }),
    parents: []
  },
  {
    id: 'egg_peak_05',
    name: 'Frostcrown Snow Egg',
    element: 'frost',
    location: 'peak',
    spawnPos: { x: -9, z: -91 },
    progress: 0,
    warmed: false,
    hatched: false,
    generation: 1,
    genes: normalizeGenes({
      paletteId: 'snowberry_sky',
      wingStyle: 'crystal',
      hornStyle: 'crown',
      tailStyle: 'star',
      sizeId: 'standard',
      mutation: null
    }),
    parents: []
  },
  {
    id: 'egg_cave_06',
    name: 'Starlight Cave Egg',
    element: 'shadow',
    location: 'cave',
    spawnPos: { x: 71.84, y: 3.66, z: 71.84 },
    progress: 0,
    warmed: false,
    hatched: false,
    generation: 1,
    genes: normalizeGenes({
      paletteId: 'twilight_plum',
      wingStyle: 'bat',
      hornStyle: 'curved',
      tailStyle: 'star',
      sizeId: 'standard',
      mutation: null
    }),
    parents: []
  },
  {
    id: 'egg_sky_07',
    name: 'Suncrest Sky Egg',
    element: 'light',
    location: 'sky',
    spawnPos: { x: 24, y: 34.7, z: -48 },
    progress: 0,
    warmed: false,
    hatched: false,
    generation: 1,
    genes: normalizeGenes({
      paletteId: 'sunflower_gold',
      wingStyle: 'feathered',
      hornStyle: 'crown',
      tailStyle: 'star',
      sizeId: 'majestic',
      mutation: 'golden_crest'
    }),
    parents: []
  }
];

export const WEATHER_TYPES = [
  { id: 'clear', name: 'Sunny Skies', nightName: 'Clear Starlight', icon: '☀️', nightIcon: '✨', fogMul: 1.0, lightMul: 1.0 },
  { id: 'breeze', name: 'Petal Breeze', nightName: 'Firefly Breeze', icon: '🍃', nightIcon: '🍃', fogMul: 0.96, lightMul: 0.98 },
  { id: 'mist', name: 'Golden Mist', nightName: 'Moonlit Mist', icon: '🌫️', nightIcon: '🌫️', fogMul: 0.68, lightMul: 0.88 },
  { id: 'drizzle', name: 'Sunshower', nightName: 'Soft Drizzle', icon: '🌦️', nightIcon: '🌧️', fogMul: 0.74, lightMul: 0.82 }
];
