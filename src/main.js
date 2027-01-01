// @broodisle-phase5
import * as THREE from 'three';
import './ui/styles.css';
import { DEFENSE_COSTS, GRAPHICS_PRESETS, LIMITS, NEST_BUILD_COST, PLAYER, WORLD } from './config.js';
import { createDragonRecordFromEgg, getGrowthStage, pickDragonName } from './data/dragons.js';
import { RARE_MUTATIONS } from './data/genes.js';
import { FLOATING_PLATFORMS, LANDMARKS, WEATHER_TYPES } from './data/landmarks.js';
import { DIFFICULTIES, RAIDER_COVE_CAMP } from './data/raids.js';
import { store } from './core/state.js';
import { AudioEngine } from './core/audio.js';
import { InputManager } from './core/input.js';
import { createTerrain, getBiomeAt, getTerrainHeight } from './world/terrain.js';
import { createEnvironment } from './world/environment.js';
import { createVillage } from './world/village.js';
import { CATALYST_IDS, ITEMS, TREAT_PRIORITY } from './data/items.js';
import { createIslandLandmarks } from './world/landmarks.js';
import { createWorldInteractables } from './world/worldInteractables.js';
import { maybeSpawnDailyWildEgg, spawnCaveSanctuaryEgg } from './systems/wildEggs.js';
import { DRAGON_ACCESSORIES, ELEMENTAL_BEACONS, TRADING_OFFERS, VILLAGE_UPGRADES } from './data/quests.js';
import { ensureStoryState, evaluateProgression, hasUpgrade } from './systems/progression.js';
import { createStoryWorld } from './world/storyWorld.js';
import { createEggTreeWorld, MAX_TREE_EGGS } from './world/eggTree.js';
import { GARDEN_CROPS, GARDEN_GROW_SECONDS } from './world/sporeglowMarsh.js';
import { TEA_RECIPES } from './world/blossomTerraces.js';
import { OUTER_ISLE_CONTRACTS } from './data/outerObjectives.js';
import { FOREST_BLESSINGS, FOREST_FAIRY_RING_WORLD, HOME_FAIRY_RING_WORLD } from './world/magicalForest.js';
import { PlayerController } from './entities/player.js';
import { EggEntity, isWildEggLocation } from './entities/egg.js';
import { DragonEntity } from './entities/dragon.js';
import { FlightController } from './entities/flight.js';
import { DefenseAndFxManager } from './entities/raiders.js';
import { breedDragons } from './systems/breeding.js';
import { InvasionManager } from './systems/invasion.js';
import { HudManager } from './ui/hud.js';

const canvas = document.getElementById('game-canvas');
const uiRoot = document.getElementById('ui-root');

const state = store.get();
const audio = new AudioEngine(state.settings.muted);
const input = new InputManager(canvas, () => audio.unlock());
input.setArrowFlightAltitude(state.settings.arrowFlightAltitude !== false);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.25, 560);

let terrain = null;
let environment = null;
let village = null;
let landmarksWorld = null;
let worldInteractables = null;
let storyWorld = null;
let eggTreeWorld = null;
let trainingRingTimer = 10;
let progressionCheckTimer = 1.2;
let player = null;
let flightController = null;
let defensesFx = null;
let invasionManager = null;
const eggEntities = new Map();
const dragonEntities = new Map();
let allColliders = [];
let currentContextAction = null;
let currentBiomeId = 'home_village';
let currentFps = 60;
let fpsFrames = 0;
let fpsAccum = 0;
let lowFpsStreak = 0;

function getSelectedDragonEntity() {
  const rec = store.getActiveDragon();
  return rec ? dragonEntities.get(rec.id) || null : null;
}

function getWorldMeta() {
  const activeEnt = flightController?.active ? flightController.dragon : getSelectedDragonEntity();
  const hostiles = invasionManager ? invasionManager.getAllHostiles() : [];
  return {
    biomeId: currentBiomeId,
    moveMode: player ? player.getMovementMode() : 'Walking',
    playerX: player ? player.pos.x : 0,
    playerZ: player ? player.pos.z : 0,
    playerYaw: player ? player.yaw : 0,
    abilityCd: activeEnt ? activeEnt.abilityCooldown : 0,
    fps: currentFps,
    raiderPositions: hostiles.map((h) => ({ x: h.pos.x, z: h.pos.z }))
  };
}

function renderAllHud() {
  const s = store.get();
  hud.render(
    s,
    flightController?.getHudState(),
    environment ? environment.getNightFactor() : 0,
    getWorldMeta(),
    invasionManager ? invasionManager.getHudState(s) : null
  );
}

function syncEggEntity(eggRecord, shadowsEnabled) {
  let ent = eggEntities.get(eggRecord.id);
  if (!ent) {
    ent = new EggEntity(eggRecord, shadowsEnabled);
    scene.add(ent.group);
    eggEntities.set(eggRecord.id, ent);
  }
  ent.syncVisibilityAndPosition((id) => village.getNestWorldPos(id));
  village.setBeaconVisible(eggRecord.id, !eggRecord.hatched && (eggRecord.location === 'meadow' || eggRecord.location === 'pond'));
  return ent;
}

function syncDragonEntity(dragonRecord, shadowsEnabled, idx) {
  let ent = dragonEntities.get(dragonRecord.id);
  if (!ent) {
    ent = new DragonEntity(dragonRecord, shadowsEnabled, idx);
    scene.add(ent.group);
    dragonEntities.set(dragonRecord.id, ent);
  } else {
    ent.followIndex = idx;
  }
  return ent;
}

function refreshColliders() {
  allColliders = [
    ...(environment?.colliders || []),
    ...(village?.colliders || []),
    ...(landmarksWorld?.colliders || []),
    ...(worldInteractables?.colliders || []),
    ...(storyWorld?.colliders || []),
    ...(eggTreeWorld?.colliders || []),
    ...(defensesFx?.colliders || [])
  ];
}

function applyGraphicsAndBuildWorld(presetId) {
  const preset = GRAPHICS_PRESETS[presetId] || GRAPHICS_PRESETS.medium;
  const s = store.get();
  s.settings.graphics = preset.id;

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, preset.pixelRatioCap));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = preset.shadowsEnabled;

  if (flightController) {
    if (flightController.active) flightController.dismount(audio);
    flightController.dispose();
    flightController = null;
  }
  if (invasionManager) {
    invasionManager.dispose();
    invasionManager = null;
  }
  if (defensesFx) {
    defensesFx.dispose();
    defensesFx = null;
  }
  if (terrain) {
    scene.remove(terrain.group);
    terrain.dispose();
  }
  if (environment) {
    scene.remove(environment.group);
    environment.dispose();
  }
  if (landmarksWorld) {
    scene.remove(landmarksWorld.group);
    landmarksWorld.dispose();
  }
  if (worldInteractables) {
    scene.remove(worldInteractables.group);
    worldInteractables.dispose();
  }
  if (storyWorld) {
    scene.remove(storyWorld.group);
    storyWorld.dispose();
  }
  if (eggTreeWorld) {
    scene.remove(eggTreeWorld.group);
    eggTreeWorld.dispose();
  }
  if (village) {
    scene.remove(village.group);
    village.dispose?.();
  }
  if (player) scene.remove(player.group);
  for (const e of eggEntities.values()) scene.remove(e.group);
  eggEntities.clear();
  for (const d of dragonEntities.values()) scene.remove(d.group);
  dragonEntities.clear();

  terrain = createTerrain(preset);
  environment = createEnvironment(scene, preset);
  village = createVillage(preset.shadowsEnabled, s.world.nests);
  landmarksWorld = createIslandLandmarks(preset, s.world.caveMonoliths || [false, false, false]);
  worldInteractables = createWorldInteractables(preset);
  ensureStoryState(s);
  storyWorld = createStoryWorld(preset, s.world.story, s.world.upgrades);
  eggTreeWorld = createEggTreeWorld(preset);
  eggTreeWorld.syncEggs(s.eggs);
  landmarksWorld?.sporeglowMarsh?.syncPlots(s.world.gardenPlots || {});
  landmarksWorld?.magicalForest?.syncForestState(s.world.forestState || {});
  defensesFx = new DefenseAndFxManager(scene, preset.shadowsEnabled);
  defensesFx.syncDefenses(s.world.defenses);
  invasionManager = new InvasionManager(scene, preset.shadowsEnabled);
  scene.add(terrain.group, environment.group, village.group, landmarksWorld.group, worldInteractables.group, storyWorld.group, eggTreeWorld.group);

  refreshColliders();

  player = new PlayerController(s.player.pos, s.player.yaw, preset.shadowsEnabled);
  player.carrying = Boolean(s.player.carryingEggId);
  scene.add(player.group);

  for (const egg of s.eggs) syncEggEntity(egg, preset.shadowsEnabled);
  s.dragons.forEach((d, idx) => syncDragonEntity(d, preset.shadowsEnabled, idx));

  flightController = new FlightController(scene, preset.shadowsEnabled);
}

