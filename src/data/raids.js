// Scaffolded raid data for Phase 5 invasions.
export const DIFFICULTIES = {
  easy: {
    id: 'easy',
    name: 'Easy',
    calmDaysBetweenRaids: 3,
    raiderHealthMul: 0.75,
    raiderCountMul: 0.75,
    warningSeconds: 45
  },
  normal: {
    id: 'normal',
    name: 'Normal',
    calmDaysBetweenRaids: 2,
    raiderHealthMul: 1.0,
    raiderCountMul: 1.0,
    warningSeconds: 35
  },
  hard: {
    id: 'hard',
    name: 'Hard',
    calmDaysBetweenRaids: 1,
    raiderHealthMul: 1.35,
    raiderCountMul: 1.25,
    warningSeconds: 25
  }
};

export const RAIDER_TYPES = {
  skiff_scout: {
    id: 'skiff_scout',
    name: 'Skiff Scout',
    domain: 'sea',
    speed: 4.8,
    hp: 40,
    stealsEggs: true
  },
  net_runner: {
    id: 'net_runner',
    name: 'Net Runner',
    domain: 'sea',
    speed: 6.0,
    hp: 30,
    stealsEggs: true
  },
  sky_glider: {
    id: 'sky_glider',
    name: 'Sky Glider',
    domain: 'air',
    speed: 6.8,
    hp: 35,
    stealsEggs: true
  },
  iron_captain: {
    id: 'iron_captain',
    name: 'Captain Brine',
    domain: 'sea',
    speed: 3.8,
    hp: 110,
    isLeader: true,
    stealsEggs: false
  }
};

export const RAID_WAVES = [
  { wave: 1, units: [{ type: 'skiff_scout', count: 3 }] },
  { wave: 2, units: [{ type: 'skiff_scout', count: 3 }, { type: 'net_runner', count: 2 }] },
  { wave: 3, units: [{ type: 'skiff_scout', count: 2 }, { type: 'sky_glider', count: 2 }, { type: 'iron_captain', count: 1 }] }
];
