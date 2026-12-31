// @broodisle-phase7
export const ITEMS = {
  sunberry: {
    id: 'sunberry',
    name: 'Sunberry',
    category: 'food',
    icon: '🍒',
    color: '#e85d56',
    hungerValue: 34,
    moodValue: 10,
    hpValue: 22,
    xpValue: 28,
    bondValue: 10,
    description: 'Sweet warm meadow berries that hatchlings adore.'
  },
  honey_apple: {
    id: 'honey_apple',
    name: 'Honey Apple',
    category: 'food',
    icon: '🍎',
    color: '#f29f4b',
    hungerValue: 50,
    moodValue: 20,
    hpValue: 40,
    xpValue: 40,
    bondValue: 14,
    description: 'Crisp orchard fruit harvested from meadow and forest apple trees.'
  },
  moonshroom: {
    id: 'moonshroom',
    name: 'Moonshroom',
    category: 'food',
    icon: '🍄',
    color: '#7ed6e8',
    hungerValue: 44,
    moodValue: 26,
    hpValue: 36,
    xpValue: 46,
    bondValue: 20,
    description: 'Luminous cave glowcap that deepens bond and delights Shadow & Light dragons.'
  },
  frostberry: {
    id: 'frostberry',
    name: 'Frostberry',
    category: 'food',
    icon: '🫐',
    color: '#8cc8f5',
    hungerValue: 40,
    moodValue: 20,
    hpValue: 55,
    xpValue: 42,
    bondValue: 15,
    description: 'Chilled alpine berry from Frostcrown Peak that rapidly restores health.'
  },
  star_fruit: {
    id: 'star_fruit',
    name: 'Starlight Fruit',
    category: 'food',
    icon: '🌟',
    color: '#ffe066',
    hungerValue: 60,
    moodValue: 32,
    hpValue: 65,
    xpValue: 75,
    bondValue: 24,
    description: 'Radiant golden fruit grown on Floating Sky Rocks—huge XP & bond boost!'
  },
  warm_ember: {
    id: 'warm_ember',
    name: 'Hearth Ember',
    category: 'hatch',
    icon: '✨',
    color: '#ff9f43',
    matches: ['fire', 'earth'],
    description: 'Volcanic ember that rapidly warms Fire & Earth eggs in a nest.'
  },
  tide_pearl: {
    id: 'tide_pearl',
    name: 'Tide Pearl',
    category: 'hatch',
    icon: '🫧',
    color: '#7be0f0',
    matches: ['water', 'frost'],
    description: 'Iridescent shore pearl that accelerates Water & Frost eggs.'
  },
  starlight_shard: {
    id: 'starlight_shard',
    name: 'Starlight Shard',
    category: 'hatch',
    icon: '💎',
    color: '#b59cff',
    matches: ['shadow', 'light', 'air'],
    description: 'Humming cavern crystal that energizes Shadow, Light & Air eggs.'
  },
  driftwood: {
    id: 'driftwood',
    name: 'Driftwood',
    category: 'material',
    icon: '🪵',
    color: '#a87d56',
    description: 'Sturdy timber for building nests, walls, towers, and repairs.'
  },
  meadow_stone: {
    id: 'meadow_stone',
    name: 'Meadow Stone',
    category: 'material',
    icon: '🪨',
    color: '#9aa3a8',
    description: 'Smooth rounded stone used for village defenses, nests, and forges.'
  }
};

export const TREAT_PRIORITY = ['star_fruit', 'moonshroom', 'frostberry', 'honey_apple', 'sunberry'];
export const CATALYST_IDS = ['warm_ember', 'tide_pearl', 'starlight_shard'];