function handleRaiderDefeated(raider) {
  const s = store.get();
  if (raider.isBoss) {
    ensureStoryState(s);
    s.world.story.dreadnoughtDefeated = true;
    storyWorld?.syncStoryVisuals(s.world.story, s.world.upgrades);
    audio.setRaidMode('calm');
    audio.playVictoryFanfare();
    const notes = evaluateProgression(s, store, { silent: false });
    for (const msg of notes) hud.showToast(msg);
    hud.showToast("👑 Admiral Ironclaw's Dreadnought retreated! The Island Heart shines forever!");
    store.save();
    renderAllHud();
    return;
  }
  s.stats.raidersRepelled = (s.stats.raidersRepelled || 0) + 1;
  invasionManager.handleRaiderDefeated(raider, s, (savedEgg) => {
    syncEggEntity(savedEgg, GRAPHICS_PRESETS[s.settings.graphics]?.shadowsEnabled);
    hud.showToast(`Saved ${savedEgg.name}! Returned safely to its nest!`);
  });
}

function handleCastAbility() {
  audio.unlock();
  const ent = flightController?.active ? flightController.dragon : getSelectedDragonEntity();
  if (!ent) {
    hud.showToast('Hatch a dragon first to cast elemental abilities!');
    return;
  }
  const hostiles = invasionManager ? invasionManager.getAllHostiles() : [];
  if (storyWorld?.bossEntity?.state === 'active') hostiles.push(storyWorld.bossEntity);
  const res = ent.castAbility(hostiles, defensesFx, audio, Array.from(dragonEntities.values()), handleRaiderDefeated);
  if (!res.ok) {
    hud.showToast(res.reason);
    return;
  }
  hud.showToast(
    res.hits > 0
      ? `${ent.record.name} used ${res.abilityName} — bonked ${res.hits} raider(s)!`
      : `${ent.record.name} unleashed ${res.abilityName}!`
  );
  renderAllHud();
}

function handleHatch(eggRecord) {
  if (eggRecord.hatched) return;
  const s = store.get();
  eggRecord.hatched = true;
  eggRecord.progress = 1;
  s.stats.eggsHatched += 1;
  s.tutorialStep = Math.max(s.tutorialStep, 3);

  eggEntities.get(eggRecord.id)?.triggerHatchBurst();
  audio.playHatchFanfare();

  const existingNames = new Set(s.dragons.map((d) => d.name));
  const newName = pickDragonName(eggRecord.element, existingNames, s.dragons.length);
  const newDragon = createDragonRecordFromEgg(eggRecord, newName);
  newDragon.hp = 100;
  newDragon.maxHp = 100;
  newDragon.injured = false;
  const nestPos = village.getNestWorldPos(eggRecord.nestId || 'nest_hearth');
  newDragon.pos = { x: nestPos.x - 0.3, z: nestPos.z + 1.35 };

  s.dragons.push(newDragon);
  s.selectedDragonId = newDragon.id;

  const preset = GRAPHICS_PRESETS[s.settings.graphics] || GRAPHICS_PRESETS.medium;
  const ent = syncDragonEntity(newDragon, preset.shadowsEnabled, s.dragons.length - 1);
  ent.triggerAction('play', audio);

  const mutNote = newDragon.genes.mutation ? ` with rare ${RARE_MUTATIONS[newDragon.genes.mutation].name}!` : '!';
  store.save();
  hud.showToast(`${newDragon.name} hatched${mutNote}`);
  renderAllHud();
}

function handleWarmEgg(eggId, useEmber) {
  const s = store.get();
  const egg = s.eggs.find((e) => e.id === eggId && !e.hatched && e.location === 'nest');
  if (!egg) return;

  const ent = eggEntities.get(egg.id);
  if (useEmber) {
    const inv = s.player.inventory;
    const bestCatId =
      CATALYST_IDS.find((cid) => (inv[cid] || 0) > 0 && ITEMS[cid]?.matches?.includes(egg.element)) ||
      CATALYST_IDS.find((cid) => (inv[cid] || 0) > 0);
    if (!bestCatId || !store.consumeItem(bestCatId, 1)) {
      hud.showToast('Gather Hearth Embers (Volcano), Tide Pearls (Beach), or Starlight Shards (Cave)!');
      return;
    }
    const cat = ITEMS[bestCatId];
    const matched = cat?.matches?.includes(egg.element);
    ent?.triggerWarmBoost(matched ? 0.56 : 0.4);
    hud.showToast(`${cat.icon} ${cat.name} energizes the nest${matched ? ' (Elemental Match!)' : ''}!`);
  } else {
    ent?.triggerWarmBoost(0.16);
    hud.showToast('You gently warm the egg...');
  }

  audio.playEggWobble();
  if (egg.progress >= 1) handleHatch(egg);
  else renderAllHud();
}

function handleDragonAction(action) {
  const s = store.get();
  const dragon = store.getActiveDragon();
  const dragonEnt = getSelectedDragonEntity();
  if (!dragon || !dragonEnt) return;

  if (action === 'eat') {
    const inv = s.player.inventory;
    const treatId = TREAT_PRIORITY.find((tid) => (inv[tid] || 0) > 0);
    if (!treatId || !store.consumeItem(treatId, 1)) {
      hud.showToast('Gather Sunberries, Honey Apples, Moonshrooms, Frostberries, or Starlight Fruit!');
      return;
    }
    const treatSpec = ITEMS[treatId] || ITEMS.sunberry;
    const promoted = dragonEnt.triggerAction('eat', audio);
    if (treatId !== 'sunberry') {
      dragon.hunger = Math.min(100, dragon.hunger + Math.max(0, (treatSpec.hungerValue || 34) - 34));
      dragon.hp = Math.min(dragon.maxHp || 100, (dragon.hp || 100) + Math.max(0, (treatSpec.hpValue || 22) - 22));
      dragon.mood = Math.min(100, dragon.mood + Math.max(0, (treatSpec.moodValue || 10) - 10));
      dragon.bond = Math.min(100, dragon.bond + Math.max(0, (treatSpec.bondValue || 10) - 10));
      dragon.xp += Math.max(0, (treatSpec.xpValue || 28) - 28);
    }
    hud.showToast(
      promoted
        ? `${dragon.name} grew into a ${promoted.name}!`
        : `${dragon.name} happily munched ${treatSpec.icon} ${treatSpec.name}!`
    );
  } else if (action === 'pet') {
    const promoted = dragonEnt.triggerAction('pet', audio);
    hud.showToast(promoted ? `${dragon.name} grew into a ${promoted.name}!` : `${dragon.name} purrs warmly!`);
  } else if (action === 'play') {
    const promoted = dragonEnt.triggerAction('play', audio);
    hud.showToast(promoted ? `${dragon.name} grew into a ${promoted.name}!` : `${dragon.name} hops joyfully!`);
  } else if (action === 'train') {
    const promoted = dragonEnt.triggerAction('train', audio);
    hud.showToast(
      promoted
        ? `${dragon.name} grew into a ${promoted.name}!${promoted.canRide ? ' Ready to ride (R) & breed!' : ''}`
        : `${dragon.name} practiced swooping (+45 XP)!`
    );
  } else if (action === 'toggleSleep') {
    if (dragon.injured) {
      hud.showToast(`${dragon.name} is still recovering—feed a Sunberry or let it rest!`);
      return;
    }
    if (dragon.resting) {
      dragon.resting = false;
      dragonEnt.animState = 'idle';
      audio.playDragonChirp(1.0);
      hud.showToast(`${dragon.name} stretches and wakes up!`);
    } else {
      dragonEnt.triggerAction('sleep', audio);
      hud.showToast(`${dragon.name} curls up for a cozy nap.`);
    }
  }

  s.stats.dragonCares += 1;
  if (s.tutorialStep === 3) s.tutorialStep = 4;
  store.save();
  renderAllHud();
}

function handleToggleMount() {
  const s = store.get();
  const activeCheck = s.dragons.find((d) => d.id === s.activeDragonId);
  if (!player.mountedDragonId && activeCheck?.hibernatingNestId) {
    hud.showToast('💤 Cannot ride a hibernating dragon! Awaken it at its nest first.');
    return;
  }
  audio.unlock();
  if (!flightController) return;

  if (flightController.active) {
    if (flightController.isLanding) {
      hud.showToast('Flaring wings for touchdown...');
      return;
    }
    flightController.beginLanding(audio);
    hud.showToast('Descending for a graceful landing... (Hold Space to climb back up)');
    renderAllHud();
    return;
  }

  const dragon = store.getActiveDragon();
  const dragonEnt = getSelectedDragonEntity();
  if (!dragon || !dragonEnt) {
    hud.showToast('Hatch and raise a dragon first!');
    return;
  }
  if (dragon.injured) {
    hud.showToast(`${dragon.name} is resting to recover right now.`);
    return;
  }
  if (player.carrying) {
    hud.showToast('Place your egg safely in a nest before flying!');
    return;
  }
  if (!getGrowthStage(dragon.xp).canRide) {
    hud.showToast(`${dragon.name} needs Adult stage (260 XP) before riding! Use Train.`);
    return;
  }

  flightController.mount(player, dragonEnt, camera, audio);
  hud.showToast(`Soaring with ${dragon.name}! Space climb, Shift boost, X ability, R land.`);
  renderAllHud();
}

