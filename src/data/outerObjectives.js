// @broodisle-phase13
export const OUTER_ISLE_CONTRACTS = [
  {
    id: 'obj_forest_welcome',
    icon: '🌿',
    title: 'Into the Enchanted Woods',
    desc: 'Discover the Magical Forest across the Southern Sea and speak with Sylvan Keeper Veyra.',
    rewardText: '2× Wisp Essence + 2× Honey Apple',
    rewards: [
      { itemId: 'wisp_essence', qty: 2 },
      { itemId: 'honey_apple', qty: 2 }
    ],
    evaluate(state) {
      const discovered = (state.world?.discoveredLandmarks || []).includes('magical_forest');
      const met = Boolean(state.world?.forestState?.veyraMet);
      return {
        done: discovered && met,
        progressText: `Forest: ${discovered ? 'Found' : 'Unfound'} · Veyra: ${met ? 'Spoken' : 'Not yet'}`
      };
    }
  },
  {
    id: 'obj_wisp_catcher',
    icon: '✨',
    title: 'Wisp Catcher',
    desc: 'Catch 6 drifting Arcane Wisps across the Magical Forest glades, brook, and Elder World-Tree.',
    rewardText: '2× Starlight Shard + 1× Starlight Fruit',
    rewards: [
      { itemId: 'starlight_shard', qty: 2 },
      { itemId: 'star_fruit', qty: 1 }
    ],
    evaluate(state) {
      const caught = state.world?.forestState?.wispsCaught || 0;
      return {
        done: caught >= 6,
        progressText: `Wisps Caught: ${Math.min(caught, 6)}/6`
      };
    }
  },
  {
    id: 'obj_awaken_glade',
    icon: '🪨',
    title: 'Awakening the Glade',
    desc: 'Activate all 3 Ancient Rune Stones hidden in the Magical Forest to awaken the Enchantment Altar.',
    rewardText: '3× Wisp Essence + 2× Moonshroom',
    rewards: [
      { itemId: 'wisp_essence', qty: 3 },
      { itemId: 'moonshroom', qty: 2 }
    ],
    evaluate(state) {
      const count = (state.world?.forestState?.runesActivated || []).length;
      return {
        done: count >= 3,
        progressText: `Rune Stones Awakened: ${Math.min(count, 3)}/3`
      };
    }
  },
  {
    id: 'obj_elder_blessing',
    icon: '🔮',
    title: 'Blessing of the Elder Tree',
    desc: 'Bestow 2 Arcane Blessings on your dragons at the Enchantment Altar in the Sunken Rune Ruins.',
    rewardText: '+180 XP & +25 Bond (Active Dragon) + 1× Starlight Fruit',
    xpBonus: 180,
    bondBonus: 25,
    rewards: [{ itemId: 'star_fruit', qty: 1 }],
    evaluate(state) {
      const count = state.world?.forestState?.blessingsBestowed || 0;
      return {
        done: count >= 2,
        progressText: `Blessings Bestowed: ${Math.min(count, 2)}/2`
      };
    }
  },
  {
    id: 'obj_slumber_keeper',
    icon: '🍂',
    title: 'The Slumbering Keeper',
    desc: 'Discover Slumbering Sanctuary and tuck 2 dragons into their matching elemental hibernation nests.',
    rewardText: '2× Starlight Shard + 2× Honey Apple',
    rewards: [
      { itemId: 'starlight_shard', qty: 2 },
      { itemId: 'honey_apple', qty: 2 }
    ],
    evaluate(state) {
      const discovered = (state.world?.discoveredLandmarks || []).includes('slumber_sanctuary');
      const hibernating = (state.dragons || []).filter((d) => Boolean(d.hibernatingNestId)).length;
      const done = discovered && hibernating >= 2;
      return {
        done,
        progressText: `Island: ${discovered ? 'Found' : 'Unfound'} · Hibernating: ${Math.min(hibernating, 2)}/2`
      };
    }
  },
  {
    id: 'obj_cradle_mysteries',
    icon: '🔮',
    title: 'Cradle of Mysteries',
    desc: 'Inspect a Mystery Bred Egg and store 2 eggs on the Egg Cradle Tree (or hatch 1 stored egg).',
    rewardText: '2× Moonshroom + 2× Frostberry',
    rewards: [
      { itemId: 'moonshroom', qty: 2 },
      { itemId: 'frostberry', qty: 2 }
    ],
    evaluate(state) {
      const treeEggs = (state.eggs || []).filter((e) => !e.hatched && e.location === 'egg_tree').length;
      const hatched = state.world?.outerStats?.storedEggsHatched || 0;
      const done = treeEggs >= 2 || hatched >= 1;
      return {
        done,
        progressText: `On Tree: ${Math.min(treeEggs, 2)}/2 · Hatched from Nest/Tree: ${hatched}`
      };
    }
  },
  {
    id: 'obj_sporeglow_botanist',
    icon: '🍄',
    title: 'Sporeglow Botanist',
    desc: 'Discover Sporeglow Marsh and harvest 3 mature crops from the 6-plot Rare Treat Garden.',
    rewardText: '1× Starlight Fruit + 2× Moonshroom',
    rewards: [
      { itemId: 'star_fruit', qty: 1 },
      { itemId: 'moonshroom', qty: 2 }
    ],
    evaluate(state) {
      const discovered = (state.world?.discoveredLandmarks || []).includes('sporeglow_marsh');
      const harvests = state.world?.outerStats?.gardenHarvests || 0;
      const done = discovered && harvests >= 3;
      return {
        done,
        progressText: `Marsh: ${discovered ? 'Found' : 'Unfound'} · Harvested: ${Math.min(harvests, 3)}/3`
      };
    }
  },
  {
    id: 'obj_tea_master',
    icon: '🌸',
    title: "The Tea Master's Brew",
    desc: 'Discover Blossom Terraces and brew 2 Dragon Elixirs at the hilltop Tea Pavilion.',
    rewardText: '+150 XP & +20 Bond (Active Dragon) + 2× Honey Apple',
    xpBonus: 150,
    bondBonus: 20,
    rewards: [{ itemId: 'honey_apple', qty: 2 }],
    evaluate(state) {
      const discovered = (state.world?.discoveredLandmarks || []).includes('blossom_terraces');
      const brews = state.world?.outerStats?.teasBrewed || 0;
      const done = discovered && brews >= 2;
      return {
        done,
        progressText: `Terraces: ${discovered ? 'Found' : 'Unfound'} · Brewed: ${Math.min(brews, 2)}/2`
      };
    }
  },
  {
    id: 'obj_grand_cartographer',
    icon: '🗺️',
    title: 'Cartographer of the Outer Isles',
    desc: 'Discover all 3 Outer Isles (Slumbering Sanctuary, Sporeglow Marsh, Blossom Terraces) & 5+ total landmarks.',
    rewardText: '1× Starlight Fruit + 2× Tide Pearl + 2× Starlight Shard',
    rewards: [
      { itemId: 'star_fruit', qty: 1 },
      { itemId: 'tide_pearl', qty: 2 },
      { itemId: 'starlight_shard', qty: 2 }
    ],
    evaluate(state) {
      const found = state.world?.discoveredLandmarks || [];
      const outerIds = ['slumber_sanctuary', 'sporeglow_marsh', 'blossom_terraces'];
      const outerCount = outerIds.filter((id) => found.includes(id)).length;
      const done = outerCount === 3 && found.length >= 5;
      return {
        done,
        progressText: `Outer Isles: ${outerCount}/3 · Total Landmarks: ${found.length}/5`
      };
    }
  }
];

