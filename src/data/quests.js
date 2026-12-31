// @broodisle-phase8
import { getGrowthStage } from './dragons.js';

export const ISLAND_HEART_POS = { x: 0, z: -15.2 };

export const ELEMENTAL_BEACONS = [
  { id: 'beacon_fire', element: 'fire', name: 'Caldera Fire Beacon', region: 'Ember Volcano', x: 65, z: -65 },
  { id: 'beacon_water', element: 'water', name: 'Cascade Water Beacon', region: 'Cascade Waterfalls', x: -66, z: 24 },
  { id: 'beacon_earth', element: 'earth', name: 'Druid Earth Beacon', region: 'Whispering Forest', x: -51, z: -42 },
  { id: 'beacon_air', element: 'air', name: 'Zephyr Air Beacon', region: 'Windswept Cliffs', x: 87, z: -10 },
  { id: 'beacon_frost', element: 'frost', name: 'Frostcrown Ice Beacon', region: 'Frostcrown Peak', x: -12, z: -90 },
  { id: 'beacon_light', element: 'light', name: 'Suncrest Light Beacon', region: 'Floating Sky Rocks', x: 24, y: 34.6, z: -45.5 },
  { id: 'beacon_shadow', element: 'shadow', name: 'Starlight Shadow Beacon', region: 'Starlight Caves', x: 69.5, y: 3.1, z: 69.5 }
];

export const ELEMENTAL_BARRIERS = [
  {
    id: 'barrier_ice_wall',
    name: 'Glacial Ice Wall',
    region: 'Frostcrown Peak',
    requiredElements: ['fire'],
    hint: 'Bring a Fire dragon to melt this thick glacial wall.',
    x: -4.5,
    z: -86.5,
    color: '#a8e0ff',
    rewards: [{ itemId: 'frostberry', qty: 3 }, { itemId: 'tide_pearl', qty: 2 }]
  },
  {
    id: 'barrier_lava_seal',
    name: 'Magma Crust Seal',
    region: 'Ember Volcano',
    requiredElements: ['water', 'frost'],
    hint: 'Bring a Water or Frost dragon to cool the magma crust.',
    x: 61.5,
    z: -68.5,
    color: '#ff7b3b',
    rewards: [{ itemId: 'warm_ember', qty: 3 }, { itemId: 'meadow_stone', qty: 4 }]
  },
  {
    id: 'barrier_cracked_boulder',
    name: 'Cracked Mossy Boulder',
    region: 'Whispering Forest',
    requiredElements: ['earth'],
    hint: 'Bring an Earth dragon to shatter this cracked boulder.',
    x: -59.5,
    z: -36.0,
    color: '#8a8275',
    rewards: [{ itemId: 'honey_apple', qty: 3 }, { itemId: 'driftwood', qty: 4 }]
  },
  {
    id: 'barrier_wind_gate',
    name: 'Gale-Locked Sky Gate',
    region: 'Windswept Cliffs',
    requiredElements: ['air'],
    hint: 'Bring an Air dragon to part the swirling cliff gale.',
    x: 92.0,
    z: 1.5,
    color: '#b8ecff',
    rewards: [{ itemId: 'star_fruit', qty: 2 }, { itemId: 'starlight_shard', qty: 2 }]
  },
  {
    id: 'barrier_shadow_mist',
    name: 'Umbral Mist Seal',
    region: 'Starlight Caves',
    requiredElements: ['light', 'shadow'],
    hint: 'Bring a Light or Shadow dragon to dispel the cavern mist.',
    x: 63.0,
    y: 3.1,
    z: 67.5,
    color: '#7c65b8',
    rewards: [{ itemId: 'moonshroom', qty: 3 }, { itemId: 'starlight_shard', qty: 2 }]
  }
];

export const VILLAGE_UPGRADES = [
  {
    id: 'greenhouse',
    name: 'Hatchery Greenhouse',
    icon: '🌿',
    desc: 'Warms all island nests automatically (+50% hatch speed).',
    cost: { driftwood: 4, meadow_stone: 3 },
    pos: { x: 8.5, z: -1.5 }
  },
  {
    id: 'lighthouse',
    name: 'Lookout Lighthouse',
    icon: '🗼',
    desc: 'Doubles raid warning time and spots raiders early on the Atlas.',
    cost: { driftwood: 3, meadow_stone: 5 },
    pos: { x: -10.5, z: -6.5 }
  },
  {
    id: 'training_ring',
    name: 'Dragon Training Ring',
    icon: '🎯',
    desc: 'Dragons set to Guard passively gain +4 XP & stamina every 10s.',
    cost: { driftwood: 5, meadow_stone: 3 },
    pos: { x: 1.8, z: 11.2 }
  },
  {
    id: 'trading_post',
    name: 'Island Trading Post',
    icon: '⛺',
    desc: 'Unlocks item trades: swap berries, wood & stone for rare catalysts.',
    cost: { driftwood: 4, meadow_stone: 4 },
    pos: { x: -8.8, z: 2.2 }
  }
];

