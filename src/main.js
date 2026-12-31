// @broodisle-phase4
import * as THREE from 'three';
import './ui/styles.css';
import { GRAPHICS_PRESETS, LIMITS, NEST_BUILD_COST, PLAYER, WORLD } from './config.js';
import { createDragonRecordFromEgg, getGrowthStage, pickDragonName } from './data/dragons.js';
import { RARE_MUTATIONS } from './data/genes.js';
import { FLOATING_PLATFORMS, LANDMARKS, WEATHER_TYPES } from './data/landmarks.js';
import { store } from './core/state.js';
import { AudioEngine } from './core/audio.js';
import { InputManager } from './core/input.js';
import { createTerrain, getBiomeAt, getTerrainHeight } from './world/terrain.js';
import { createEnvironment } from './world/environment.js';
import { createVillage } from './world/village.js';
import { createIslandLandmarks } from './world/landmarks.js';
import { PlayerController } from './entities/player.js';
import { EggEntity, isWildEggLocation } from './entities/egg.js';
import { DragonEntity } from './entities/dragon.js';
import { FlightController } from './entities/flight.js';
import { breedDragons } from './systems/breeding.js';
import { HudManager } from './ui/hud.js';

const canvas = document.getElementById('game-canvas');
const uiRoot = document.getElementById('ui-root');

const state = store.get();
const audio = new AudioEngine(state.settings.muted);
const input = new InputManager(canvas, () => audio.unlock());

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
let player = null;
let flightController = null;
const eggEntities = new Map();
const dragonEntities = new Map();
let allColliders = [];
let currentContextAction = null;
let currentBiomeId = 'home_village';

function getSelectedDragonEntity() {
  const rec = store.getActiveDragon();
  return rec ? dragonEntities.get(rec.id) || null : null;
}

function getWorldMeta() {
  return {
    biomeId: currentBiomeId,
    moveMode: player ? player.getMovementMode() : 'Walking',
    playerX: player ? player.pos.x : 0,
    playerZ: player ? player.pos.z : 0,
    playerYaw: player ? player.yaw : 0
  };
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
  if (village) scene.remove(village.group);
  if (player) scene.remove(player.group);
  for (const e of eggEntities.values()) scene.remove(e.group);
  eggEntities.clear();
  for (const d of dragonEntities.values()) scene.remove(d.group);
  dragonEntities.clear();

  terrain = createTerrain(preset);
  environment = createEnvironment(scene, preset);
  village = createVillage(preset.shadowsEnabled, s.world.nests);
  landmarksWorld = createIslandLandmarks(preset);
  scene.add(terrain.group, environment.group, village.group, landmarksWorld.group);

  allColliders = [...environment.colliders, ...village.colliders, ...landmarksWorld.colliders];

  player = new PlayerController(s.player.pos, s.player.yaw, preset.shadowsEnabled);
  player.carrying = Boolean(s.player.carryingEggId);
  scene.add(player.group);

  for (const egg of s.eggs) {
    syncEggEntity(egg, preset.shadowsEnabled);
  }
  s.dragons.forEach((d, idx) => syncDragonEntity(d, preset.shadowsEnabled, idx));

  flightController = new FlightController(scene, preset.shadowsEnabled);
}

function handleHatch(eggRecord) {
  if (eggRecord.hatched) return;
  const s = store.get();
  eggRecord.hatched = true;
  eggRecord.progress = 1;
  s.stats.eggsHatched += 1;
  s.tutorialStep = Math.max(s.tutorialStep, 3);

  const eggEnt = eggEntities.get(eggRecord.id);
  eggEnt?.triggerHatchBurst();
  audio.playHatchFanfare();

  const existingNames = new Set(s.dragons.map((d) => d.name));
  const newName = pickDragonName(eggRecord.element, existingNames, s.dragons.length);
  const newDragon = createDragonRecordFromEgg(eggRecord, newName);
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
  hud.render(s, flightController?.getHudState(), environment.getNightFactor(), getWorldMeta());
}

function handleWarmEgg(eggId, useEmber) {
  const s = store.get();
  const egg = s.eggs.find((e) => e.id === eggId && !e.hatched && e.location === 'nest');
  if (!egg) return;

  const ent = eggEntities.get(egg.id);
  if (useEmber) {
    if (!store.consumeItem('warm_ember', 1)) {
      hud.showToast('No Hearth Embers left.');
      return;
    }
    ent?.triggerWarmBoost(0.45);
    hud.showToast('The Hearth Ember fills the nest with warm light!');
  } else {
    ent?.triggerWarmBoost(0.16);
    hud.showToast('You gently warm the egg...');
  }

  audio.playEggWobble();
  if (egg.progress >= 1) handleHatch(egg);
  else hud.render(s, flightController?.getHudState(), environment.getNightFactor(), getWorldMeta());
}

