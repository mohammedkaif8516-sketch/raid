import * as THREE from 'three';
import './ui/styles.css';
import { GRAPHICS_PRESETS, PLAYER, WORLD } from './config.js';
import { createDragonRecordFromEgg } from './data/dragons.js';
import { store } from './core/state.js';
import { AudioEngine } from './core/audio.js';
import { InputManager } from './core/input.js';
import { createTerrain } from './world/terrain.js';
import { createEnvironment } from './world/environment.js';
import { createVillage } from './world/village.js';
import { PlayerController } from './entities/player.js';
import { EggEntity } from './entities/egg.js';
import { DragonEntity } from './entities/dragon.js';
import { HudManager } from './ui/hud.js';

const canvas = document.getElementById('game-canvas');
const uiRoot = document.getElementById('ui-root');

const state = store.get();
const audio = new AudioEngine(state.settings.muted);
const input = new InputManager(canvas, () => audio.unlock());

// Renderer setup with warm storybook tone mapping
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.25, 320);

let terrain = null;
let environment = null;
let village = null;
let player = null;
let eggEntity = null;
let dragonEntity = null;
let allColliders = [];
let currentContextAction = null;

function applyGraphicsAndBuildWorld(presetId) {
  const preset = GRAPHICS_PRESETS[presetId] || GRAPHICS_PRESETS.medium;
  const s = store.get();
  s.settings.graphics = preset.id;

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, preset.pixelRatioCap));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = preset.shadowsEnabled;

  // Tear down previous world meshes cleanly
  if (terrain) {
    scene.remove(terrain.group);
    terrain.dispose();
  }
  if (environment) {
    scene.remove(environment.group);
    environment.dispose();
  }
  if (village) {
    scene.remove(village.group);
  }
  if (player) {
    scene.remove(player.group);
  }
  if (eggEntity) {
    scene.remove(eggEntity.group);
  }
  if (dragonEntity) {
    scene.remove(dragonEntity.group);
  }

  terrain = createTerrain(preset);
  environment = createEnvironment(scene, preset);
  village = createVillage(preset.shadowsEnabled);
  scene.add(terrain.group, environment.group, village.group);

  allColliders = [...environment.colliders, ...village.colliders];

  player = new PlayerController(s.player.pos, s.player.yaw, preset.shadowsEnabled);
  player.carrying = Boolean(s.player.carryingEggId);
  scene.add(player.group);

  const starterEgg = s.eggs[0];
  if (starterEgg) {
    eggEntity = new EggEntity(starterEgg, preset.shadowsEnabled);
    eggEntity.syncVisibilityAndPosition(village.nestWorldPos);
    scene.add(eggEntity.group);
    village.setBeaconVisible(!starterEgg.hatched && starterEgg.location === 'meadow');
  } else {
    eggEntity = null;
    village.setBeaconVisible(false);
  }

  const activeDragon = store.getActiveDragon();
  if (activeDragon) {
    dragonEntity = new DragonEntity(activeDragon, preset.shadowsEnabled);
    scene.add(dragonEntity.group);
  } else {
    dragonEntity = null;
  }
}

function handleHatch(eggRecord) {
  if (eggRecord.hatched) return;
  const s = store.get();
  eggRecord.hatched = true;
  eggRecord.progress = 1;
  s.stats.eggsHatched += 1;
  s.tutorialStep = Math.max(s.tutorialStep, 3);

  eggEntity?.triggerHatchBurst();
  village.setNestBoosted(false);
  audio.playHatchFanfare();

  const newDragon = createDragonRecordFromEgg(eggRecord, 'Pip');
  newDragon.pos = { x: WORLD.nestPosition.x - 0.3, z: WORLD.nestPosition.z + 1.4 };
  s.dragons.push(newDragon);
  s.selectedDragonId = newDragon.id;

  const preset = GRAPHICS_PRESETS[s.settings.graphics] || GRAPHICS_PRESETS.medium;
  dragonEntity = new DragonEntity(newDragon, preset.shadowsEnabled);
  scene.add(dragonEntity.group);
  dragonEntity.triggerAction('play', audio);

  store.save();
  hud.showToast('Pip hatched from the Sunlit Egg!');
  hud.render(s);
}