export const OUTER_CODEX_LORE = [
  {
    icon: '🌿',
    title: 'Magical Forest (South, x: -10, z: 158 — 68m Woodland)',
    body: '4 Sub-Zones: Rune-Gate Glade (Sylvan Keeper Veyra), Whispering Brook & Fairy Ring (fast-travel from Home Village x: -16, z: 14), the Elder World-Tree, and Sunken Rune Ruins. Awaken all 3 Ancient Rune Stones (Glade, Brook, Ruins) and catch drifting Arcane Wisps (+1 Wisp Essence, respawns 45s) to unlock Dragon Blessings: Swiftwing (Stamina + 60 XP), Heartwood (+25 Max HP + 20 Bond), and Starweaver (+140 XP + 30 Bond).'
  },
  {
    icon: '🍂',
    title: 'Slumbering Sanctuary (East, x: 148, z: 42)',
    body: 'A golden-autumn isle housing the 52m Great Hibernation Cavern (12 element-matched nests). Hibernating dragons freeze all stats, drift Zzz motes, and free up active roster slots.'
  },
  {
    icon: '🔮',
    title: 'Purple Breeding Nest & 8-Branch Egg Cradle Tree',
    body: 'Bred eggs rest in the Purple Breeding Nest with a ? aura without auto-hatching. Inspect their Element & Traits, then hatch immediately or store up to 8 eggs on the Egg Cradle Tree in Home Village.'
  },
  {
    icon: '🍄',
    title: 'Sporeglow Marsh (West, x: -132, z: -24)',
    body: 'A bioluminescent mushroom forest with a 6-plot Rare Treat Garden. Planting uses 1 treat from your bag and harvests +2 after 45s. Seeds: Honey Apple (Meadow), Frostberry (Frostpeak/Tidewater), Moonshroom (Starlight Cave), Starlight Fruit (Chests/Barriers).'
  },
  {
    icon: '🌸',
    title: 'Blossom Terraces (North, x: 24, z: -148)',
    body: 'A 3-tier sakura ridge with torii gates, koi pond, and hilltop Tea Pavilion. Brew Sunbloom Tea (Full Heal + 25 Bond), Frostwind Brew (Full Stamina/Mood + 55 XP), or Starlight Elixir (+130 XP + Full Restore).'
  }
];
