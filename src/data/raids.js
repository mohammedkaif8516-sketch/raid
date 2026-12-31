// @broodisle-phase5
export const DIFFICULTIES = {
  easy: {
    id: 'easy',
    name: 'Easy',
    calmDaysBetweenRaids: 3,
    raiderHealthMul: 0.72,
    raiderCountMul: 0.72,
    raiderDamageMul: 0.7,
    warningSeconds: 40
  },
  normal: {
    id: 'normal',
    name: 'Normal',
    calmDaysBetweenRaids: 2,
    raiderHealthMul: 1.0,
    raiderCountMul: 1.0,
    raiderDamageMul: 1.0,
    warningSeconds: 30
  },
  hard: {
    id: 'hard',
    name: 'Hard',
    calmDaysBetweenRaids: 1,
    raiderHealthMul: 1.35,
    raiderCountMul: 1.28,
    raiderDamageMul: 1.3,
    warningSeconds: 22
  }
};

export const RAIDER_TYPES = {
  skiff_scout: {
    id: 'skiff_scout',
    name: 'Skiff Scout',
    domain: 'sea',
    speed: 5.0,
    hp: 46,
    damage: 9,
    villageDamage: 7,
    color: '#c95c48',
    accent: '#f4c97a',
    stealsEggs: true
  },
  net_runner: {
    id: 'net_runner',
    name: 'Net Runner',
    domain: 'sea',
    speed: 6.4,
    hp: 34,
    damage: 6,
    villageDamage: 4,
    color: '#4c7fb0',
    accent: '#ffd166',
    stealsEggs: true
  },
  sky_glider: {
    id: 'sky_glider',
    name: 'Sky Glider',
    domain: 'air',
    speed: 7.2,
    hp: 38,
    damage: 8,
    villageDamage: 5,
    color: '#7e63ad',
    accent: '#f5b971',
    stealsEggs: true
  },
  iron_captain: {
    id: 'iron_captain',
    name: 'Captain Brine',
    domain: 'sea',
    speed: 4.1,
    hp: 130,
    damage: 15,
    villageDamage: 14,
    color: '#3c4a5e',
    accent: '#f5c352',
    isLeader: true,
    stealsEggs: false
  }
};

export const RAID_WAVES = [
  {
    wave: 1,
    title: 'Scout Skiffs Sighted',
    units: [
      { type: 'skiff_scout', count: 3 },
      { type: 'net_runner', count: 1 }
    ]
  },
  {
    wave: 2,
    title: 'Net Runners & Gliders',
    units: [
      { type: 'skiff_scout', count: 3 },
      { type: 'net_runner', count: 2 },
      { type: 'sky_glider', count: 2 }
    ]
  },
  {
    wave: 3,
    title: "Captain Brine's Armada",
    units: [
      { type: 'skiff_scout', count: 3 },
      { type: 'net_runner', count: 2 },
      { type: 'sky_glider', count: 2 },
      { type: 'iron_captain', count: 1 }
    ]
  },
  {
    wave: 4,
    title: 'Sky & Tide Fleet',
    units: [
      { type: 'skiff_scout', count: 3 },
      { type: 'net_runner', count: 3 },
      { type: 'sky_glider', count: 4 },
      { type: 'iron_captain', count: 1 }
    ]
  }
];

export const RAID_APPROACHES = [
  { id: 'south_bay', name: 'Sunbeam Beach (South)', x: 8, z: 112 },
  { id: 'west_falls', name: 'Western Cove (West)', x: -96, z: 42 },
  { id: 'east_cliffs', name: 'Eastern Shore (East)', x: 98, z: 34 }
];

export const RAIDER_COVE_CAMP = {
  x: -82,
  z: 76,
  name: 'Raider Cove Raft'
};