function handleBreedPair(parentAId, parentBId, nestId) {
  const s = store.get();
  const pA = store.getDragonById(parentAId);
  const pB = store.getDragonById(parentBId);
  const res = breedDragons(pA, pB, s.dragons, nestId, s.world.day);
  if (!res.ok) {
    hud.showToast(res.reason || 'Unable to breed this pair.');
    return;
  }

  res.egg.location = 'breeding_nest';
  res.egg.autoHatch = false;
  s.eggs.push(res.egg);
  eggTreeWorld?.syncEggs(s.eggs);
  s.stats.dragonsBred = (s.stats.dragonsBred || 0) + 1;
  if (s.tutorialStep <= 4) s.tutorialStep = 5;

  const preset = GRAPHICS_PRESETS[s.settings.graphics] || GRAPHICS_PRESETS.medium;
  syncEggEntity(res.egg, preset.shadowsEnabled);
  dragonEntities.get(pA.id)?.spawnReactionFx('#ff8fa3');
  dragonEntities.get(pB.id)?.spawnReactionFx('#ff8fa3');

  audio.playSkyRing();
  store.save();
  hud.toggleSanctuary(false);
  hud.showToast(`${pA.name} & ${pB.name} laid a ${res.egg.name}!`);
  renderAllHud();
}

function handleBuildNest(kind) {
  const s = store.get();
  if (s.world.nests.length >= LIMITS.maxNests) {
    hud.showToast(`Maximum of ${LIMITS.maxNests} nests reached.`);
    return;
  }
  if (
    store.getItemCount('driftwood') < NEST_BUILD_COST.driftwood ||
    store.getItemCount('meadow_stone') < NEST_BUILD_COST.meadow_stone
  ) {
    hud.showToast('Gather 2 Driftwood and 2 Meadow Stones first!');
    return;
  }

  store.consumeItem('driftwood', NEST_BUILD_COST.driftwood);
  store.consumeItem('meadow_stone', NEST_BUILD_COST.meadow_stone);

  const extraSpots = [{ x: 9.2, z: 3.4 }, { x: 11.4, z: -13.2 }, { x: -1.8, z: 10.6 }];
  const idx = Math.max(0, s.world.nests.length - 3);
  const spot = extraSpots[idx] || { x: player.pos.x + 2.5, z: player.pos.z + 2.5 };

  const newNest = {
    id: `nest_custom_${Date.now().toString(36)}`,
    name: kind === 'moonlight' ? 'Moonlit Garden Nest' : 'Cozy Meadow Nest',
    kind,
    x: spot.x,
    z: spot.z
  };
  s.world.nests.push(newNest);
  village.addNestVisual(newNest);
  audio.playEggPlace();
  store.save();
  hud.showToast(`Built ${newNest.name}!`);
  renderAllHud();
}

function handleBuildDefense(kind) {
  const s = store.get();
  const def = s.world.defenses;
  const cost = DEFENSE_COSTS[kind];
  if (!cost) return;

  if (store.getItemCount('driftwood') < cost.driftwood || store.getItemCount('meadow_stone') < cost.meadow_stone) {
    hud.showToast(`Need ${cost.driftwood} Driftwood & ${cost.meadow_stone} Meadow Stone.`);
    return;
  }

  if (kind === 'tower') {
    if (def.towers.length >= LIMITS.maxTowers) {
      hud.showToast(`Maximum of ${LIMITS.maxTowers} towers built.`);
      return;
    }
    const pads = [
      { x: 11.5, z: 11.5 },
      { x: -11.5, z: -9.5 },
      { x: 14.2, z: -2.0 },
      { x: -10.8, z: 19.2 },
      { x: 3.2, z: -16.5 },
      { x: 19.5, z: 8.5 }
    ];
    const spot = pads[def.towers.length] || { x: player.pos.x + 2.5, z: player.pos.z };
    store.consumeItem('driftwood', cost.driftwood);
    store.consumeItem('meadow_stone', cost.meadow_stone);
    def.towers.push({ id: `tower_${Date.now().toString(36)}`, x: spot.x, z: spot.z });
    defensesFx.syncDefenses(def);
    refreshColliders();
    audio.playEggPlace();
    hud.showToast('Built a Sunstone Defense Tower!');
  } else if (kind === 'wall') {
    if (def.walls.length >= LIMITS.maxWalls) {
      hud.showToast(`Maximum of ${LIMITS.maxWalls} wall sections built.`);
      return;
    }
    const angle = (def.walls.length / LIMITS.maxWalls) * Math.PI * 2 + 0.35;
    const r = 13.8;
    const wx = Math.cos(angle) * r;
    const wz = Math.sin(angle) * r;
    store.consumeItem('driftwood', cost.driftwood);
    store.consumeItem('meadow_stone', cost.meadow_stone);
    def.walls.push({ id: `wall_${Date.now().toString(36)}`, x: wx, z: wz, rotY: -angle + Math.PI / 2 });
    defensesFx.syncDefenses(def);
    refreshColliders();
    audio.playEggPlace();
    hud.showToast('Built a Meadow Palisade Wall!');
  } else if (kind === 'repair') {
    if (def.villageHp >= def.villageMaxHp) return;
    store.consumeItem('driftwood', cost.driftwood);
    store.consumeItem('meadow_stone', cost.meadow_stone);
    def.villageHp = Math.min(def.villageMaxHp || 100, def.villageHp + 35);
    audio.playPickup();
    hud.showToast(`Rebuilt village defenses! Integrity now ${Math.round(def.villageHp)}%.`);
  }

  store.save();
  renderAllHud();
}

function reclaimStolenEggs() {
  const s = store.get();
  const stolenIds = [...(s.world.raid.stolenEggIds || [])];
  if (!stolenIds.length) return;
  const preset = GRAPHICS_PRESETS[s.settings.graphics] || GRAPHICS_PRESETS.medium;
  for (const eid of stolenIds) {
    const egg = s.eggs.find((e) => e.id === eid);
    if (egg && !egg.hatched) {
      egg.location = 'nest';
      egg.nestId = egg.previousNestId || 'nest_hearth';
      syncEggEntity(egg, preset.shadowsEnabled);
    }
  }
  s.world.raid.stolenEggIds = [];
  defensesFx.setCoveEggVisible(false);
  audio.playVictoryFanfare();
  store.save();
  hud.showToast('🎉 Reclaimed your stolen egg(s) and returned them safely to the nest!');
  renderAllHud();
}

function handleFastTravel(landmarkId) {
  const s = store.get();
  const lm = LANDMARKS.find((l) => l.id === landmarkId);
  if (!lm) return;

  if (flightController?.active) {
    flightController.dismount(audio);
    camera.fov = 56;
    camera.updateProjectionMatrix();
  }

  let tx = lm.x;
  let tz = lm.z;
  let ty = null;
  if (lm.id === 'home_village') { tx = 0.4; tz = 5.5; }
  else if (lm.id === 'sky_isles') {
    const plat = FLOATING_PLATFORMS[0];
    tx = plat.x - 2.2;
    tz = plat.z + 2.2;
    ty = plat.y + 0.3;
  } else if (lm.id === 'ember_volcano') { tx = 68; tz = -61; }
  else if (lm.id === 'cascade_waterfalls') { tx = -60; tz = 26; }
  else if (lm.id === 'crystal_caves') { tx = 51.5; tz = 51.5; }

  player.setPosition(tx, tz, lm.id === 'crystal_caves' ? Math.PI / 4 : Math.PI, ty);
  let idx = 0;
  for (const dEnt of dragonEntities.values()) {
    if (dEnt.record.order === 'Follow' && !dEnt.record.injured) {
      const dx = tx + Math.cos(idx * 1.4) * 2.5;
      const dz = tz + Math.sin(idx * 1.4) * 2.5;
      const dy = ty !== null ? ty : Math.max(WORLD.waterLevel + 0.1, getTerrainHeight(dx, dz));
      dEnt.pos.set(dx, dy, dz);
      idx++;
    }
  }

  audio.playDiscovery();
  hud.toggleMap(false);
  hud.showToast(`Traveled to ${lm.icon} ${lm.name}`);
  renderAllHud();
}

function checkLandmarkDiscoveries() {
  const s = store.get();
  const p = player.pos;
  currentBiomeId = getBiomeAt(p.x, p.z, p.y);

  for (const lm of LANDMARKS) {
    if (s.world.discoveredLandmarks.includes(lm.id)) continue;
    const dist = Math.hypot(p.x - lm.x, p.z - lm.z);
    const altOk = lm.altitudeMin ? p.y >= lm.altitudeMin : true;
    if (dist <= lm.radius && altOk) {
      s.world.discoveredLandmarks.push(lm.id);
      audio.playDiscovery();
      hud.showToast(`Discovered ${lm.icon} ${lm.name}! (${s.world.discoveredLandmarks.length}/${LANDMARKS.length})`);
      store.save();
    }
  }
}

