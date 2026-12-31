// @broodisle-phase7
import * as THREE from 'three';
import { WORLD } from '../config.js';
import { FLOATING_PLATFORMS } from '../data/landmarks.js';
import { getTerrainHeight } from './terrain.js';

export function createWorldInteractables(preset) {
  const group = new THREE.Group();
  const colliders = [];
  const interactables = [];
  const disposables = [];
  const animatedRings = [];
  const shadows = preset.shadowsEnabled;

  // Shared storybook low-poly materials
  const matWood = new THREE.MeshStandardMaterial({ color: '#875b39', roughness: 0.9, flatShading: true });
  const matWoodLight = new THREE.MeshStandardMaterial({ color: '#b58457', roughness: 0.88, flatShading: true });
  const matStone = new THREE.MeshStandardMaterial({ color: '#9aa0a3', roughness: 0.92, flatShading: true });
  const matBasalt = new THREE.MeshStandardMaterial({ color: '#524748', roughness: 0.94, flatShading: true });
  const matLeaf = new THREE.MeshStandardMaterial({ color: '#5ca354', roughness: 0.88, flatShading: true });
  const matFrostLeaf = new THREE.MeshStandardMaterial({ color: '#6ea8a6', roughness: 0.86, flatShading: true });
  const matSkyLeaf = new THREE.MeshStandardMaterial({ color: '#f2c968', roughness: 0.78, flatShading: true });
  const matApple = new THREE.MeshStandardMaterial({ color: '#f07c41', emissive: '#943c14', emissiveIntensity: 0.16, roughness: 0.45 });
  const matSunberry = new THREE.MeshStandardMaterial({ color: '#ef5b5b', emissive: '#8f1f1f', emissiveIntensity: 0.18, roughness: 0.45 });
  const matFrostberry = new THREE.MeshStandardMaterial({ color: '#82c8f7', emissive: '#3b82b5', emissiveIntensity: 0.28, roughness: 0.4 });
  const matStarFruit = new THREE.MeshStandardMaterial({ color: '#ffe57a', emissive: '#e6a82e', emissiveIntensity: 0.45, roughness: 0.35 });
  const matEmber = new THREE.MeshStandardMaterial({ color: '#ff9642', emissive: '#e65c1c', emissiveIntensity: 0.72, roughness: 0.42 });
  const matShell = new THREE.MeshStandardMaterial({ color: '#f5dec9', roughness: 0.75, flatShading: true });
  const matPearl = new THREE.MeshStandardMaterial({ color: '#c4f5ff', emissive: '#4cb8cf', emissiveIntensity: 0.45, roughness: 0.22 });
  const matGold = new THREE.MeshStandardMaterial({ color: '#edb852', roughness: 0.45, metalness: 0.22, flatShading: true });
  const matRune = new THREE.MeshStandardMaterial({ color: '#d8e0eb', roughness: 0.82, flatShading: true });

  disposables.push(
    matWood, matWoodLight, matStone, matBasalt, matLeaf, matFrostLeaf, matSkyLeaf,
    matApple, matSunberry, matFrostberry, matStarFruit, matEmber, matShell, matPearl, matGold, matRune
  );

  // Shared geometries
  const geoTrunk = new THREE.CylinderGeometry(0.18, 0.28, 1.9, 6);
  const geoCanopy = new THREE.IcosahedronGeometry(1.22, 1);
  const geoBush = new THREE.IcosahedronGeometry(0.82, 1);
  const geoFruit = new THREE.SphereGeometry(0.15, 6, 5);
  const geoStar = new THREE.OctahedronGeometry(0.19, 0);
  const geoLog = new THREE.CylinderGeometry(0.19, 0.23, 1.65, 6);
  const geoRock = new THREE.DodecahedronGeometry(0.48, 0);
  const geoVent = new THREE.ConeGeometry(0.72, 0.78, 7);
  const geoShell = new THREE.SphereGeometry(0.55, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const geoCrate = new THREE.BoxGeometry(1.0, 0.72, 0.78);
  const geoCrateLid = new THREE.BoxGeometry(1.06, 0.18, 0.82);
  const geoWaystone = new THREE.BoxGeometry(0.58, 1.55, 0.36);
  const geoRing = new THREE.RingGeometry(0.95, 1.25, 18);

  disposables.push(
    geoTrunk, geoCanopy, geoBush, geoFruit, geoStar, geoLog, geoRock,
    geoVent, geoShell, geoCrate, geoCrateLid, geoWaystone, geoRing
  );

  // 1. Honey Apple Orchard Trees (Meadow outskirts & Whispering Forest)
  const appleTreeSpots = [
    { x: 16.5, z: 14.5 },
    { x: -24.5, z: -21.0 },
    { x: -42.0, z: -31.5 },
    { x: -61.5, z: -47.0 },
    { x: 28.0, z: 32.0 },
    { x: -32.0, z: 36.0 }
  ];
  appleTreeSpots.forEach((sp, idx) => {
    const y = getTerrainHeight(sp.x, sp.z);
    if (y < WORLD.waterLevel + 0.6) return;
    const tree = new THREE.Group();
    tree.position.set(sp.x, y, sp.z);

    const trunk = new THREE.Mesh(geoTrunk, matWood);
    trunk.position.y = 0.95;
    trunk.castShadow = shadows;
    const crown = new THREE.Mesh(geoCanopy, matLeaf);
    crown.position.y = 2.25;
    crown.scale.set(1.15, 0.95, 1.15);
    crown.castShadow = shadows;
    tree.add(trunk, crown);

    const apples = new THREE.Group();
    for (const [ax, ay, az] of [
      [0.78, 1.95, 0.55], [-0.75, 2.05, 0.48], [0.15, 2.45, 0.95],
      [-0.45, 1.85, -0.78], [0.68, 2.22, -0.62]
    ]) {
      const a = new THREE.Mesh(geoFruit, matApple);
      a.position.set(ax, ay, az);
      apples.add(a);
    }
    tree.add(apples);
    group.add(tree);
    colliders.push({ x: sp.x, z: sp.z, r: 0.55 });

    interactables.push({
      id: `orchard_apple_${idx}`,
      type: 'gather',
      itemId: 'honey_apple',
      qty: 2,
      label: 'Pick Honey Apples',
      pos: new THREE.Vector3(sp.x, y + 1.0, sp.z),
      range: 3.8,
      mesh: tree,
      visual: apples,
      available: true,
      respawnTimer: 0,
      respawnDuration: 28,
      popTimer: 0
    });
  });

  // 2. Outer Trail Berry Hedges & Frostcrown Frostberry Bushes
  const berryHedges = [
    // Trail Sunberries (connecting biomes)
    { x: 2.5, z: 38.0, itemId: 'sunberry', mat: matSunberry, leaf: matLeaf, label: 'Pick Trail Sunberries' },
    { x: 6.5, z: 66.0, itemId: 'sunberry', mat: matSunberry, leaf: matLeaf, label: 'Pick Trail Sunberries' },
    { x: -34.0, z: -26.0, itemId: 'sunberry', mat: matSunberry, leaf: matLeaf, label: 'Pick Forest Sunberries' },
    { x: 30.0, z: 26.0, itemId: 'sunberry', mat: matSunberry, leaf: matLeaf, label: 'Pick Cave-Trail Sunberries' },
    { x: 48.0, z: -6.0, itemId: 'sunberry', mat: matSunberry, leaf: matLeaf, label: 'Pick Cliff-Trail Sunberries' },
    { x: -46.0, z: 18.0, itemId: 'sunberry', mat: matSunberry, leaf: matLeaf, label: 'Pick Riverbank Sunberries' },
    // Frostcrown Peak Frostberries
    { x: -16.5, z: -76.0, itemId: 'frostberry', mat: matFrostberry, leaf: matFrostLeaf, label: 'Pick Frostberries' },
    { x: 4.5, z: -82.0, itemId: 'frostberry', mat: matFrostberry, leaf: matFrostLeaf, label: 'Pick Frostberries' },
    { x: -18.5, z: -92.0, itemId: 'frostberry', mat: matFrostberry, leaf: matFrostLeaf, label: 'Pick Frostberries' },
    { x: 2.0, z: -98.0, itemId: 'frostberry', mat: matFrostberry, leaf: matFrostLeaf, label: 'Pick Frostberries' }
  ];
  berryHedges.forEach((sp, idx) => {
    const y = getTerrainHeight(sp.x, sp.z);
    if (y < WORLD.waterLevel + 0.45) return;
    const node = new THREE.Group();
    node.position.set(sp.x, y, sp.z);
    const bush = new THREE.Mesh(geoBush, sp.leaf);
    bush.position.y = 0.56;
    bush.scale.set(1.12, 0.86, 1.04);
    bush.castShadow = shadows;
    node.add(bush);

    const berries = new THREE.Group();
    for (const [bx, by, bz] of [[0.45, 0.84, 0.42], [-0.46, 0.78, 0.4], [0.1, 1.06, -0.34], [-0.32, 0.9, -0.44]]) {
      const b = new THREE.Mesh(geoFruit, sp.mat);
      b.scale.setScalar(0.85);
      b.position.set(bx, by, bz);
      berries.add(b);
    }
    node.add(berries);
    group.add(node);
    colliders.push({ x: sp.x, z: sp.z, r: 0.78 });

    interactables.push({
      id: `world_berry_${idx}`,
      type: 'gather',
      itemId: sp.itemId,
      qty: 2,
      label: sp.label,
      pos: new THREE.Vector3(sp.x, y + 0.7, sp.z),
      mesh: node,
      visual: berries,
      available: true,
      respawnTimer: 0,
      respawnDuration: 24,
      popTimer: 0
    });
  });

  // 3. Renewable Volcanic Hearth Ember Vents (Ember Volcano slopes & caldera rim)
  const emberVentSpots = [
    { x: 56.0, z: -56.0 },
    { x: 75.0, z: -60.5 },
    { x: 60.5, z: -65.0 },
    { x: 78.5, z: -76.5 },
    { x: 63.0, z: -84.0 }
  ];
  emberVentSpots.forEach((sp, idx) => {
    const y = getTerrainHeight(sp.x, sp.z);
    const holder = new THREE.Group();
    holder.position.set(sp.x, y, sp.z);
    const cone = new THREE.Mesh(geoVent, matBasalt);
    cone.position.y = 0.36;
    holder.add(cone);

    const emberCrystal = new THREE.Mesh(geoStar, matEmber);
    emberCrystal.position.y = 0.92;
    emberCrystal.scale.setScalar(1.35);
    holder.add(emberCrystal);
    group.add(holder);

    interactables.push({
      id: `volcano_ember_${idx}`,
      type: 'gather',
      itemId: 'warm_ember',
      qty: 1,
      bonusItemId: 'meadow_stone',
      bonusQty: 1,
      label: 'Collect Hearth Ember',
      pos: new THREE.Vector3(sp.x, y + 0.7, sp.z),
      mesh: holder,
      visual: emberCrystal,
      available: true,
      respawnTimer: 0,
      respawnDuration: 36,
      popTimer: 0
    });
  });

  // 4. Tide Pearl Giant Clams (Sunbeam Beach shoreline & Cascade Waterfalls plunge shore)
  const pearlSpots = [
    { x: -12.0, z: 95.5 },
    { x: 13.5, z: 96.2 },
    { x: 24.0, z: 90.0 },
    { x: -64.0, z: 32.5 },
    { x: -62.5, z: 20.5 }
  ];
  pearlSpots.forEach((sp, idx) => {
    const y = Math.max(WORLD.waterLevel + 0.06, getTerrainHeight(sp.x, sp.z));
    const clam = new THREE.Group();
    clam.position.set(sp.x, y, sp.z);
    clam.rotation.y = idx * 1.25;

    const bot = new THREE.Mesh(geoShell, matShell);
    bot.rotation.x = Math.PI;
    bot.position.y = 0.25;
    const top = new THREE.Mesh(geoShell, matShell);
    top.position.set(0, 0.36, -0.18);
    top.rotation.x = -0.68;
    const pearl = new THREE.Mesh(geoFruit, matPearl);
    pearl.scale.setScalar(1.35);
    pearl.position.set(0, 0.32, 0.04);
    clam.add(bot, top, pearl);
    group.add(clam);

    interactables.push({
      id: `tide_pearl_${idx}`,
      type: 'gather',
      itemId: 'tide_pearl',
      qty: 1,
      label: 'Gather Tide Pearl',
      pos: new THREE.Vector3(sp.x, y + 0.4, sp.z),
      mesh: clam,
      visual: pearl,
      available: true,
      respawnTimer: 0,
      respawnDuration: 38,
      popTimer: 0
    });
  });

  // 5. Starlight Fruit Sky Trees (on Floating Sky Rocks)
  const skyFruitSpots = [
    { platIdx: 0, ox: -3.2, oz: -2.4 },
    { platIdx: 1, ox: 0.6, oz: -0.8 },
    { platIdx: 2, ox: -0.8, oz: 1.0 }
  ];
  skyFruitSpots.forEach((sp, idx) => {
    const plat = FLOATING_PLATFORMS[sp.platIdx];
    if (!plat) return;
    const sx = plat.x + sp.ox;
    const sy = plat.y + 0.12;
    const sz = plat.z + sp.oz;

    const tree = new THREE.Group();
    tree.position.set(sx, sy, sz);
    const trunk = new THREE.Mesh(geoTrunk, matWoodLight);
    trunk.position.y = 0.9;
    const crown = new THREE.Mesh(geoCanopy, matSkyLeaf);
    crown.position.y = 2.15;
    crown.scale.set(1.05, 0.88, 1.05);
    tree.add(trunk, crown);

    const fruits = new THREE.Group();
    for (const [fx, fy, fz] of [[0.65, 1.95, 0.48], [-0.6, 2.1, 0.42], [0.1, 2.35, -0.72]]) {
      const f = new THREE.Mesh(geoStar, matStarFruit);
      f.position.set(fx, fy, fz);
      fruits.add(f);
    }
    tree.add(fruits);
    group.add(tree);

    interactables.push({
      id: `sky_fruit_${idx}`,
      type: 'gather',
      itemId: 'star_fruit',
      qty: 2,
      label: 'Pick Starlight Fruit',
      pos: new THREE.Vector3(sx, sy + 1.0, sz),
      range: 3.8,
      mesh: tree,
      visual: fruits,
      available: true,
      respawnTimer: 0,
      respawnDuration: 34,
      popTimer: 0
    });
  });

  // 6. Island-Wide Driftwood & Stone Nodes (Beach, Forest, Cliffs, Waterfalls & Trails)
  const outerMaterials = [
    { x: -18.0, z: 91.0, itemId: 'driftwood', qty: 2, label: 'Gather Beach Driftwood' },
    { x: 10.0, z: 92.5, itemId: 'driftwood', qty: 2, label: 'Gather Beach Driftwood' },
    { x: -47.0, z: -42.0, itemId: 'driftwood', qty: 2, label: 'Gather Forest Timber' },
    { x: -60.5, z: -31.0, itemId: 'driftwood', qty: 2, label: 'Gather Forest Timber' },
    { x: -55.0, z: 24.0, itemId: 'driftwood', qty: 2, label: 'Gather River Driftwood' },
    { x: 82.0, z: -9.0, itemId: 'meadow_stone', qty: 2, label: 'Gather Cliff Stone' },
    { x: 86.5, z: 2.5, itemId: 'meadow_stone', qty: 2, label: 'Gather Cliff Stone' },
    { x: 42.0, z: 42.0, itemId: 'meadow_stone', qty: 2, label: 'Gather Trail Stone' },
    { x: -2.0, z: -64.0, itemId: 'meadow_stone', qty: 2, label: 'Gather Alpine Stone' },
    { x: 46.0, z: -44.0, itemId: 'meadow_stone', qty: 2, label: 'Gather Basalt Stone' }
  ];
  outerMaterials.forEach((sp, idx) => {
    const y = getTerrainHeight(sp.x, sp.z);
    if (y < WORLD.waterLevel + 0.15) return;
    const holder = new THREE.Group();
    holder.position.set(sp.x, y, sp.z);

    let visual;
    if (sp.itemId === 'driftwood') {
      visual = new THREE.Mesh(geoLog, matWoodLight);
      visual.rotation.z = Math.PI / 2;
      visual.rotation.y = idx * 0.9;
      visual.position.y = 0.24;
    } else {
      visual = new THREE.Mesh(geoRock, matStone);
      visual.scale.set(1.25, 0.78, 1.05);
      visual.position.y = 0.3;
    }
    visual.castShadow = shadows;
    holder.add(visual);
    group.add(holder);

    interactables.push({
      id: `outer_mat_${idx}`,
      type: 'gather',
      itemId: sp.itemId,
      qty: sp.qty,
      label: sp.label,
      pos: new THREE.Vector3(sp.x, y + 0.45, sp.z),
      mesh: holder,
      visual,
      available: true,
      respawnTimer: 0,
      respawnDuration: 28,
      popTimer: 0
    });
  });

  // 7. Hidden Explorer Supply Crates scattered across outer trails & biomes
  const supplyCrates = [
    {
      x: 7.2, z: 100.5, label: 'Open Beach Pier Stash',
      rewards: [{ itemId: 'tide_pearl', qty: 1 }, { itemId: 'driftwood', qty: 3 }]
    },
    {
      x: -51.0, z: -32.5, label: 'Open Hollow Log Supply Crate',
      rewards: [{ itemId: 'honey_apple', qty: 2 }, { itemId: 'sunberry', qty: 3 }]
    },
    {
      x: 88.5, z: -2.0, label: 'Open Cliff Lookout Chest',
      rewards: [{ itemId: 'starlight_shard', qty: 1 }, { itemId: 'meadow_stone', qty: 3 }]
    },
    {
      x: 65.5, z: -61.0, label: 'Open Volcano Rim Cache',
      rewards: [{ itemId: 'warm_ember', qty: 2 }, { itemId: 'meadow_stone', qty: 2 }]
    },
    {
      x: -11.5, z: -88.5, label: 'Open Frostcrown Explorer Pack',
      rewards: [{ itemId: 'frostberry', qty: 2 }, { itemId: 'tide_pearl', qty: 1 }]
    },
    {
      x: -60.5, z: 22.8, label: 'Open Waterfall Bridge Crate',
      rewards: [{ itemId: 'honey_apple', qty: 2 }, { itemId: 'driftwood', qty: 2 }]
    }
  ];
  supplyCrates.forEach((sc, idx) => {
    const y = getTerrainHeight(sc.x, sc.z);
    const cg = new THREE.Group();
    cg.position.set(sc.x, y, sc.z);
    cg.rotation.y = idx * 0.85;
    const base = new THREE.Mesh(geoCrate, matWood);
    base.position.y = 0.36;
    base.castShadow = shadows;
    const lid = new THREE.Mesh(geoCrateLid, matGold);
    lid.position.y = 0.78;
    cg.add(base, lid);
    group.add(cg);

    interactables.push({
      id: `explorer_crate_${idx}`,
      type: 'chest',
      label: sc.label,
      rewards: sc.rewards,
      pos: new THREE.Vector3(sc.x, y + 0.55, sc.z),
      mesh: cg,
      visual: lid,
      available: true,
      respawnTimer: 0,
      respawnDuration: 120,
      popTimer: 0
    });
  });

  // 8. Carved Trail Waystones connecting the village to every major region
  const waystones = [
    { x: 2.0, z: 30.0, message: 'South Trail → Sunbeam Beach (Tide Pearls, Palms & Campfire)' },
    { x: -29.0, z: -23.0, message: 'Northwest Trail → Whispering Forest (Honey Apples & Druid Arch)' },
    { x: 27.0, z: 28.0, message: 'Southeast Trail → Starlight Caves (3-Room Crystal Cavern & Moonpool)' },
    { x: 40.0, z: -8.0, message: 'East Trail → Windswept Cliffs (Spinning Windmill Updraft & Air Egg)' },
    { x: -4.0, z: -48.0, message: 'North Ascent → Frostcrown Peak (Snowy Summit & Egg-Revealing Obelisk)' }
  ];
  waystones.forEach((ws, idx) => {
    const y = getTerrainHeight(ws.x, ws.z);
    const wg = new THREE.Group();
    wg.position.set(ws.x, y, ws.z);
    wg.rotation.y = idx * 0.7;
    const stone = new THREE.Mesh(geoWaystone, matRune);
    stone.position.y = 0.76;
    stone.castShadow = shadows;
    const gem = new THREE.Mesh(geoStar, matStarFruit);
    gem.position.y = 1.66;
    gem.scale.setScalar(0.75);
    wg.add(stone, gem);
    group.add(wg);
    colliders.push({ x: ws.x, z: ws.z, r: 0.48 });

    interactables.push({
      id: `waystone_${idx}`,
      type: 'waystone',
      label: 'Read Trail Waystone',
      message: ws.message,
      pos: new THREE.Vector3(ws.x, y + 0.9, ws.z),
      mesh: wg,
      available: true
    });
  });

  // 9. Eight Signature Interactive Biome Shrines / Landmark Activities
  function addShrineMarker(id, shrineKind, label, x, y, z, range, colorHex) {
    const rMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide
    });
    disposables.push(rMat);
    const ring = new THREE.Mesh(geoRing, rMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, y + 0.14, z);
    ring.userData = { phase: animatedRings.length * 0.95 };
    group.add(ring);
    animatedRings.push(ring);

    interactables.push({
      id,
      type: 'shrine',
      shrineKind,
      label,
      pos: new THREE.Vector3(x, y + 0.8, z),
      range,
      mesh: ring,
      cooldown: 0,
      available: true
    });
  }

  addShrineMarker('shrine_well', 'well', 'Draw Fresh Water (Boost Dragon Mood)', -4.6, getTerrainHeight(-4.6, -1.6), -1.6, 3.6, '#8ee8f5');
  addShrineMarker('shrine_druid', 'druid', 'Touch Druid Arch (Earth XP Blessing)', -54.0, getTerrainHeight(-54.0, -39.0), -39.0, 4.4, '#92e07b');
  addShrineMarker('shrine_waterfall', 'waterfall', 'Breathe Waterfall Mist (Heal & Restore All)', -64.5, Math.max(WORLD.waterLevel + 0.1, getTerrainHeight(-64.5, 25.5)), 25.5, 4.6, '#88e3f2');
  addShrineMarker('shrine_campfire', 'campfire', 'Rest by Beach Campfire (Shift Day / Night)', 0.8, getTerrainHeight(0.8, 93.5), 93.5, 3.8, '#ffbe6b');
  addShrineMarker('shrine_windmill', 'windmill', 'Catch Cliff Windmill Updraft (Sky Launch)', 90.0, getTerrainHeight(90.0, -8.0), -8.0, 4.6, '#b8ecff');
  addShrineMarker('shrine_frost', 'frost_obelisk', 'Chime Frost Obelisk (Reveal Wild Eggs)', -8.0, getTerrainHeight(-8.0, -94.0), -94.0, 4.6, '#c2ecff');
  addShrineMarker('shrine_forge', 'volcano_forge', 'Caldera Forge (Craft 2 Embers: 1 Wood + 1 Stone)', 68.0, getTerrainHeight(68.0, -61.5), -61.5, 4.4, '#ff944d');
  addShrineMarker('shrine_sky', 'sky_sundial', 'Ring Sun-Dial Arch (Sky Blessing & Reset Rings)', FLOATING_PLATFORMS[0].x, FLOATING_PLATFORMS[0].y + 0.2, FLOATING_PLATFORMS[0].z - 1.5, 4.8, '#ffe680');

  function harvestNode(node) {
    if (!node.available) return false;
    node.available = false;
    node.respawnTimer = node.respawnDuration || 28;
    node.popTimer = 0.28;
    if (node.visual) node.visual.visible = false;
    return true;
  }

  function update(elapsed, dt) {
    for (const r of animatedRings) {
      r.scale.setScalar(0.95 + Math.sin(elapsed * 2.2 + r.userData.phase) * 0.08);
      r.rotation.z = elapsed * 0.45;
    }

    for (const node of interactables) {
      if (node.type === 'shrine' && node.cooldown > 0) {
        node.cooldown = Math.max(0, node.cooldown - dt);
        continue;
      }
      if (node.type !== 'gather' && node.type !== 'chest') continue;

      if (!node.available) {
        node.respawnTimer -= dt;
        if (node.respawnTimer <= 0) {
          node.available = true;
          if (node.visual) node.visual.visible = true;
          node.popTimer = 0.32;
        }
      }
      if (node.popTimer > 0) {
        node.popTimer = Math.max(0, node.popTimer - dt);
        const s = 1 + Math.sin((node.popTimer / 0.32) * Math.PI) * 0.16;
        node.mesh.scale.setScalar(s);
      }
    }
  }

  function dispose() {
    for (const d of disposables) d.dispose();
  }

  return { group, colliders, interactables, harvestNode, update, dispose };
}