function handleDragonAction(action) {
  const s = store.get();
  const dragon = store.getActiveDragon();
  const dragonEnt = getSelectedDragonEntity();
  if (!dragon || !dragonEnt) return;

  if (action === 'eat') {
    if (!store.consumeItem('sunberry', 1)) {
      hud.showToast('Pick some Sunberries from meadow bushes first!');
      return;
    }
    const promoted = dragonEnt.triggerAction('eat', audio);
    hud.showToast(promoted ? `${dragon.name} grew into a ${promoted.name}!` : `${dragon.name} happily munched a Sunberry!`);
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
  hud.render(s, flightController?.getHudState(), environment.getNightFactor(), getWorldMeta());
}

function handleToggleMount() {
  const s = store.get();
  audio.unlock();
  if (!flightController) return;

  if (flightController.active) {
    flightController.dismount(audio);
    camera.fov = 56;
    camera.updateProjectionMatrix();
    hud.showToast('Landed safely on Broodisle!');
    hud.render(s, null, environment.getNightFactor(), getWorldMeta());
    return;
  }

  const dragon = store.getActiveDragon();
  const dragonEnt = getSelectedDragonEntity();
  if (!dragon || !dragonEnt) {
    hud.showToast('Hatch and raise a dragon first!');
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
  hud.showToast(`Soaring with ${dragon.name}! Space to climb, Shift to boost, C to dive.`);
  hud.render(s, flightController.getHudState(), environment.getNightFactor(), getWorldMeta());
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

  s.eggs.push(res.egg);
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
  hud.render(s, flightController?.getHudState(), environment.getNightFactor(), getWorldMeta());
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

  const extraSpots = [
    { x: 9.2, z: 3.4 },
    { x: 11.4, z: -13.2 },
    { x: -1.8, z: 10.6 }
  ];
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
  hud.render(s, flightController?.getHudState(), environment.getNightFactor(), getWorldMeta());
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
  if (lm.id === 'home_village') {
    tx = 0.4;
    tz = 5.5;
  } else if (lm.id === 'sky_isles') {
    const plat = FLOATING_PLATFORMS[0];
    tx = plat.x - 2.2;
    tz = plat.z + 2.2;
    ty = plat.y + 0.3;
  } else if (lm.id === 'ember_volcano') {
    tx = 68;
    tz = -61; // Safe crater rim overlook
  } else if (lm.id === 'cascade_waterfalls') {
    tx = -60;
    tz = 26;
  }

  player.setPosition(tx, tz, Math.PI, ty);
  // Bring following dragons nearby
  let idx = 0;
  for (const dEnt of dragonEntities.values()) {
    if (dEnt.record.order === 'Follow') {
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
  hud.render(s, null, environment.getNightFactor(), getWorldMeta());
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

function findNearestContextAction() {
  if (flightController?.active) return null;
  const s = store.get();
  const pPos = player.pos;

  // 1. Pick up any wild egg across all 7 island biomes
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
            hud.showToast(`Found ${egg.name}! Carry it back to a Nest (or use Map Fast Travel to Home Village).`);
            store.save();
            hud.render(s, null, environment.getNightFactor(), getWorldMeta());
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
            hud.render(s, null, environment.getNightFactor(), getWorldMeta());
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
      label: st.canRide ? `Ride ${nearestDragon.record.name}` : `Pet ${nearestDragon.record.name}`,
      run: () => {
        s.selectedDragonId = nearestDragon.record.id;
        if (st.canRide) handleToggleMount();
        else handleDragonAction('pet');
      }
    };
  }

  // 6. Gather nodes
  let closestNode = null;
  let closestDist = PLAYER.interactRange;
  for (const node of village.interactables) {
    if (!node.available) continue;
    const d = pPos.distanceTo(node.pos);
    if (d < closestDist) {
      closestDist = d;
      closestNode = node;
    }
  }
  if (closestNode) {
    return {
      label: closestNode.label,
      run: () => {
        if (village.harvestNode(closestNode)) {
          store.addItem(closestNode.itemId, closestNode.qty);
          if (closestNode.itemId === 'sunberry') s.stats.berriesPicked += closestNode.qty;
          audio.playPickup();
          hud.showToast(`Gathered +${closestNode.qty} ${closestNode.itemId.replace('_', ' ')}!`);
          hud.render(s, null, environment.getNightFactor(), getWorldMeta());
        }
      }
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
    hud.render(s, flightController?.getHudState(), environment.getNightFactor(), getWorldMeta());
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
    hud.render(s, flightController?.getHudState(), environment.getNightFactor(), getWorldMeta());
  },
  onToggleDayNight: () => {
    const s = store.get();
    audio.unlock();
    audio.playUiClick();
    const isNight = environment.getNightFactor() > 0.35;
    s.world.timeOfDay = isNight ? 0.34 : 0.88;
    hud.showToast(isNight ? 'Golden morning returns!' : 'Starlight falls — watch the fireflies glow!');
    hud.render(s, flightController?.getHudState(), isNight ? 0 : 1, getWorldMeta());
  },
  onChangeGraphics: (presetId) => {
    audio.unlock();
    audio.playUiClick();
    applyGraphicsAndBuildWorld(presetId);
    store.save();
    hud.showToast(`Graphics set to ${GRAPHICS_PRESETS[presetId].label}`);
    hud.render(store.get(), null, environment.getNightFactor(), getWorldMeta());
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
    applyGraphicsAndBuildWorld(fresh.settings.graphics);
    village.resetNodes();
    hud.showToast('Started a fresh island adventure!');
    hud.render(fresh, null, environment.getNightFactor(), getWorldMeta());
  },
  onJoystick: (x, z) => input.setJoystick(x, z),
  onJump: () => input.triggerJump(),
  onInteract: () => input.triggerInteract(),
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
    hud.render(s, flightController?.getHudState(), environment.getNightFactor(), getWorldMeta());
  },
  onToggleOrder: () => {
    const s = store.get();
    const d = store.getActiveDragon();
    if (!d) return;
    d.order = d.order === 'Follow' ? 'Guard' : 'Follow';
    audio.playUiClick();
    hud.showToast(`${d.name} will now ${d.order === 'Follow' ? 'follow you' : 'guard the nest'}.`);
    store.save();
    hud.render(s, flightController?.getHudState(), environment.getNightFactor(), getWorldMeta());
  },
  onBreedPair: (a, b, nestId) => {
    audio.unlock();
    handleBreedPair(a, b, nestId);
  },
  onBuildNest: (kind) => {
    audio.unlock();
    handleBuildNest(kind);
  },
  onFastTravel: (lmId) => {
    audio.unlock();
    handleFastTravel(lmId);
  },
  onRequestRender: () => {
    hud.render(store.get(), flightController?.getHudState(), environment.getNightFactor(), getWorldMeta());
  }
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
});

applyGraphicsAndBuildWorld(state.settings.graphics);
hud.render(state, null, 0, getWorldMeta());

window.addEventListener('resize', () => {
  const preset = GRAPHICS_PRESETS[store.get().settings.graphics] || GRAPHICS_PRESETS.medium;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, preset.pixelRatioCap));
  renderer.setSize(window.innerWidth, window.innerHeight);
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
  const frameInput = input.sample();

  s.world.timeOfDay += dt / WORLD.dayLengthSeconds;
  if (s.world.timeOfDay >= 1) {
    s.world.timeOfDay -= 1;
    s.world.day += 1;
  }

  // Gentle weather progression
  s.world.weatherTimer = (s.world.weatherTimer || 95) - dt;
  if (s.world.weatherTimer <= 0) {
    s.world.weatherTimer = 85 + Math.random() * 70;
    const next = WEATHER_TYPES[Math.floor(Math.random() * WEATHER_TYPES.length)];
    s.world.weather = next.id;
  }

  if (frameInput.mountToggle) handleToggleMount();

  if (flightController?.active) {
    flightController.update(dt, elapsed, frameInput, camera, audio, () => {
      hud.showToast('Golden Sky Ring! Stamina refilled & +15 XP!');
      hud.render(s, flightController.getHudState(), environment.getNightFactor(), getWorldMeta());
    });
  } else {
    player.update(dt, elapsed, frameInput, allColliders, camera, audio);
    flightController?.updateRingsOnly(dt, elapsed);
  }

  checkLandmarkDiscoveries();

  terrain.update(elapsed);
  landmarksWorld.update(elapsed);
  environment.update(elapsed, dt, s.world.timeOfDay, camera, s.world.weather, player.pos, currentBiomeId);
  const nightFactor = environment.getNightFactor();
  village.update(elapsed, dt, nightFactor);
  player.setNightLantern(nightFactor);

  // Subtle waterfall & rain ambience modulation
  const waterfallDist = Math.hypot(player.pos.x + 74, player.pos.z - 24);
  const wfProx = Math.max(0, 1 - waterfallDist / 34);
  audio.setWeatherAmbience(s.world.weather === 'drizzle' ? 1 : 0, wfProx, flightController?.active);

  for (const eggEnt of eggEntities.values()) {
    eggEnt.update(dt, elapsed, player, s.world.nests, (id) => village.getNestWorldPos(id), nightFactor, audio, handleHatch);
  }

  const allDragonEnts = Array.from(dragonEntities.values());
  for (const dEnt of allDragonEnts) {
    dEnt.update(dt, elapsed, player, village.nestWorldPos, allColliders, allDragonEnts);
  }

  currentContextAction = findNearestContextAction();
  hud.setInteractPrompt(currentContextAction ? currentContextAction.label : null);
  if (frameInput.interact && currentContextAction) currentContextAction.run();

  audio.update(dt);

  hudRefreshTimer += dt;
  if (hudRefreshTimer >= 0.35) {
    hudRefreshTimer = 0;
    hud.render(s, flightController?.getHudState(), nightFactor, getWorldMeta());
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