function handleWorldInteraction(node, owner) {
  const s = store.get();
  if (node.type === 'gather') {
    if (owner?.harvestNode?.(node)) {
      store.addItem(node.itemId, node.qty);
      if (node.bonusItemId) store.addItem(node.bonusItemId, node.bonusQty || 1);
      if (node.itemId === 'sunberry') s.stats.berriesPicked += node.qty;
      audio.playPickup();
      const it = ITEMS[node.itemId];
      const bonusTxt = node.bonusItemId ? ` + ${node.bonusQty || 1} ${ITEMS[node.bonusItemId]?.name || node.bonusItemId}` : '';
      hud.showToast(`Gathered +${node.qty} ${it?.icon || ''} ${it?.name || node.itemId}${bonusTxt}!`);
      renderAllHud();
    }
    return;
  }

  if (node.type === 'chest') {
    if (owner?.harvestNode?.(node)) {
      const parts = [];
      for (const r of node.rewards || []) {
        store.addItem(r.itemId, r.qty);
        const it = ITEMS[r.itemId];
        parts.push(`+${r.qty} ${it?.icon || ''}${it?.name || r.itemId}`);
      }
      audio.playDiscovery();
      store.save();
      hud.showToast(`Opened chest: ${parts.join(', ')}!`);
      renderAllHud();
    }
    return;
  }

  if (node.type === 'npc') {
    audio.playUiClick();
    hud.toggleNpc(true, node.npcId);
    return;
  }

  if (node.type === 'beacon') {
    const b = node.beacon;
    ensureStoryState(s);
    if (s.world.story.beaconsLit.includes(b.id)) return;
    const hasMatching = s.dragons.some((d) => d.element === b.element);
    if (!hasMatching) {
      audio.playUiClick();
      hud.showToast(`Bring a ${b.element.toUpperCase()} dragon in your brood to awaken the ${b.name}!`);
      return;
    }
    s.world.story.beaconsLit.push(b.id);
    storyWorld?.syncStoryVisuals(s.world.story, s.world.upgrades);
    audio.playVictoryFanfare();
    hud.showToast(`🔥 Awakened ${b.name}! A beam of light connects to the Island Heart (${s.world.story.beaconsLit.length}/${ELEMENTAL_BEACONS.length})!`);
    if (s.world.story.beaconsLit.length >= ELEMENTAL_BEACONS.length && !s.world.story.dreadnoughtDefeated) {
      storyWorld?.summonDreadnought();
      audio.setRaidMode('raid');
      audio.playRaidHorn();
      hud.showToast("⚔️ All 7 Beacons lit! Admiral Ironclaw's Dreadnought has arrived above Home Village!");
    }
    for (const msg of evaluateProgression(s, store, { silent: false })) hud.showToast(msg);
    store.save();
    renderAllHud();
    return;
  }

  if (node.type === 'barrier') {
    const br = node.barrier;
    ensureStoryState(s);
    if (s.world.story.barriersOpened.includes(br.id)) return;
    const hasMatch = s.dragons.some((d) => br.requiredElements.includes(d.element));
    if (!hasMatch) {
      audio.playUiClick();
      hud.showToast(br.hint);
      return;
    }
    s.world.story.barriersOpened.push(br.id);
    storyWorld?.syncStoryVisuals(s.world.story, s.world.upgrades);
    const parts = [];
    for (const r of br.rewards || []) {
      store.addItem(r.itemId, r.qty);
      parts.push(`+${r.qty} ${ITEMS[r.itemId]?.icon || ''}${ITEMS[r.itemId]?.name || r.itemId}`);
    }
    audio.playDiscovery();
    hud.showToast(`✨ Unsealed ${br.name}! Claimed ${parts.join(', ')}!`);
    store.save();
    renderAllHud();
    return;
  }

  if (node.type === 'forest_npc') {
    if (!s.world.forestState) s.world.forestState = { runesActivated: [], veyraMet: false, wispsCaught: 0, blessingsBestowed: 0 };
    s.world.forestState.veyraMet = true;
    audio.playDiscovery();
    store.save();
    hud.showToast('🌿 Veyra: "Welcome to the Magical Forest! Catch drifting Wisps & awaken the 3 Rune Stones to unlock the Enchantment Altar."');
    renderAllHud();
    return;
  }

  if (node.type === 'forest_wisp') {
    if (landmarksWorld?.magicalForest?.collectWisp(node)) {
      if (!s.world.forestState) s.world.forestState = { runesActivated: [], veyraMet: false, wispsCaught: 0, blessingsBestowed: 0 };
      s.world.forestState.wispsCaught = (s.world.forestState.wispsCaught || 0) + 1;
      store.addItem('wisp_essence', 1);
      audio.playPickup();
      store.save();
      hud.showToast('✨ Caught an Arcane Wisp! (+1 Wisp Essence)');
      renderAllHud();
    }
    return;
  }

  if (node.type === 'forest_rune') {
    if (!s.world.forestState) s.world.forestState = { runesActivated: [], veyraMet: false, wispsCaught: 0, blessingsBestowed: 0 };
    const lit = s.world.forestState.runesActivated || (s.world.forestState.runesActivated = []);
    if (!lit.includes(node.runeId)) {
      lit.push(node.runeId);
      landmarksWorld?.magicalForest?.syncForestState(s.world.forestState);
      audio.playDiscovery();
      store.save();
      const left = 3 - lit.length;
      hud.showToast(left > 0
        ? `🪨 Awakened ${node.runeName}! (${lit.length}/3 — ${left} remaining)`
        : '🔮 All 3 Rune Stones awakened! The Arcane Enchantment Altar is now active!'
      );
      renderAllHud();
    }
    return;
  }

  if (node.type === 'enchantment_altar') {
    const litCount = (s.world.forestState?.runesActivated || []).length;
    audio.playUiClick();
    if (litCount < 3) {
      hud.showToast(`🪨 Awaken all 3 Ancient Rune Stones first (${litCount}/3 awakened).`);
      return;
    }
    hud.toggleAltar(true);
    return;
  }

  if (node.type === 'fairy_ring') {
    audio.playDiscovery();
    if (node.destination === 'home') {
      const hy = getTerrainHeight(HOME_FAIRY_RING_WORLD.x, HOME_FAIRY_RING_WORLD.z);
      player.pos.set(HOME_FAIRY_RING_WORLD.x, hy + 0.5, HOME_FAIRY_RING_WORLD.z + 2.5);
      hud.showToast('🍄 Stepped through the Fairy Ring back to Home Village!');
    } else {
      player.pos.set(FOREST_FAIRY_RING_WORLD.x, FOREST_FAIRY_RING_WORLD.y + 0.4, FOREST_FAIRY_RING_WORLD.z + 2.5);
      hud.showToast('🌿 Stepped through the Fairy Ring into the Magical Forest!');
    }
    return;
  }

  if (node.type === 'garden_plot') {
    if (!s.world.gardenPlots) s.world.gardenPlots = {};
    const rec = s.world.gardenPlots[node.plotId];
    if (!rec || !rec.cropId) {
      audio.playUiClick();
      hud.toggleGarden(true, node.plotId);
      return;
    }
    if ((rec.progress || 0) >= 1) {
      const crop = GARDEN_CROPS.find((c) => c.id === rec.cropId) || GARDEN_CROPS[0];
      store.addItem(crop.id, crop.yieldQty);
      if (!s.world.outerStats) s.world.outerStats = { gardenHarvests: 0, teasBrewed: 0, storedEggsHatched: 0, claimedOuterObjectives: [] };
      s.world.outerStats.gardenHarvests = (s.world.outerStats.gardenHarvests || 0) + 1;
      delete s.world.gardenPlots[node.plotId];
      landmarksWorld?.sporeglowMarsh?.syncPlots(s.world.gardenPlots);
      audio.playPickup();
      store.save();
      hud.showToast(`🍄 Harvested +${crop.yieldQty} ${crop.icon} ${crop.name}!`);
      renderAllHud();
      return;
    }
    hud.showToast(`Still growing (${Math.floor((rec.progress || 0) * 100)}%)... Check back soon!`);
    return;
  }

  if (node.type === 'tea_pavilion') {
    audio.playUiClick();
    hud.toggleTea(true);
    return;
  }

  if (node.type === 'breeding_nest') {
    const bredEgg = s.eggs.find((e) => !e.hatched && e.location === 'breeding_nest');
    audio.playUiClick();
    if (!bredEgg) {
      hud.showToast('The Purple Breeding Nest is empty. Breed a pair at the Brood Sanctuary!');
      return;
    }
    hud.toggleEggInspect(true);
    return;
  }

  if (node.type === 'egg_tree') {
    audio.playUiClick();
    hud.toggleEggTree(true);
    return;
  }

  if (node.type === 'hibernation_nest') {
    const occupant = s.dragons.find((d) => d.hibernatingNestId === node.nestId);
    if (occupant) {
      occupant.hibernatingNestId = null;
      occupant.resting = false;
      occupant.order = 'Follow';
      if (!s.activeDragonId) s.activeDragonId = occupant.id;
      audio.playUiClick();
      store.save();
      hud.showToast(`☀️ Woke ${occupant.name} from hibernation! They are following you again.`);
      renderAllHud();
      return;
    }

    const totalHibernating = s.dragons.filter((d) => Boolean(d.hibernatingNestId)).length;
    if (totalHibernating >= 12) {
      hud.showToast('The Great Hibernation Cavern is at full capacity (12/12 dragons).');
      return;
    }

    // Prefer active dragon if it matches, otherwise any nearby following dragon of the matching element
    let candidate = s.dragons.find(
      (d) =>
        d.id === s.activeDragonId &&
        !d.hibernatingNestId &&
        d.element === node.element
    );
    if (!candidate) {
      candidate = s.dragons.find((d) => {
        if (d.hibernatingNestId || d.element !== node.element) return false;
        const ent = dragonEntities.get(d.id);
        return ent && ent.pos.distanceTo(player.pos) < 16;
      });
    }

    if (!candidate) {
      audio.playUiClick();
      hud.showToast(`${node.nestName} only fits a ${node.element.toUpperCase()} dragon! Bring a ${node.element} dragon following you here.`);
      return;
    }

    if (flightController?.active && flightController.dragonEntity?.record?.id === candidate.id) {
      hud.showToast(`Dismount ${candidate.name} (R) first so they can curl up in the nest.`);
      return;
    }

    candidate.hibernatingNestId = node.nestId;
    candidate.resting = true;
    candidate.order = 'Stay';
    if (s.activeDragonId === candidate.id) {
      const nextAwake = s.dragons.find((d) => !d.hibernatingNestId);
      s.activeDragonId = nextAwake ? nextAwake.id : null;
    }
    audio.playDiscovery();
    store.save();
    hud.showToast(`💤 ${candidate.name} entered hibernation in ${node.nestName}! All stats are now frozen.`);
    renderAllHud();
    return;
  }

  if (node.type === 'grotto_trade') {
    if (!store.consumeItem('sunberry', 2)) {
      hud.showToast('Tidewater Market needs 2 Sunberries for this trade!');
      return;
    }
    store.addItem('tide_pearl', 1);
    store.addItem('frostberry', 1);
    audio.playPickup();
    store.save();
    hud.showToast('🫧 Traded 2 Sunberries for +1 Tide Pearl & +1 Frostberry!');
    renderAllHud();
    return;
  }

  if (node.type === 'lumina_trade') {
    if (!store.consumeItem('moonshroom', 2)) {
      hud.showToast('Lumina Apothecary needs 2 Moonshrooms for this trade!');
      return;
    }
    store.addItem('starlight_shard', 1);
    store.addItem('honey_apple', 1);
    audio.playPickup();
    store.save();
    hud.showToast('💎 Traded 2 Moonshrooms for +1 Starlight Shard & +1 Honey Apple!');
    renderAllHud();
    return;
  }

  if (node.type === 'signpost' || node.type === 'waystone') {
    audio.playUiClick();
    hud.showToast(node.message);
    return;
  }

  if (node.type === 'moonpool') {
    for (const d of s.dragons) {
      if (d.hibernatingNestId) continue;
      d.hp = d.maxHp || 100;
      d.stamina = 100;
      d.injured = false;
      d.resting = false;
    }
    audio.playDiscovery();
    store.save();
    hud.showToast('✨ Moonpool waters restored all dragons to 100% Health & Stamina!');
    renderAllHud();
    return;
  }

  if (node.type === 'monolith') {
    const idx = node.monolithIdx;
    if (!Array.isArray(s.world.caveMonoliths)) s.world.caveMonoliths = [false, false, false];
    if (s.world.caveMonoliths[idx]) return;
    s.world.caveMonoliths[idx] = true;
    landmarksWorld?.starlightCave?.setMonolithLit?.(idx, true);
    audio.playSkyRing();
    const litCount = s.world.caveMonoliths.filter(Boolean).length;
    if (litCount === 3) {
      const blessedEgg = spawnCaveSanctuaryEgg(s);
      if (blessedEgg) {
        syncEggEntity(blessedEgg, GRAPHICS_PRESETS[s.settings.graphics]?.shadowsEnabled);
        hud.showToast('🌟 All 3 Monoliths awakened! A Radiant Rare-Mutation Egg appeared on the Sanctuary Dais!');
      } else {
        store.addItem('starlight_shard', 2);
        hud.showToast('🌟 All 3 Monoliths awakened! Starlight Sanctuary blessed you with +2 Starlight Shards!');
      }
      audio.playVictoryFanfare();
    } else {
      hud.showToast(`🔮 Awakened Monolith (${litCount}/3)! Light all 3 to summon a Starlight Blessing.`);
    }
    store.save();
    renderAllHud();
    return;
  }

  if (node.type === 'shrine') {
    if (node.cooldown > 0) {
      hud.showToast(`Shrine recharging (${Math.ceil(node.cooldown)}s)...`);
      return;
    }
    const kind = node.shrineKind;
    if (kind === 'well') {
      node.cooldown = 25;
      for (const d of s.dragons) d.mood = Math.min(100, d.mood + 20);
      audio.playSplash();
      hud.showToast('💧 Cool village well water lifted your dragons’ spirits (+20 Mood)!');
    } else if (kind === 'druid') {
      node.cooldown = 45;
      for (const d of s.dragons) d.xp += 35;
      audio.playDiscovery();
      hud.showToast('🌿 Druid Arch Blessing! All dragons gained +35 XP!');
    } else if (kind === 'waterfall') {
      node.cooldown = 30;
      for (const d of s.dragons) {
      if (d.hibernatingNestId) continue;
        d.hp = d.maxHp || 100;
        d.stamina = 100;
        d.injured = false;
        d.mood = Math.min(100, d.mood + 15);
      }
      audio.playSplash();
      hud.showToast('💧 Cascade Mist refreshed all dragons to full Health & Stamina!');
    } else if (kind === 'campfire') {
      node.cooldown = 5;
      const isNight = environment.getNightFactor() > 0.35;
      s.world.timeOfDay = isNight ? 0.34 : 0.88;
      audio.playEggPlace();
      hud.showToast(isNight ? '🌅 Rested by the beach fire until golden morning!' : '✨ Relaxed by the fire until starlight & fireflies!');
    } else if (kind === 'windmill') {
      node.cooldown = 6;
      player.velY = 18.5;
      player.grounded = false;
      audio.playTakeoff();
      hud.showToast('🪁 Caught the Cliff Windmill updraft!');
    } else if (kind === 'frost_obelisk') {
      node.cooldown = 20;
      const wilds = s.eggs.filter((e) => !e.hatched && isWildEggLocation(e.location));
      audio.playDiscovery();
      hud.showToast(
        wilds.length
          ? `❄️ Frost Chime resonates! ${wilds.length} wild egg(s) are glowing on your Atlas (press M)!`
          : '❄️ Frost Chime rings across the peak — new wild eggs appear each dawn!'
      );
    } else if (kind === 'volcano_forge') {
      if (store.getItemCount('driftwood') < 1 || store.getItemCount('meadow_stone') < 1) {
        hud.showToast('🌋 Caldera Forge needs 1 Driftwood + 1 Meadow Stone to craft 2 Hearth Embers.');
        return;
      }
      store.consumeItem('driftwood', 1);
      store.consumeItem('meadow_stone', 1);
      store.addItem('warm_ember', 2);
      audio.playEggPlace();
      hud.showToast('🌋 Crafted +2 Hearth Embers at the Caldera Forge!');
    } else if (kind === 'sky_sundial') {
      node.cooldown = 35;
      for (const r of flightController?.skyRings || []) r.userData.cooldown = 0;
      store.addItem('star_fruit', 1);
      audio.playVictoryFanfare();
      hud.showToast('☀️ Sun-Dial Arch chimed! All Golden Sky Rings refreshed & +1 Starlight Fruit!');
    }
    store.save();
    renderAllHud();
  }
}

