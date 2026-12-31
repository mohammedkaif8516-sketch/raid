import * as THREE from 'three';
import { WORLD } from '../config.js';
import { getTerrainHeight } from './terrain.js';

export function createVillage(shadowsEnabled) {
  const group = new THREE.Group();
  const colliders = [];
  const interactables = [];

  // Shared storybook materials
  const matPlaster = new THREE.MeshStandardMaterial({ color: '#f6ebd4', roughness: 0.9, flatShading: true });
  const matWood = new THREE.MeshStandardMaterial({ color: '#8f623e', roughness: 0.92, flatShading: true });
  const matWoodLight = new THREE.MeshStandardMaterial({ color: '#b58457', roughness: 0.9, flatShading: true });
  const matRoof = new THREE.MeshStandardMaterial({ color: '#d46b4b', roughness: 0.85, flatShading: true });
  const matStone = new THREE.MeshStandardMaterial({ color: '#9ca1a3', roughness: 0.94, flatShading: true });
  const matWindow = new THREE.MeshStandardMaterial({
    color: '#ffe599',
    emissive: '#ffb84d',
    emissiveIntensity: 0.75,
    roughness: 0.4
  });
  const matStraw = new THREE.MeshStandardMaterial({ color: '#e6c26e', roughness: 0.95, flatShading: true });
  const matEmber = new THREE.MeshStandardMaterial({
    color: '#ff9642',
    emissive: '#ff6a24',
    emissiveIntensity: 1.2,
    roughness: 0.5
  });

  // 1. Cozy Home Cottage at (0, -3.5)
  const cottage = new THREE.Group();
  const cy = getTerrainHeight(0, -3.5);
  cottage.position.set(0, cy, -3.5);

  const foundation = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.7, 4.6), matStone);
  foundation.position.y = 0.25;
  foundation.receiveShadow = true;
  cottage.add(foundation);

  const walls = new THREE.Mesh(new THREE.BoxGeometry(5.1, 2.7, 4.1), matPlaster);
  walls.position.y = 1.8;
  walls.castShadow = shadowsEnabled;
  walls.receiveShadow = true;
  cottage.add(walls);

  // Timber corner beams
  for (const bx of [-2.55, 2.55]) {
    for (const bz of [-2.05, 2.05]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.8, 0.28), matWood);
      beam.position.set(bx, 1.8, bz);
      cottage.add(beam);
    }
  }

  // Storybook pitched roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.25, 2.5, 4), matRoof);
  roof.position.y = 4.25;
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.08, 1.0, 0.92);
  roof.castShadow = shadowsEnabled;
  cottage.add(roof);

  // Chimney
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.2, 0.75), matStone);
  chimney.position.set(1.45, 4.2, -0.7);
  chimney.castShadow = shadowsEnabled;
  cottage.add(chimney);

  // Front door + awning
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.95, 0.2), matWood);
  door.position.set(0, 1.45, 2.05);
  cottage.add(door);

  const awning = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.16, 0.95), matWoodLight);
  awning.position.set(0, 2.58, 2.38);
  awning.rotation.x = 0.24;
  cottage.add(awning);

  // Glowing cottage windows
  for (const wx of [-1.55, 1.55]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 0.16), matWindow);
    win.position.set(wx, 1.95, 2.06);
    cottage.add(win);
  }

  group.add(cottage);
  colliders.push({ x: 0, z: -3.5, r: 3.15 });

  // Gentle chimney smoke puffs
  const smokePuffs = [];
  const smokeGeo = new THREE.IcosahedronGeometry(0.28, 0);
  const smokeMat = new THREE.MeshStandardMaterial({
    color: '#fff9f0',
    transparent: true,
    opacity: 0.55,
    roughness: 1
  });
  for (let i = 0; i < 6; i++) {
    const puff = new THREE.Mesh(smokeGeo, smokeMat);
    puff.userData = { phase: i / 6 };
    group.add(puff);
    smokePuffs.push(puff);
  }

  // 2. Village Hearth Nest at WORLD.nestPosition
  const nestGroup = new THREE.Group();
  const ny = getTerrainHeight(WORLD.nestPosition.x, WORLD.nestPosition.z);
  nestGroup.position.set(WORLD.nestPosition.x, ny, WORLD.nestPosition.z);

  // Ring of smooth hearthstones
  const stoneGeo = new THREE.DodecahedronGeometry(0.42, 0);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const st = new THREE.Mesh(stoneGeo, matStone);
    st.position.set(Math.cos(a) * 1.45, 0.2, Math.sin(a) * 1.45);
    st.scale.set(1.1, 0.65, 1.0);
    st.rotation.y = a;
    st.castShadow = shadowsEnabled;
    st.receiveShadow = true;
    nestGroup.add(st);
  }

  // Woven straw bed
  const strawBed = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.34, 7, 14), matStraw);
  strawBed.rotation.x = Math.PI / 2;
  strawBed.position.y = 0.28;
  strawBed.receiveShadow = true;
  nestGroup.add(strawBed);

  const strawCenter = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.22, 12), matStraw);
  strawCenter.position.y = 0.14;
  strawCenter.receiveShadow = true;
  nestGroup.add(strawCenter);

  // Cozy ember brazier beside the nest
  const brazierBase = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.62, 0.42, 8), matStone);
  brazierBase.position.set(1.65, 0.22, -0.85);
  nestGroup.add(brazierBase);

  const emberCore = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), matEmber);
  emberCore.position.set(1.65, 0.52, -0.85);
  nestGroup.add(emberCore);

  const hearthLight = new THREE.PointLight('#ffaa4c', 1.8, 12, 1.8);
  hearthLight.position.set(0.8, 1.6, -0.4);
  nestGroup.add(hearthLight);

  group.add(nestGroup);
  const nestWorldPos = new THREE.Vector3(WORLD.nestPosition.x, ny + 0.34, WORLD.nestPosition.z);

  // 3. Meadow Egg Glade Shrine & Beacon (visible until egg is picked up)
  const gladeGroup = new THREE.Group();
  const gy = getTerrainHeight(WORLD.eggSpawnPosition.x, WORLD.eggSpawnPosition.z);
  gladeGroup.position.set(WORLD.eggSpawnPosition.x, gy, WORLD.eggSpawnPosition.z);

  const gladeMoss = new THREE.Mesh(
    new THREE.CylinderGeometry(1.75, 2.0, 0.18, 10),
    new THREE.MeshStandardMaterial({ color: '#7bbf62', roughness: 0.95, flatShading: true })
  );
  gladeMoss.position.y = 0.05;
  gladeMoss.receiveShadow = true;
  gladeGroup.add(gladeMoss);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const st = new THREE.Mesh(stoneGeo, matStone);
    st.position.set(Math.cos(a) * 1.9, 0.22, Math.sin(a) * 1.9);
    st.scale.set(0.85, 0.55, 0.85);
    gladeGroup.add(st);
  }

  // Soft golden sunlit beacon column to gently guide the player to the egg
  const beaconMat = new THREE.MeshBasicMaterial({
    color: '#ffe594',
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 1.15, 10.5, 10, 1, true), beaconMat);
  beacon.position.y = 5.2;
  gladeGroup.add(beacon);

  group.add(gladeGroup);

  // 4. Warm Lantern Posts along village path
  const lanternCoords = [
    { x: -3.2, z: 2.2 },
    { x: 2.8, z: 4.1 },
    { x: -5.4, z: -6.2 }
  ];
  const lanternGlows = [];
  for (const lc of lanternCoords) {
    const ly = getTerrainHeight(lc.x, lc.z);
    const post = new THREE.Group();
    post.position.set(lc.x, ly, lc.z);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 2.3, 6), matWood);
    pole.position.y = 1.15;
    pole.castShadow = shadowsEnabled;
    post.add(pole);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.09, 0.09), matWood);
    arm.position.set(0.28, 2.15, 0);
    post.add(arm);

    const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), matWindow);
    bulb.position.set(0.52, 1.92, 0);
    post.add(bulb);
    lanternGlows.push(bulb);

    group.add(post);
    colliders.push({ x: lc.x, z: lc.z, r: 0.28 });
  }

  // 5. Little Wooden Pond Dock
  const dock = new THREE.Group();
  dock.position.set(-5.8, WORLD.waterLevel + 0.35, 8.1);
  dock.rotation.y = -0.35;
  for (let i = 0; i < 6; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.48), matWoodLight);
    plank.position.set(0, 0, i * 0.56);
    plank.receiveShadow = true;
    dock.add(plank);
  }
  for (const px of [-0.85, 0.85]) {
    for (const pz of [0.2, 2.6]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 1.4, 6), matWood);
      leg.position.set(px, -0.55, pz);
      dock.add(leg);
    }
  }
  group.add(dock);

  // 6. Interactive Gatherable Nodes: Sunberry Bushes, Driftwood & Meadow Stones
  const bushGeo = new THREE.IcosahedronGeometry(0.82, 1);
  const bushMat = new THREE.MeshStandardMaterial({ color: '#4d9651', roughness: 0.9, flatShading: true });
  const berryGeo = new THREE.SphereGeometry(0.13, 6, 5);
  const berryMat = new THREE.MeshStandardMaterial({
    color: '#ef5b5b',
    emissive: '#8f1f1f',
    emissiveIntensity: 0.22,
    roughness: 0.45
  });

  const berrySpots = [
    { x: -6.8, z: -1.4 },
    { x: 9.2, z: -4.5 },
    { x: 8.6, z: 7.4 },
    { x: -3.2, z: -12.6 },
    { x: -16.8, z: -7.2 },
    { x: 1.5, z: 13.8 }
  ];

  berrySpots.forEach((spot, idx) => {
    const y = getTerrainHeight(spot.x, spot.z);
    const node = new THREE.Group();
    node.position.set(spot.x, y, spot.z);

    const leaves = new THREE.Mesh(bushGeo, bushMat);
    leaves.position.y = 0.58;
    leaves.scale.set(1.15, 0.88, 1.05);
    leaves.castShadow = shadowsEnabled;
    leaves.receiveShadow = true;
    node.add(leaves);

    const berries = new THREE.Group();
    const offsets = [
      [0.45, 0.85, 0.45],
      [-0.48, 0.78, 0.42],
      [0.12, 1.08, -0.35],
      [-0.3, 0.92, -0.45],
      [0.52, 0.65, -0.22]
    ];
    for (const [bx, by, bz] of offsets) {
      const b = new THREE.Mesh(berryGeo, berryMat);
      b.position.set(bx, by, bz);
      berries.add(b);
    }
    node.add(berries);
    group.add(node);
    colliders.push({ x: spot.x, z: spot.z, r: 0.82 });

    interactables.push({
      id: `berry_bush_${idx}`,
      type: 'gather',
      itemId: 'sunberry',
      qty: 2,
      label: 'Pick Sunberries',
      pos: new THREE.Vector3(spot.x, y + 0.7, spot.z),
      mesh: node,
      visual: berries,
      available: true,
      respawnTimer: 0,
      respawnDuration: 28,
      popTimer: 0
    });
  });

  // Driftwood & Meadow Stones for early gathering
  const materialSpots = [
    { x: -16.4, z: 12.2, itemId: 'driftwood', label: 'Gather Driftwood' },
    { x: -6.2, z: 16.5, itemId: 'driftwood', label: 'Gather Driftwood' },
    { x: 13.8, z: 2.5, itemId: 'meadow_stone', label: 'Gather Meadow Stone' },
    { x: -14.5, z: -2.5, itemId: 'meadow_stone', label: 'Gather Meadow Stone' }
  ];

  materialSpots.forEach((spot, idx) => {
    const y = getTerrainHeight(spot.x, spot.z);
    const holder = new THREE.Group();
    holder.position.set(spot.x, y, spot.z);

    let visual;
    if (spot.itemId === 'driftwood') {
      visual = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.5, 6), matWoodLight);
      visual.rotation.z = Math.PI / 2;
      visual.rotation.y = idx * 1.1;
      visual.position.y = 0.22;
    } else {
      visual = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), matStone);
      visual.scale.set(1.2, 0.72, 1.0);
      visual.position.y = 0.28;
    }
    visual.castShadow = shadowsEnabled;
    holder.add(visual);
    group.add(holder);

    interactables.push({
      id: `mat_node_${idx}`,
      type: 'gather',
      itemId: spot.itemId,
      qty: 1,
      label: spot.label,
      pos: new THREE.Vector3(spot.x, y + 0.4, spot.z),
      mesh: holder,
      visual,
      available: true,
      respawnTimer: 0,
      respawnDuration: 36,
      popTimer: 0
    });
  });

  function harvestNode(node) {
    if (!node.available) return false;
    node.available = false;
    node.respawnTimer = node.respawnDuration;
    node.popTimer = 0.28;
    node.visual.visible = false;
    return true;
  }

  function setBeaconVisible(visible) {
    beacon.visible = visible;
  }

  function setNestBoosted(active) {
    hearthLight.userData.boosted = active;
  }

  function resetNodes() {
    for (const node of interactables) {
      node.available = true;
      node.respawnTimer = 0;
      node.visual.visible = true;
    }
  }

  function update(elapsed, dt) {
    // Chimney smoke rise
    for (const puff of smokePuffs) {
      const t = (elapsed * 0.22 + puff.userData.phase) % 1;
      puff.position.set(
        1.45 + Math.sin(elapsed * 0.8 + t * 5) * 0.35 * t,
        cy + 5.3 + t * 3.4,
        -3.5 - 0.7 + t * 0.75
      );
      const s = 0.55 + t * 1.35;
      puff.scale.setScalar(s);
    }

    // Cozy hearth ember flicker
    const boost = hearthLight.userData.boosted ? 1.35 : 1.0;
    hearthLight.intensity = (1.65 + Math.sin(elapsed * 7.2) * 0.22) * boost;
    emberCore.scale.setScalar(0.95 + Math.sin(elapsed * 5.4) * 0.08);

    // Meadow beacon gentle pulse
    if (beacon.visible) {
      beacon.rotation.y = elapsed * 0.35;
      beaconMat.opacity = 0.16 + Math.sin(elapsed * 2.2) * 0.08;
    }

    // Gatherable respawn & bounce feedback
    for (const node of interactables) {
      if (!node.available) {
        node.respawnTimer -= dt;
        if (node.respawnTimer <= 0) {
          node.available = true;
          node.visual.visible = true;
          node.popTimer = 0.32;
        }
      }
      if (node.popTimer > 0) {
        node.popTimer = Math.max(0, node.popTimer - dt);
        const s = 1 + Math.sin((node.popTimer / 0.32) * Math.PI) * 0.18;
        node.mesh.scale.setScalar(s);
      }
    }
  }

  return {
    group,
    colliders,
    interactables,
    nestWorldPos,
    harvestNode,
    setBeaconVisible,
    setNestBoosted,
    resetNodes,
    update
  };
}