export const TRADING_OFFERS = [
  { id: 'trade_ember', give: { driftwood: 2, meadow_stone: 2 }, get: { warm_ember: 2 }, label: '2 Hearth Embers' },
  { id: 'trade_pearl', give: { sunberry: 4 }, get: { tide_pearl: 2 }, label: '2 Tide Pearls' },
  { id: 'trade_shard', give: { meadow_stone: 3 }, get: { starlight_shard: 2 }, label: '2 Starlight Shards' },
  { id: 'trade_starfruit', give: { sunberry: 5, driftwood: 2 }, get: { star_fruit: 2 }, label: '2 Starlight Fruit' }
];

export const DRAGON_ACCESSORIES = {
  none: { id: 'none', name: 'None', icon: '—', unlockHint: 'Default' },
  explorer_scarf: {
    id: 'explorer_scarf',
    name: 'Explorer Scarf',
    icon: '🧣',
    unlockHint: 'Complete Chapter 1 (Hatch & raise a dragon)'
  },
  cloud_goggles: {
    id: 'cloud_goggles',
    name: 'Cloud Goggles',
    icon: '🥽',
    unlockHint: 'Complete Chapter 2 (Raise an Adult dragon)'
  },
  starlight_halo: {
    id: 'starlight_halo',
    name: 'Starlight Halo',
    icon: '✨',
    unlockHint: 'Complete a Breeding Contract with Mira'
  },
  captains_bandana: {
    id: 'captains_bandana',
    name: "Captain's Bandana",
    icon: '🏴‍☠️',
    unlockHint: 'Repel at least 1 Raider Invasion'
  },
  sun_crown: {
    id: 'sun_crown',
    name: 'Island Heart Crown',
    icon: '👑',
    unlockHint: 'Defeat Admiral Ironclaw’s Dreadnought'
  }
};

export const VILLAGE_NPCS = [
  {
    id: 'elder_rowan',
    name: 'Elder Rowan',
    role: 'Village Keeper',
    icon: '🧙‍♂️',
    x: -2.4,
    z: 0.4,
    robeColor: '#567d6a',
    accentColor: '#f0c46c',
    greeting: 'Welcome back, young keeper. The Island Heart watches over us all.'
  },
  {
    id: 'bram_builder',
    name: 'Bram the Builder',
    role: 'Master Carpenter',
    icon: '🔨',
    x: 7.4,
    z: 4.8,
    robeColor: '#a8643e',
    accentColor: '#f2d399',
    greeting: 'Give me Driftwood and Meadow Stone and I’ll fortify this whole village!'
  },
  {
    id: 'mira_geneticist',
    name: 'Mira the Keeper',
    role: 'Dragon Geneticist',
    icon: '🔬',
    x: 12.2,
    z: -7.2,
    robeColor: '#6d5c9c',
    accentColor: '#9be7f2',
    greeting: 'Every dragon carries a tapestry of traits—let’s see what your brood discovers!'
  }
];

