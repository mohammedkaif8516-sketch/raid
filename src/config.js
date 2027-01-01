// Editable game limits and core tuning parameters for Broodisle.
export const LIMITS = {
  maxDragons: 12,
  maxNests: 6,
  maxRaidSize: 14,
  maxTowers: 6,
  maxWalls: 8,
  maxGatherNodes: 16
};

export const SAVE_KEY = 'broodisle_save_v1';
export const SAVE_VERSION = 1;

export const GRAPHICS_PRESETS = {
  low: {
    id: 'low',
    label: 'Low',
    pixelRatioCap: 1.0,
    shadowsEnabled: false,
    shadowMapSize: 512,
    grassCount: 650,
    flowerCount: 90,
    butterflyCount: 8,
    fireflyCount: 24,
    cloudCount: 7,
    treeLodDistance: 28,
    terrainSegments: 96,
    waterSegments: 28,
    fogNear: 88,
    fogFar: 240
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    pixelRatioCap: 1.5,
    shadowsEnabled: true,
    shadowMapSize: 1024,
    grassCount: 1600,
    flowerCount: 190,
    butterflyCount: 16,
    fireflyCount: 40,
    cloudCount: 12,
    treeLodDistance: 44,
    terrainSegments: 136,
    waterSegments: 38,
    fogNear: 112,
    fogFar: 290
  },
  high: {
    id: 'high',
    label: 'High',
    pixelRatioCap: 2.0,
    shadowsEnabled: true,
    shadowMapSize: 2048,
    grassCount: 3000,
    flowerCount: 320,
    butterflyCount: 24,
    fireflyCount: 58,
    cloudCount: 16,
    treeLodDistance: 64,
    terrainSegments: 176,
    waterSegments: 48,
    fogNear: 132,
    fogFar: 340
  }
};

export const WORLD = {
  islandRadius: 136,
  playableRadius: 245,
  waterLevel: -0.45,
  dayLengthSeconds: 300,
  startTimeOfDay: 0.34, // Warm golden morning/midday
  villageCenter: { x: 0, z: 0 },
  nestPosition: { x: 4.8, z: 2.2 },
  eggSpawnPosition: { x: -12.5, z: -15.5 },
  pondCenter: { x: -11.5, z: 9.5 },
  pondRadius: 8.5,
  pondNestPosition: { x: -4.2, z: 12.6 },
  sanctuaryPosition: { x: 14.5, z: -9.5 },
  pondEggSpawnPosition: { x: -18.2, z: 11.4 }
};

export const PLAYER = {
  walkSpeed: 6.4,
  runSpeed: 10.4,
  swimSpeed: 5.4,
  climbSpeed: 4.4,
  jumpVelocity: 7.6,
  gravity: 21.0,
  radius: 0.48,
  interactRange: 3.6
};

export const CAMERA = {
  defaultDistance: 8.8,
  minDistance: 4.6,
  maxDistance: 14.5,
  defaultPitch: 0.42,
  minPitch: 0.14,
  maxPitch: 1.12,
  targetHeightOffset: 1.55,
  terrainClearance: 0.72,
  smoothSpeed: 10.0
};

export const EGG = {
  hatchDurationSeconds: 18,
  warmBoostMultiplier: 1.85,
  emberBonusProgress: 0.34
};

export const DRAGON = {
  followDistance: 3.1,
  stopDistance: 2.1,
  moveSpeed: 5.5,
  sprintSpeed: 8.4,
  hungerDecayPerMin: 2.4,
  moodDecayPerMin: 1.8,
  feedHungerRestore: 34,
  feedMoodBoost: 10,
  petMoodBoost: 24,
  playMoodBoost: 30,
  bondGainFeed: 10,
  bondGainPet: 9,
  bondGainPlay: 13,
  xpPerCareAction: 28,
  trainXpGain: 50,
  appleXpBonus: 36
};

export const FLIGHT = {
  minSpeed: 5.5,
  cruiseSpeed: 12.8,
  boostSpeed: 21.5,
  ascendSpeed: 8.4,
  descendSpeed: 8.6,
  glideSinkSpeed: 0.92,
  takeoffImpulse: 7.2,
  maxAltitude: 86,
  minGroundClearance: 2.1,
  minWaterClearance: 2.35,
  landingDescentSpeed: 7.6,
  landingFlareHeight: 5.0,
  staminaDrainPerSec: 22,
  climbStaminaDrain: 9,
  staminaRegenPerSec: 16,
  camDistance: 10.6,
  minCamDistance: 6.5,
  maxCamDistance: 16.5,
  camHeightOffset: 1.85
};

export const BREEDING = {
  cooldownSeconds: 45,
  mutationBaseChance: 0.14
};

export const NEST_BUILD_COST = {
  driftwood: 2,
  meadow_stone: 2
};

export const DEFENSE_COSTS = {
  tower: { driftwood: 2, meadow_stone: 3 },
  wall: { driftwood: 2, meadow_stone: 2 },
  repair: { driftwood: 1, meadow_stone: 1 }
};

export const COMBAT = {
  towerRange: 27,
  towerCooldown: 1.45,
  towerDamage: 20,
  dragonAttackCooldown: 1.38,
  dragonBaseDamage: 18,
  abilityCooldown: 4.0,
  abilityRange: 11.5,
  abilityBaseDamage: 32,
  injuredRegenPerSec: 11.0
};