function handleWarmEgg(useEmber) {
  const s = store.get();
  const egg = s.eggs[0];
  if (!egg || egg.hatched || egg.location !== 'nest') return;

  if (useEmber) {
    if (!store.consumeItem('warm_ember', 1)) {
      hud.showToast('No Hearth Embers left.');
      return;
    }
    eggEntity?.triggerWarmBoost(0.45);
    hud.showToast('The Hearth Ember fills the nest with cozy warmth!');
  } else {
    eggEntity?.triggerWarmBoost(0.14);
    hud.showToast('You gently warm the egg...');
  }

  audio.playEggWobble();
  village.setNestBoosted(true);
  if (egg.progress >= 1) {
    handleHatch(egg);
  } else {
    hud.render(s);
  }
}

function handleDragonAction(action) {
  const s = store.get();
  const dragon = store.getActiveDragon();
  if (!dragon || !dragonEntity) return;

  if (action === 'eat') {
    if (!store.consumeItem('sunberry', 1)) {
      hud.showToast('Pick some Sunberries from meadow bushes first!');
      return;
    }
    const promoted = dragonEntity.triggerAction('eat', audio);
    hud.showToast(promoted ? `${dragon.name} grew into a ${promoted.name}!` : `${dragon.name} happily munched a Sunberry!`);
  } else if (action === 'pet') {
    const promoted = dragonEntity.triggerAction('pet', audio);
    hud.showToast(promoted ? `${dragon.name} grew into a ${promoted.name}!` : `${dragon.name} purrs warmly!`);
  } else if (action === 'play') {
    const promoted = dragonEntity.triggerAction('play', audio);
    hud.showToast(promoted ? `${dragon.name} grew into a ${promoted.name}!` : `${dragon.name} hops joyfully!`);
  } else if (action === 'toggleSleep') {
    if (dragon.resting) {
      dragon.resting = false;
      dragonEntity.animState = 'idle';
      audio.playDragonChirp(1.0);
      hud.showToast(`${dragon.name} stretches and wakes up!`);
    } else {
      dragonEntity.triggerAction('sleep', audio);
      hud.showToast(`${dragon.name} curls up for a cozy nap.`);
    }
  }

  s.stats.dragonCares += 1;
  if (s.tutorialStep === 3) {
    s.tutorialStep = 4;
  }

  store.save();
  hud.render(s);
}