function findNearestContextAction() {
  if (flightController?.active) return null;
  const s = store.get();
  const pPos = player.pos;

  // 0. Reclaim stolen eggs at southwest Raider Cove Raft
  if ((s.world.raid.stolenEggIds || []).length > 0) {
    const coveDist = Math.hypot(pPos.x - RAIDER_COVE_CAMP.x, pPos.z - RAIDER_COVE_CAMP.z);
    if (coveDist < 6.5) {
      return {
        label: 'Reclaim Stolen Egg(s)',
        run: () => reclaimStolenEggs()
      };
    }
  }

  // 1. Pick up any wild egg
  if (!player.carrying) {
    for (const egg of s.eggs) {
      if (egg.hatched || !isWildEggLocation(egg.location)) continue;
      const ent = eggEntities.get(egg.id);
      if (ent && pPos.distanceTo(ent.getWorldPosition()) < PLAYER.interactRange + 0.4) {
        return {
          label: `Pick Up ${egg.name}`,
          run: () => {
            egg.location = 'carried';
            s.player.carryingEggId = egg.id;
            player.carrying = true;
            village.setBeaconVisible(egg.id, false);
            s.tutorialStep = Math.max(s.tutorialStep, 1);
            audio.playPickup();
            hud.showToast(`Found ${egg.name}! Bring it to a Nest.`);
            store.save();
            renderAllHud();
          }
        };
      }
    }
  }

  // 2. Place carried egg into nearest open nest
  if (player.carrying && s.player.carryingEggId) {
    const carriedEgg = s.eggs.find((e) => e.id === s.player.carryingEggId);
    const occupied = new Set(s.eggs.filter((e) => !e.hatched && e.location === 'nest').map((e) => e.nestId));
    for (const nest of s.world.nests) {
      if (occupied.has(nest.id)) continue;
      const nPos = village.getNestWorldPos(nest.id);
      if (nPos && pPos.distanceTo(nPos) < PLAYER.interactRange + 0.7 && carriedEgg) {
        return {
          label: `Place Egg in ${nest.name}`,
          run: () => {
            carriedEgg.location = 'nest';
            carriedEgg.nestId = nest.id;
            s.player.carryingEggId = null;
            player.carrying = false;
            eggEntities.get(carriedEgg.id)?.syncVisibilityAndPosition((id) => village.getNestWorldPos(id));
            s.tutorialStep = Math.max(s.tutorialStep, 2);
            audio.playEggPlace();
            hud.showToast(`Placed in ${nest.name}!`);
            store.save();
            renderAllHud();
          }
        };
      }
    }
  }

  // 3. Warm an egg sitting in a nearby nest
  for (const egg of s.eggs) {
    if (egg.hatched || egg.location !== 'nest') continue;
    const nPos = village.getNestWorldPos(egg.nestId || 'nest_hearth');
    if (nPos && pPos.distanceTo(nPos) < PLAYER.interactRange + 0.5) {
      return {
        label: `Warm ${egg.name}`,
        run: () => handleWarmEgg(egg.id, false)
      };
    }
  }

  // 4. Open Breeding Sanctuary near Moonlit Arch
  if (pPos.distanceTo(village.sanctuaryWorldPos) < PLAYER.interactRange + 1.0) {
    return {
      label: 'Open Brood Sanctuary',
      run: () => {
        audio.playUiClick();
        hud.toggleSanctuary(true);
      }
    };
  }

  // 5. Interact with nearest dragon
  let nearestDragon = null;
  let nearestDist = PLAYER.interactRange + 0.5;
  for (const ent of dragonEntities.values()) {
    const d = pPos.distanceTo(ent.pos);
    if (d < nearestDist) {
      nearestDist = d;
      nearestDragon = ent;
    }
  }
  if (nearestDragon) {
    const st = getGrowthStage(nearestDragon.record.xp);
    return {
      label: st.canRide && !nearestDragon.record.injured ? `Ride ${nearestDragon.record.name}` : `Pet ${nearestDragon.record.name}`,
      run: () => {
        s.selectedDragonId = nearestDragon.record.id;
        if (st.canRide && !nearestDragon.record.injured) handleToggleMount();
        else handleDragonAction('pet');
      }
    };
  }

  // 6. Unified scan across Home Village, all 10 Island Biomes, and Starlight Cave rooms
  const pools = [
    { owner: village, list: village.interactables || [] },
    { owner: worldInteractables, list: worldInteractables?.interactables || [] },
    { owner: landmarksWorld?.starlightCave, list: landmarksWorld?.starlightCave?.interactables || [] },
    { owner: landmarksWorld?.starlightVillage, list: landmarksWorld?.starlightVillage?.interactables || [] },
    { owner: landmarksWorld?.waterfallCave, list: landmarksWorld?.waterfallCave?.interactables || [] },
    { owner: landmarksWorld?.slumberRegion, list: landmarksWorld?.slumberRegion?.interactables || [] },
    { owner: storyWorld, list: storyWorld?.interactables || [] },
    { owner: eggTreeWorld, list: eggTreeWorld?.interactables || [] }
  ];
  let closestNode = null;
  let closestOwner = null;
  let closestDist = Infinity;

  for (const pool of pools) {
    for (const node of pool.list) {
      if (!node.available) continue;
      const maxRange = node.range || PLAYER.interactRange;
      const d = pPos.distanceTo(node.pos);
      if (d < maxRange && d < closestDist) {
        closestDist = d;
        closestNode = node;
        closestOwner = pool.owner;
      }
    }
  }

  if (closestNode) {
    return {
      label: closestNode.label,
      run: () => handleWorldInteraction(closestNode, closestOwner)
    };
  }

  return null;
}