// 6-Chapter Storyline: each chapter checks LIVE state so already-met objectives auto-complete!
export const STORY_CHAPTERS = [
  {
    id: 'ch1_first_companion',
    num: 1,
    title: 'First Spark',
    npc: 'Elder Rowan',
    desc: 'Find and hatch your first dragon egg in a cozy nest.',
    rewardText: '+2 Sunberries, +1 Hearth Ember & Explorer Scarf',
    rewards: [{ itemId: 'sunberry', qty: 2 }, { itemId: 'warm_ember', qty: 1 }],
    unlockAccessory: 'explorer_scarf',
    isMet: (s) => (s.dragons?.length || 0) >= 1
  },
  {
    id: 'ch2_take_flight',
    num: 2,
    title: 'Wings of Broodisle',
    npc: 'Elder Rowan',
    desc: 'Raise any dragon to Adult stage (260 XP) so it can soar.',
    rewardText: '+2 Honey Apples & Cloud Goggles',
    rewards: [{ itemId: 'honey_apple', qty: 2 }],
    unlockAccessory: 'cloud_goggles',
    isMet: (s) => (s.dragons || []).some((d) => getGrowthStage(d.xp).canRide)
  },
  {
    id: 'ch3_fortify_village',
    num: 3,
    title: 'Cozy Stronghold',
    npc: 'Bram the Builder',
    desc: 'Build at least 1 Defense (Tower/Wall) or Village Upgrade, and repel 1 Raid.',
    rewardText: '+3 Driftwood, +3 Stone & Captain’s Bandana',
    rewards: [{ itemId: 'driftwood', qty: 3 }, { itemId: 'meadow_stone', qty: 3 }],
    unlockAccessory: 'captains_bandana',
    isMet: (s) => {
      const built =
        (s.world.defenses?.towers?.length || 0) +
        (s.world.defenses?.walls?.length || 0) +
        (s.world.upgrades?.length || 0);
      return built >= 1 && (s.world.raid?.raidsRepelled || 0) >= 1;
    }
  },
  {
    id: 'ch4_new_generation',
    num: 4,
    title: 'Bloodline & Discovery',
    npc: 'Mira the Keeper',
    desc: 'Discover 5 Island Regions and hatch or breed at least 3 Dragons.',
    rewardText: '+2 Starlight Shards, +2 Tide Pearls',
    rewards: [{ itemId: 'starlight_shard', qty: 2 }, { itemId: 'tide_pearl', qty: 2 }],
    isMet: (s) =>
      (s.world.discoveredLandmarks?.length || 0) >= 5 && (s.dragons?.length || 0) >= 3
  },
  {
    id: 'ch5_seven_beacons',
    num: 5,
    title: 'Relight the Island Heart',
    npc: 'Elder Rowan',
    desc: 'Bring matching-element dragons to awaken all 7 Elemental Beacons across Broodisle.',
    rewardText: '+3 Starlight Fruit & Summons the Dreadnought Finale',
    rewards: [{ itemId: 'star_fruit', qty: 3 }],
    isMet: (s) => (s.world.story?.beaconsLit?.length || 0) >= ELEMENTAL_BEACONS.length
  },
  {
    id: 'ch6_dreadnought',
    num: 6,
    title: "Admiral Ironclaw's Dreadnought",
    npc: 'Elder Rowan',
    desc: 'Defeat Admiral Ironclaw’s Dreadnought airship above Home Village!',
    rewardText: 'Island Heart Crown 👑 & Endless Mastery Mode',
    rewards: [{ itemId: 'star_fruit', qty: 4 }, { itemId: 'warm_ember', qty: 3 }],
    unlockAccessory: 'sun_crown',
    isMet: (s) => Boolean(s.world.story?.dreadnoughtDefeated)
  }
];

// Mira's Breeding Contracts (also auto-complete if you already own a qualifying dragon!)
export const BREEDING_CONTRACTS = [
  {
    id: 'contract_gen2',
    title: 'First Legacy Hatchling',
    desc: 'Breed any Generation 2 dragon at the Brood Sanctuary.',
    rewardText: '+2 Starlight Shards & Starlight Halo ✨',
    rewards: [{ itemId: 'starlight_shard', qty: 2 }],
    unlockAccessory: 'starlight_halo',
    isMet: (s) => (s.dragons || []).some((d) => (d.generation || 1) >= 2)
  },
  {
    id: 'contract_feathered',
    title: 'Plumed Skyward Wings',
    desc: 'Have a dragon with Plumed Feather wings in your brood.',
    rewardText: '+2 Tide Pearls, +2 Honey Apples',
    rewards: [{ itemId: 'tide_pearl', qty: 2 }, { itemId: 'honey_apple', qty: 2 }],
    isMet: (s) => (s.dragons || []).some((d) => d.genes?.wingStyle === 'feathered')
  },
  {
    id: 'contract_mutation',
    title: 'Rare Genetic Spark',
    desc: 'Own any dragon with a Rare Mutation (Speckles, Golden Crest, or Iridescent Wings).',
    rewardText: '+3 Starlight Fruit',
    rewards: [{ itemId: 'star_fruit', qty: 3 }],
    isMet: (s) => (s.dragons || []).some((d) => Boolean(d.genes?.mutation))
  },
  {
    id: 'contract_five_elements',
    title: 'Elemental Harmony',
    desc: 'Collect at least 5 distinct Dragon Elements in your brood.',
    rewardText: '+2 Hearth Embers, +2 Tide Pearls, +2 Starlight Shards',
    rewards: [
      { itemId: 'warm_ember', qty: 2 },
      { itemId: 'tide_pearl', qty: 2 },
      { itemId: 'starlight_shard', qty: 2 }
    ],
    isMet: (s) => new Set((s.dragons || []).map((d) => d.element)).size >= 5
  }
];