function findNearestContextAction() {
  const s = store.get();
  const pPos = player.pos;
  const egg = s.eggs[0];

  // 1. Pick up uncollected meadow egg
  if (egg && !egg.hatched && egg.location === 'meadow' && eggEntity) {
    const dist = pPos.distanceTo(eggEntity.getWorldPosition());
    if (dist < PLAYER.interactRange) {
      return {
        label: 'Pick Up Sunlit Egg',
        run: () => {
          egg.location = 'carried';
          s.player.carryingEggId = egg.id;
          player.carrying = true;
          village.setBeaconVisible(false);
          s.tutorialStep = Math.max(s.tutorialStep, 1);
          audio.playPickup();
          hud.showToast('Found the Sunlit Meadow Egg! Bring it to the Hearth Nest.');
          store.save();
          hud.render(s);
        }
      };
    }
  }

  // 2. Place carried egg into the Village Hearth Nest
  if (egg && !egg.hatched && egg.location === 'carried') {
    const distNest = pPos.distanceTo(village.nestWorldPos);
    if (distNest < PLAYER.interactRange + 0.6) {
      return {
        label: 'Place Egg in Hearth Nest',
        run: () => {
          egg.location = 'nest';
          s.player.carryingEggId = null;
          player.carrying = false;
          eggEntity?.syncVisibilityAndPosition(village.nestWorldPos);
          village.setNestBoosted(true);
          s.tutorialStep = Math.max(s.tutorialStep, 2);
          audio.playEggPlace();
          hud.showToast('Tucked safely into the warm Hearth Nest!');
          store.save();
          hud.render(s);
        }
      };
    }
  }

  // 3. Warm egg directly at nest
  if (egg && !egg.hatched && egg.location === 'nest') {
    const distNest = pPos.distanceTo(village.nestWorldPos);
    if (distNest < PLAYER.interactRange + 0.5) {
      return {
        label: 'Warm Egg Gently',
        run: () => handleWarmEgg(false)
      };
    }
  }

  // 4. Greet / pet nearby dragon directly in the world
  if (dragonEntity) {
    const distDragon = pPos.distanceTo(dragonEntity.pos);
    if (distDragon < PLAYER.interactRange) {
      return {
        label: `Pet ${dragonEntity.record.name}`,
        run: () => handleDragonAction('pet')
      };
    }
  }

  // 5. Gather nearby berries, driftwood, or stones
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
          hud.render(s);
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
    hud.render(s);
  },
  onChangeGraphics: (presetId) => {
    audio.unlock();
    audio.playUiClick();
    applyGraphicsAndBuildWorld(presetId);
    store.save();
    hud.showToast(`Graphics set to ${GRAPHICS_PRESETS[presetId].label}`);
    hud.render(store.get());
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
    hud.render(fresh);
  },
  onJoystick: (x, z) => input.setJoystick(x, z),
  onJump: () => input.triggerJump(),
  onInteract: () => input.triggerInteract(),
  onWarmEgg: (useEmber) => {
    audio.unlock();
    handleWarmEgg(useEmber);
  },
  onDragonAction: (action) => {
    audio.unlock();
    handleDragonAction(action);
  },
  onToggleOrder: () => {
    const s = store.get();
    const d = store.getActiveDragon();
    if (!d) return;
    d.order = d.order === 'Follow' ? 'Guard' : 'Follow';
    audio.playUiClick();
    hud.showToast(`${d.name} will now ${d.order === 'Follow' ? 'follow you' : 'guard the Hearth Nest'}.`);
    store.save();
    hud.render(s);
  }
});

// Initial build
applyGraphicsAndBuildWorld(state.settings.graphics);
hud.render(state);

// Resize handler
window.addEventListener('resize', () => {
  const preset = GRAPHICS_PRESETS[store.get().settings.graphics] || GRAPHICS_PRESETS.medium;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, preset.pixelRatioCap));
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Main animation loop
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

  // Advance gentle day cycle
  s.world.timeOfDay += dt / WORLD.dayLengthSeconds;
  if (s.world.timeOfDay >= 1) {
    s.world.timeOfDay -= 1;
    s.world.day += 1;
  }

  // Update player & terrain-safe camera
  player.update(dt, elapsed, frameInput, allColliders, camera, audio);

  // Update world & entities
  terrain.update(elapsed);
  environment.update(elapsed, dt, s.world.timeOfDay, camera);
  village.update(elapsed, dt);

  if (eggEntity) {
    eggEntity.update(dt, elapsed, player, village.nestWorldPos, audio, handleHatch);
  }

  if (dragonEntity) {
    dragonEntity.update(dt, elapsed, player, village.nestWorldPos, allColliders);
  }

  // Contextual interactions
  currentContextAction = findNearestContextAction();
  hud.setInteractPrompt(currentContextAction ? currentContextAction.label : null);
  if (frameInput.interact && currentContextAction) {
    currentContextAction.run();
  }

  // Procedural music & ambience
  audio.update(dt);

  // Periodic HUD refresh for smooth egg warmth & dragon meters
  hudRefreshTimer += dt;
  if (hudRefreshTimer >= 0.45) {
    hudRefreshTimer = 0;
    hud.render(s);
  }

  // Periodic autosave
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