const hud = new HudManager(uiRoot, {
  isTouchDevice: input.isTouchDevice,
  onToggleMute: () => {
    const s = store.get();
    audio.unlock();
    s.settings.muted = !s.settings.muted;
    audio.setMuted(s.settings.muted);
    store.save();
    renderAllHud();
  },
  onCycleWeather: () => {
    const s = store.get();
    audio.unlock();
    audio.playUiClick();
    const curIdx = WEATHER_TYPES.findIndex((w) => w.id === s.world.weather);
    const next = WEATHER_TYPES[(curIdx + 1) % WEATHER_TYPES.length];
    s.world.weather = next.id;
    s.world.weatherTimer = 110;
    hud.showToast(`Weather shifted to ${next.icon} ${next.name}`);
    renderAllHud();
  },
  onToggleDayNight: () => {
    const s = store.get();
    audio.unlock();
    audio.playUiClick();
    const isNight = environment.getNightFactor() > 0.35;
    s.world.timeOfDay = isNight ? 0.34 : 0.88;
    hud.showToast(isNight ? 'Golden morning returns!' : 'Starlight falls — watch the fireflies glow!');
    renderAllHud();
  },
  onChangeGraphics: (presetId) => {
    audio.unlock();
    audio.playUiClick();
    applyGraphicsAndBuildWorld(presetId);
    store.save();
    hud.showToast(`Graphics set to ${GRAPHICS_PRESETS[presetId].label}`);
    renderAllHud();
  },
  onChangeDifficulty: (diffId) => {
    const s = store.get();
    if (!DIFFICULTIES[diffId]) return;
    audio.unlock();
    audio.playUiClick();
    s.settings.difficulty = diffId;
    store.save();
    hud.showToast(`Raid difficulty set to ${DIFFICULTIES[diffId].name}`);
    renderAllHud();
  },
  onSaveNow: () => {
    const s = store.get();
    s.player.pos = { x: Number(player.pos.x.toFixed(2)), z: Number(player.pos.z.toFixed(2)) };
    s.player.yaw = Number(player.yaw.toFixed(2));
    store.save();
    audio.playUiClick();
    hud.showToast('Island progress saved!');
  },
  onResetSave: () => {
    const fresh = store.reset();
    audio.setRaidMode('calm');
    applyGraphicsAndBuildWorld(fresh.settings.graphics);
    village.resetNodes();
    hud.showToast('Started a fresh island adventure!');
    renderAllHud();
  },
  onJoystick: (x, z) => input.setJoystick(x, z),
  onJump: () => input.triggerJump(),
  onInteract: () => input.triggerInteract(),
  onCastAbility: () => handleCastAbility(),
  onToggleMount: () => handleToggleMount(),
  onFlightAscend: (v) => input.setFlightAscend(v),
  onFlightDescend: (v) => input.setFlightDescend(v),
  onFlightBoost: (v) => input.setFlightBoost(v),
  onWarmEgg: (eggId, useEmber) => {
    audio.unlock();
    handleWarmEgg(eggId, useEmber);
  },
  onDragonAction: (action) => {
    audio.unlock();
    handleDragonAction(action);
  },
  onSelectDragon: (dragonId) => {
    const s = store.get();
    s.selectedDragonId = dragonId;
    audio.playUiClick();
    renderAllHud();
  },
  onToggleOrder: () => {
    const _st = store.get();
    const _ad = _st.dragons.find((d) => d.id === (_st.activeDragonId ?? _st.selectedDragonId));
    if (_ad?.hibernatingNestId) {
      hud.showToast('💤 Awaken this dragon before giving orders.');
      return;
    }
    const s = store.get();
    const d = store.getActiveDragon();
    if (!d) return;
    const cycle = ['Follow', 'Guard', 'Attack'];
    d.order = cycle[(cycle.indexOf(d.order) + 1) % cycle.length];
    audio.playUiClick();
    hud.showToast(`${d.name} order set to ${d.order}!`);
    store.save();
    renderAllHud();
  },
  onBreedPair: (a, b, nestId) => {
    audio.unlock();
    handleBreedPair(a, b, nestId);
  },
  onBuildNest: (kind) => {
    audio.unlock();
    handleBuildNest(kind);
  },
  onBuildDefense: (kind) => {
    audio.unlock();
    handleBuildDefense(kind);
  },
  onTriggerRaidNow: () => {
    audio.unlock();
    hud.toggleDefense(false);
    invasionManager.startWarning(store.get(), audio, (m) => hud.showToast(m));
    renderAllHud();
  },
  onFastTravel: (lmId) => {
    audio.unlock();
    handleFastTravel(lmId);
  },
  onRenameDragon: (dragonId, newName) => {
    const d = store.getDragonById(dragonId);
    if (!d) return;
    d.name = newName.slice(0, 16);
    store.save();
    audio.playUiClick();
    hud.showToast(`Renamed dragon to ${d.name}!`);
    renderAllHud();
  },
  onToggleFullscreen: () => {
    audio.unlock();
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  },
  onUnstuckToVillage: () => {
    audio.unlock();
    handleFastTravel('home_village');
  },
  onToggleArrowAltitude: () => {
    const s = store.get();
    audio.unlock();
    audio.playUiClick();
    s.settings.arrowFlightAltitude = !(s.settings.arrowFlightAltitude !== false);
    input.setArrowFlightAltitude(s.settings.arrowFlightAltitude);
    store.save();
    hud.showToast(
      s.settings.arrowFlightAltitude
        ? 'Flight ↑/↓ Arrows set to Climb / Dive!'
        : 'Flight ↑/↓ Arrows set to Forward / Slow Throttle.'
    );
    renderAllHud();
  },
  onBestowForestBlessing: (blessingId) => {
    const s = store.get();
    const spec = FOREST_BLESSINGS.find((b) => b.id === blessingId);
    const d = s.dragons.find((dr) => dr.id === s.activeDragonId && !dr.hibernatingNestId);
    if (!spec || !d) return;
    if (!spec.cost.every((c) => (s.inventory[c.itemId] || 0) >= c.qty)) {
      hud.showToast('Not enough Wisp Essence or ingredients for this Blessing!');
      return;
    }
    for (const c of spec.cost) store.consumeItem(c.itemId, c.qty);

    if (!d.blessings) d.blessings = [];
    if (!d.blessings.includes(spec.id)) d.blessings.push(spec.id);

    if (spec.id === 'swiftwing') {
      d.stamina = 100;
      d.xp = (d.xp || 0) + 60;
    } else if (spec.id === 'heartwood') {
      d.maxHp = (d.maxHp || 100) + 25;
      d.hp = d.maxHp;
      d.bond = Math.min(100, (d.bond || 0) + 20);
    } else if (spec.id === 'starweaver') {
      d.xp = (d.xp || 0) + 140;
      d.bond = Math.min(100, (d.bond || 0) + 30);
    }

    if (!s.world.forestState) s.world.forestState = { runesActivated: [], veyraMet: false, wispsCaught: 0, blessingsBestowed: 0 };
    s.world.forestState.blessingsBestowed = (s.world.forestState.blessingsBestowed || 0) + 1;

    audio.playDiscovery();
    store.save();
    hud.showToast(`${spec.icon} Bestowed ${spec.name} upon ${d.name}!`);
    renderAllHud();
  },
  onClaimOuterObjective: (objId) => {
    const s = store.get();
    if (!s.world.outerStats) s.world.outerStats = { gardenHarvests: 0, teasBrewed: 0, storedEggsHatched: 0, claimedOuterObjectives: [] };
    const claimed = s.world.outerStats.claimedOuterObjectives || (s.world.outerStats.claimedOuterObjectives = []);
    if (claimed.includes(objId)) return;

    const spec = OUTER_ISLE_CONTRACTS.find((o) => o.id === objId);
    if (!spec || !spec.evaluate(s).done) return;

    for (const r of spec.rewards || []) store.addItem(r.itemId, r.qty);
    if (spec.xpBonus || spec.bondBonus) {
      const active = s.dragons.find((d) => d.id === s.activeDragonId && !d.hibernatingNestId);
      if (active) {
        if (spec.xpBonus) active.xp = (active.xp || 0) + spec.xpBonus;
        if (spec.bondBonus) active.bond = Math.min(100, (active.bond || 0) + spec.bondBonus);
      }
    }
    claimed.push(objId);
    audio.playDiscovery();
    store.save();
    hud.showToast(`🏆 Completed "${spec.title}"! Reward: ${spec.rewardText}`);
    renderAllHud();
  },
  onPlantGardenCrop: (plotId, cropId) => { /* @phase12-seed-check */
    const s = store.get();
    const crop = GARDEN_CROPS.find((c) => c.id === cropId);
    if ((s.inventory?.[cropId] || 0) < 1) {
      audio.playUiClick();
      hud.showToast(`Need at least 1 ${crop?.name || cropId} in your bag! Get it at: ${crop?.source || 'across Broodisle'}`);
      return;
    }
    store.consumeItem(cropId, 1);
    if (!s.world.gardenPlots) s.world.gardenPlots = {};
    s.world.gardenPlots[plotId] = { cropId, progress: 0 };
    landmarksWorld?.sporeglowMarsh?.syncPlots(s.world.gardenPlots);
    audio.playUiClick();
    store.save();
    hud.showToast(`🌱 Planted 1 ${crop?.name || cropId}! Harvest +${crop?.yieldQty || 2} in ${GARDEN_GROW_SECONDS}s.`);
    renderAllHud();
  },
  onBrewTea: (recipeId) => {
    const s = store.get();
    const recipe = TEA_RECIPES.find((r) => r.id === recipeId);
    const d = s.dragons.find((dr) => dr.id === s.activeDragonId && !dr.hibernatingNestId);
    if (!recipe || !d) return;
    if (!recipe.cost.every((c) => (s.inventory[c.itemId] || 0) >= c.qty)) {
      hud.showToast('Not enough ingredients to brew this tea!');
      return;
    }
    for (const c of recipe.cost) store.consumeItem(c.itemId, c.qty);

    if (recipe.id === 'sunbloom_tea') {
      d.hp = d.maxHp || 100;
      d.hunger = 100;
      d.bond = Math.min(100, (d.bond || 0) + 25);
    } else if (recipe.id === 'frostwind_brew') {
      d.stamina = 100;
      d.mood = 100;
      d.xp = (d.xp || 0) + 55;
    } else if (recipe.id === 'starlight_elixir') {
      d.hp = d.maxHp || 100;
      d.stamina = 100;
      d.hunger = 100;
      d.mood = 100;
      d.xp = (d.xp || 0) + 130;
    }
    audio.playDiscovery();
    store.save();
    if (!s.world.outerStats) s.world.outerStats = { gardenHarvests: 0, teasBrewed: 0, storedEggsHatched: 0, claimedOuterObjectives: [] };
    s.world.outerStats.teasBrewed = (s.world.outerStats.teasBrewed || 0) + 1;
    store.save();
    hud.showToast(`${recipe.icon} Brewed ${recipe.name} for ${d.name}!`);
    renderAllHud();
  },
  onHatchStoredEgg: (eggId) => {
    const s = store.get();
    const egg = s.eggs.find((e) => e.id === eggId && !e.hatched);
    if (!egg) return;
    handleHatch(egg);
    if (!s.world.outerStats) s.world.outerStats = { gardenHarvests: 0, teasBrewed: 0, storedEggsHatched: 0, claimedOuterObjectives: [] };
    s.world.outerStats.storedEggsHatched = (s.world.outerStats.storedEggsHatched || 0) + 1;
    eggTreeWorld?.syncEggs(s.eggs);
    store.save();
    renderAllHud();
  },
  onStoreBredEggToTree: (eggId) => {
    const s = store.get();
    const egg = s.eggs.find((e) => e.id === eggId && !e.hatched);
    if (!egg) return;
    const treeCount = s.eggs.filter((e) => !e.hatched && e.location === 'egg_tree').length;
    if (treeCount >= MAX_TREE_EGGS) {
      hud.showToast(`Egg Cradle Tree is full (${MAX_TREE_EGGS}/${MAX_TREE_EGGS})!`);
      return;
    }
    egg.location = 'egg_tree';
    egg.nestId = null;
    audio.playPickup();
    eggTreeWorld?.syncEggs(s.eggs);
    store.save();
    hud.showToast(`🌳 Stored Mystery Egg on the Egg Cradle Tree (${treeCount + 1}/${MAX_TREE_EGGS})!`);
    renderAllHud();
  },
  onBuyUpgrade: (upId) => {
    const s = store.get();
    ensureStoryState(s);
    const spec = VILLAGE_UPGRADES.find((u) => u.id === upId);
    if (!spec || hasUpgrade(s, upId)) return;
    if (
      store.getItemCount('driftwood') < spec.cost.driftwood ||
      store.getItemCount('meadow_stone') < spec.cost.meadow_stone
    ) {
      hud.showToast('Gather more Driftwood & Meadow Stone first!');
      return;
    }
    store.consumeItem('driftwood', spec.cost.driftwood);
    store.consumeItem('meadow_stone', spec.cost.meadow_stone);
    s.world.upgrades.push(upId);
    storyWorld?.syncStoryVisuals(s.world.story, s.world.upgrades);
    refreshColliders();
    audio.playVictoryFanfare();
    hud.showToast(`${spec.icon} Built ${spec.name}!`);
    for (const msg of evaluateProgression(s, store, { silent: false })) hud.showToast(msg);
    store.save();
    renderAllHud();
  },
  onTradeOffer: (offerId) => {
    const s = store.get();
    const offer = TRADING_OFFERS.find((o) => o.id === offerId);
    if (!offer) return;
    const canAfford = Object.entries(offer.give).every(([id, q]) => store.getItemCount(id) >= q);
    if (!canAfford) {
      hud.showToast('Not enough items for this trade.');
      return;
    }
    for (const [id, q] of Object.entries(offer.give)) store.consumeItem(id, q);
    for (const [id, q] of Object.entries(offer.get)) store.addItem(id, q);
    audio.playPickup();
    store.save();
    hud.showToast(`⛺ Traded for ${offer.label}!`);
    renderAllHud();
  },
  onCycleAccessory: (dragonId) => {
    const s = store.get();
    ensureStoryState(s);
    const d = store.getDragonById(dragonId);
    const ent = dragonEntities.get(dragonId);
    if (!d || !ent) return;
    const unlocked = s.world.story.unlockedAccessories || ['none'];
    const curIdx = unlocked.indexOf(d.accessory || 'none');
    const nextAcc = unlocked[(curIdx + 1) % unlocked.length] || 'none';
    ent.setAccessory(nextAcc);
    audio.playUiClick();
    store.save();
    const spec = DRAGON_ACCESSORIES[nextAcc] || DRAGON_ACCESSORIES.none;
    hud.showToast(`${d.name} equipped ${spec.icon} ${spec.name}!`);
    renderAllHud();
  },
  onSummonBoss: () => {
    audio.unlock();
    if (storyWorld?.summonDreadnought()) {
      audio.setRaidMode('raid');
      audio.playRaidHorn();
      hud.showToast("⚔️ Admiral Ironclaw's Dreadnought has arrived above Home Village! Press X to attack!");
      renderAllHud();
    }
  },
  onRequestRender: () => renderAllHud()
});

window.addEventListener('keydown', (e) => {
  if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
  if (e.code === 'KeyB') {
    audio.unlock();
    audio.playUiClick();
    hud.toggleSanctuary(!hud.sanctuaryOpen);
  }
  if (e.code === 'KeyM') {
    audio.unlock();
    audio.playUiClick();
    hud.toggleMap(!hud.mapOpen);
  }
  if (e.code === 'KeyV') {
    audio.unlock();
    audio.playUiClick();
    hud.toggleDefense(!hud.defenseOpen);
  }
  if (e.code === 'KeyJ') {
    audio.unlock();
    audio.playUiClick();
    hud.toggleCodex(!hud.codexOpen);
  }
  if (e.code === 'Escape' && hud.isAnyModalOpen()) {
    audio.playUiClick();
    hud.closeAllModals();
  }
});

evaluateProgression(state, store, { silent: true });
applyGraphicsAndBuildWorld(state.settings.graphics);
renderAllHud();

function handleViewportResize() {
  const preset = GRAPHICS_PRESETS[store.get().settings.graphics] || GRAPHICS_PRESETS.medium;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, preset.pixelRatioCap));
  renderer.setSize(window.innerWidth, window.innerHeight);
  hud.updateMobileGate();
}

window.addEventListener('resize', handleViewportResize);
window.addEventListener('orientationchange', () => setTimeout(handleViewportResize, 120));
document.addEventListener('fullscreenchange', () => setTimeout(handleViewportResize, 80));
document.addEventListener('webkitfullscreenchange', () => setTimeout(handleViewportResize, 80));

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    audio.suspend();
    const s = store.get();
    if (player) {
      s.player.pos = { x: Number(player.pos.x.toFixed(2)), z: Number(player.pos.z.toFixed(2)) };
      s.player.yaw = Number(player.yaw.toFixed(2));
    }
    store.save();
  } else {
    lastTime = performance.now();
    audio.resume();
  }
});

canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  hud.showToast('Graphics context paused — restoring Broodisle...');
});

canvas.addEventListener('webglcontextrestored', () => {
  applyGraphicsAndBuildWorld(store.get().settings.graphics);
  renderAllHud();
});

let lastTime = performance.now();
let elapsed = 0;
let hudRefreshTimer = 0;
let autosaveTimer = 15;

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;
  elapsed += dt;

  const s = store.get();
  input.setFlying(Boolean(flightController?.active));
  const frameInput = input.sample();

  // Live FPS sampling + gentle mobile adaptive resolution guard
  fpsFrames++;
  fpsAccum += dt;
  if (fpsAccum >= 1.0) {
    currentFps = Math.round(fpsFrames / fpsAccum);
    fpsFrames = 0;
    fpsAccum = 0;
    if (input.isTouchDevice && currentFps < 26) {
      lowFpsStreak++;
      if (lowFpsStreak >= 3 && renderer.getPixelRatio() > 0.85) {
        renderer.setPixelRatio(0.85);
        lowFpsStreak = 0;
      }
    } else {
      lowFpsStreak = 0;
    }
  }

  // Safely pause raids, decay & movement while inspecting Atlas, Sanctuary, Defense or Settings
  if (hud.isAnyModalOpen()) {
    renderer.render(scene, camera);
    return;
  }

  s.world.timeOfDay += dt / WORLD.dayLengthSeconds;
  if (s.world.timeOfDay >= 1) {
    s.world.timeOfDay -= 1;
    s.world.day += 1;
    const spawned = maybeSpawnDailyWildEgg(s);
    if (spawned) {
      syncEggEntity(spawned.egg, GRAPHICS_PRESETS[s.settings.graphics]?.shadowsEnabled);
      hud.showToast(`🌅 Day ${s.world.day}: A fresh ${spawned.egg.name} appeared in ${spawned.regionName}!`);
      store.save();
    }
  }

  s.world.weatherTimer = (s.world.weatherTimer || 95) - dt;
  if (s.world.weatherTimer <= 0) {
    s.world.weatherTimer = 85 + Math.random() * 70;
    const next = WEATHER_TYPES[Math.floor(Math.random() * WEATHER_TYPES.length)];
    s.world.weather = next.id;
  }

  if (frameInput.mountToggle) handleToggleMount();
  if (frameInput.ability) handleCastAbility();

  if (flightController?.active) {
    flightController.update(
      dt,
      elapsed,
      frameInput,
      camera,
      audio,
      () => {
        hud.showToast('Golden Sky Ring! Stamina refilled & +15 XP!');
        renderAllHud();
      },
      () => {
        hud.showToast('Landed gracefully on Broodisle!');
        renderAllHud();
      }
    );
  } else {
    player.update(dt, elapsed, frameInput, allColliders, camera, audio);
    flightController?.updateRingsOnly(dt, elapsed);
  }

  checkLandmarkDiscoveries();

  terrain.update(elapsed);
  environment.update(elapsed, dt, s.world.timeOfDay, camera, s.world.weather, player.pos, currentBiomeId);
  const nightFactor = environment.getNightFactor();
  landmarksWorld.update(elapsed, nightFactor, dt);
  worldInteractables?.update(elapsed, dt);
  village.update(elapsed, dt, nightFactor);
  player.setNightLantern(nightFactor);

  const waterfallDist = Math.hypot(player.pos.x + 74, player.pos.z - 24);
  const wfProx = Math.max(0, 1 - waterfallDist / 34);
  audio.setWeatherAmbience(s.world.weather === 'drizzle' ? 1 : 0, wfProx, flightController?.active);

  storyWorld?.update(elapsed, dt, camera, player.pos);
  eggTreeWorld?.update(elapsed);
  if (s.world.gardenPlots) { /* @phase12-garden-tick */
    let plotsDirty = false;
    for (const rec of Object.values(s.world.gardenPlots)) {
      if (rec && rec.cropId && (rec.progress || 0) < 1) {
        rec.progress = Math.min(1, (rec.progress || 0) + dt / GARDEN_GROW_SECONDS);
        plotsDirty = true;
      }
    }
    if (plotsDirty) landmarksWorld?.sporeglowMarsh?.syncPlots(s.world.gardenPlots);
  }

  // Passive Training Ring XP for Guard dragons
  if (hasUpgrade(s, 'training_ring')) {
    trainingRingTimer -= dt;
    if (trainingRingTimer <= 0) {
      trainingRingTimer = 10;
      for (const d of s.dragons) {
      if (d.hibernatingNestId) continue;
        if (d.order === 'Guard' && !d.injured) {
          d.xp += 4;
          d.stamina = Math.min(100, (d.stamina || 100) + 15);
        }
      }
    }
  }

  // Live progression auto-check (auto-completes any newly met chapters or contracts)
  progressionCheckTimer -= dt;
  if (progressionCheckTimer <= 0) {
    progressionCheckTimer = 1.5;
    const notes = evaluateProgression(s, store, { silent: false });
    if (notes.length > 0) {
      audio.playDiscovery();
      for (const msg of notes) hud.showToast(msg);
      store.save();
      renderAllHud();
    }
  }

  // Update raids, Raider Cove guards, Dreadnought Boss, Sunstone Towers & cartoon projectiles
  const hostiles = invasionManager.getAllHostiles();
  if (storyWorld?.bossEntity?.state === 'active') hostiles.push(storyWorld.bossEntity);
  invasionManager.update(dt, elapsed, s, camera, village, dragonEntities, defensesFx, audio, {
    onToast: (msg) => hud.showToast(msg),
    onEggGrabbed: (egg) => {
      syncEggEntity(egg, GRAPHICS_PRESETS[s.settings.graphics]?.shadowsEnabled);
      hud.showToast(`⚠️ A raider snatched ${egg.name}! Bonk them before they reach the sea!`);
    },
    onEggStolenToCove: (egg) => {
      syncEggEntity(egg, GRAPHICS_PRESETS[s.settings.graphics]?.shadowsEnabled);
      hud.showToast(`🏴‍☠️ ${egg.name} was taken to southwest Raider Cove Raft! Launch a recovery raid!`);
      store.save();
    },
    onDragonResting: (dRec) => {
      hud.showToast(`💤 ${dRec.name} got bonked and curled up to rest & recover.`);
    },
    onRaidVictory: () => {
      store.addItem('driftwood', 2);
      store.addItem('meadow_stone', 2);
      store.addItem('warm_ember', 1);
      store.save();
      hud.showToast('🎉 Raid repelled! Earned +2 Driftwood, +2 Stone & +1 Hearth Ember!');
      renderAllHud();
    },
    onCoveCleared: () => {
      reclaimStolenEggs();
    }
  });

  defensesFx.update(dt, elapsed, hostiles, s.world.defenses, audio, handleRaiderDefeated);

  const nestSpeedMul = hasUpgrade(s, 'greenhouse') ? 1.5 : 1.0;
  for (const eggEnt of eggEntities.values()) {
    eggEnt.update(dt, elapsed, player, s.world.nests, (id) => village.getNestWorldPos(id), nightFactor, audio, handleHatch, nestSpeedMul);
  }

  const allDragonEnts = Array.from(dragonEntities.values());
  for (const dEnt of allDragonEnts) {
    dEnt.update(dt, elapsed, player, village.nestWorldPos, allColliders, allDragonEnts, hostiles, defensesFx, audio, handleRaiderDefeated);
  }

  currentContextAction = findNearestContextAction();
  hud.setInteractPrompt(currentContextAction ? currentContextAction.label : null);
  if (frameInput.interact && currentContextAction) currentContextAction.run();

  audio.update(dt);

  hudRefreshTimer += dt;
  if (hudRefreshTimer >= 0.35) {
    hudRefreshTimer = 0;
    renderAllHud();
  }

  autosaveTimer -= dt;
  if (autosaveTimer <= 0) {
    autosaveTimer = 15;
    s.player.pos = { x: Number(player.pos.x.toFixed(2)), z: Number(player.pos.z.toFixed(2)) };
    s.player.yaw = Number(player.yaw.toFixed(2));
    store.save();
  }

  renderer.render(scene, camera);
}

requestAnimationFrame(animate);
