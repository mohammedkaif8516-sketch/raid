// @broodisle-phase3
import * as THREE from 'three';
import { WORLD } from '../config.js';
import { getTerrainHeight } from './terrain.js';

export function createVillage(shadowsEnabled, initialNests = []) {
  const group = new THREE.Group();
  const colliders = [];
  const interactables = [];
  const nestMeshes = new Map();
  const nestWorldPositions = new Map();
  const nestLights = [];
  const lanternLights = [];
  const windowMats = [];

  const matPlaster = new THREE.MeshStandardMaterial({ color: '#f7ecda', roughness: 0.9, flatShading: true });
  const matWood = new THREE.MeshStandardMaterial({ color: '#875b39', roughness: 0.92, flatShading: true });
  const matWoodLight = new THREE.MeshStandardMaterial({ color: '#b58457', roughness: 0.88, flatShading: true });
  const matRoof = new THREE.MeshStandardMaterial({ color: '#d46848', roughness: 0.84, flatShading: true });
  const matRoofTrim = new THREE.MeshStandardMaterial({ color: '#f0cc8e', roughness: 0.84, flatShading: true });
  const matStone = new THREE.MeshStandardMaterial({ color: '#9ca1a3', roughness: 0.94, flatShading: true });
  const matMoonStone = new THREE.MeshStandardMaterial({ color: '#cfd6e6', roughness: 0.78, flatShading: true });
  const matStraw = new THREE.MeshStandardMaterial({ color: '#e6c26e', roughness: 0.95, flatShading: true });
  const matMoss = new THREE.MeshStandardMaterial({ color: '#6cb35c', roughness: 0.92, flatShading: true });
  const matEmber = new THREE.MeshStandardMaterial({
    color: '#ff9642',
    emissive: '#e66320',
    emissiveIntensity: 0.95,
    roughness: 0.5
  });
  const matMoonCrystal = new THREE.MeshStandardMaterial({
    color: '#c9d7ff',
    emissive: '#7898e8',
    emissiveIntensity: 0.72,
    roughness: 0.3,
    flatShading: true
  });
  const matWindow = new THREE.MeshStandardMaterial({
    color: '#ffe599',
    emissive: '#f5a942',
    emissiveIntensity: 0.65,
    roughness: 0.38
  });
  windowMats.push(matWindow);

  // 1. Overhauled Storybook Cottage at (0, -3.5)
  const cottage = new THREE.Group();
  const cy = getTerrainHeight(0, -3.5);
  cottage.position.set(0, cy, -3.5);

  const foundation = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.75, 4.9), matStone);
  foundation.position.y = 0.28;
  foundation.receiveShadow = true;
  cottage.add(foundation);

  const walls = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.75, 4.2), matPlaster);
  walls.position.y = 1.85;
  walls.castShadow = shadowsEnabled;
  walls.receiveShadow = true;
  cottage.add(walls);

  // Timber frame beams & mid crossbeam
  for (const bx of [-2.6, 2.6]) {
    for (const bz of [-2.1, 2.1]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.85, 0.28), matWood);
      beam.position.set(bx, 1.85, bz);
      cottage.add(beam);
    }
  }
  const frontCross = new THREE.Mesh(new THREE.BoxGeometry(5.45, 0.2, 0.16), matWood);
  frontCross.position.set(0, 3.05, 2.12);
  cottage.add(frontCross);

  // Overhanging pitched roof + trim ridge
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.45, 2.65, 4), matRoof);
  roof.position.y = 4.38;
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.12, 1.0, 0.96);
  roof.castShadow = shadowsEnabled;
  cottage.add(roof);

  const roofRim = new THREE.Mesh(new THREE.BoxGeometry(5.85, 0.18, 4.85), matRoofTrim);
  roofRim.position.y = 3.16;
  cottage.add(roofRim);

  // Stone chimney with cap
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.78, 2.35, 0.78), matStone);
  chimney.position.set(1.5, 4.35, -0.7);
  chimney.castShadow = shadowsEnabled;
  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.18, 0.98), matStone);
  chimneyCap.position.set(1.5, 5.55, -0.7);
  cottage.add(chimney, chimneyCap);

  // Arched front door, stone steps & shingled porch awning
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.9, 0.22), matWood);
  door.position.set(0, 1.48, 2.12);
  const doorKnob = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 5), matRoofTrim);
  doorKnob.position.set(0.36, 1.42, 2.26);
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.24, 0.85), matStone);
  step1.position.set(0, 0.34, 2.65);
  const step2 = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.18, 0.65), matStone);
  step2.position.set(0, 0.14, 3.18);
  const awning = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.18, 1.1), matRoof);
  awning.position.set(0, 2.62, 2.52);
  awning.rotation.x = 0.24;
  cottage.add(door, doorKnob, step1, step2, awning);

  // Paned glowing windows with colorful flower boxes
  const flowerBoxColors = ['#ff8e7a', '#ffd166', '#d8b6ff'];
  for (const wx of [-1.58, 1.58]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.02, 0.14), matWood);
    frame.position.set(wx, 1.98, 2.1);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.84, 0.18), matWindow);
    pane.position.set(wx, 1.98, 2.11);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.06, 0.21), matWood);
    crossH.position.set(wx, 1.98, 2.12);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.86, 0.21), matWood);
    crossV.position.set(wx, 1.98, 2.12);
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.24, 0.34), matWoodLight);
    box.position.set(wx, 1.38, 2.25);
    cottage.add(frame, pane, crossH, crossV, box);

    for (let f = -1; f <= 1; f++) {
      const bloom = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.11, 0),
        new THREE.MeshStandardMaterial({ color: flowerBoxColors[Math.abs(f + 1) % 3], roughness: 0.7 })
      );
      bloom.position.set(wx + f * 0.3, 1.56, 2.26);
      cottage.add(bloom);
    }
  }

  // Cozy porch light
  const porchLight = new THREE.PointLight('#ffbf6b', 0.8, 10, 2.0);
  porchLight.position.set(0, 2.35, 2.9);
  cottage.add(porchLight);
  lanternLights.push(porchLight);

  group.add(cottage);
  colliders.push({ x: 0, z: -3.5, r: 3.3 });

  // Gentle chimney smoke puffs
  const smokePuffs = [];
  const smokeGeo = new THREE.IcosahedronGeometry(0.28, 0);
  const smokeMat = new THREE.MeshStandardMaterial({
    color: '#fff9f0',
    transparent: true,
    opacity: 0.48,
    roughness: 1
  });
  for (let i = 0; i < 6; i++) {
    const puff = new THREE.Mesh(smokeGeo, smokeMat);
    puff.userData = { phase: i / 6 };
    group.add(puff);
    smokePuffs.push(puff);
  }

  // Cozy cobblestone village well at (-4.6, -1.6)
  const well = new THREE.Group();
  const wy = getTerrainHeight(-4.6, -1.6);
  well.position.set(-4.6, wy, -1.6);
  const wellWall = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.82, 0.82, 10), matStone);
  wellWall.position.y = 0.41;
  wellWall.castShadow = shadowsEnabled;
  const wellWater = new THREE.Mesh(
    new THREE.CircleGeometry(0.64, 10),
    new THREE.MeshStandardMaterial({ color: '#46bdd1', roughness: 0.25 })
  );
  wellWater.rotation.x = -Math.PI / 2;
  wellWater.position.y = 0.65;
  const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.55, 6), matWood);
  postL.position.set(-0.68, 1.15, 0);
  const postR = postL.clone();
  postR.position.x = 0.68;
  const wellRoof = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.8, 4), matRoof);
  wellRoof.position.y = 2.15;
  wellRoof.rotation.y = Math.PI / 4;
  well.add(wellWall, wellWater, postL, postR, wellRoof);
  group.add(well);
  colliders.push({ x: -4.6, z: -1.6, r: 0.92 });

  // Rustic wooden garden fence behind/beside cottage
  for (let i = 0; i < 5; i++) {
    const fx = -5.4 + i * 1.15;
    const fz = -6.8;
    const fy = getTerrainHeight(fx, fz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.95, 5), matWoodLight);
    post.position.set(fx, fy + 0.45, fz);
    post.castShadow = shadowsEnabled;
    group.add(post);
    if (i < 4) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.07), matWoodLight);
      rail.position.set(fx + 0.57, fy + 0.68, fz);
      group.add(rail);
    }
  }

  // 2. Breeding & Moonlit Sanctuary Arch at WORLD.sanctuaryPosition
  const sanctuaryGroup = new THREE.Group();
  const sy = getTerrainHeight(WORLD.sanctuaryPosition.x, WORLD.sanctuaryPosition.z);
  sanctuaryGroup.position.set(WORLD.sanctuaryPosition.x, sy, WORLD.sanctuaryPosition.z);

  const dais = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 0.34, 12), matMoonStone);
  dais.position.y = 0.14;
  dais.receiveShadow = true;
  sanctuaryGroup.add(dais);

  // Twin curved sanctuary pillars & star crystal keystone
  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 3.4, 8), matMoonStone);
    pillar.position.set(side * 2.15, 1.85, -1.2);
    pillar.castShadow = shadowsEnabled;
    sanctuaryGroup.add(pillar);
  }
  const archTop = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.28, 7, 16, Math.PI), matMoonStone);
  archTop.position.set(0, 3.4, -1.2);
  archTop.castShadow = shadowsEnabled;
  sanctuaryGroup.add(archTop);

  const keystone = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), matMoonCrystal);
  keystone.position.set(0, 4.95, -1.2);
  sanctuaryGroup.add(keystone);

  const sancLight = new THREE.PointLight('#a6c0ff', 0.9, 12, 1.8);
  sancLight.position.set(0, 3.4, -0.4);
  sanctuaryGroup.add(sancLight);
  lanternLights.push(sancLight);

  group.add(sanctuaryGroup);
  const sanctuaryWorldPos = new THREE.Vector3(WORLD.sanctuaryPosition.x, sy + 0.5, WORLD.sanctuaryPosition.z);

  // 3. Dynamic Elemental Nests Builder (Warmth, Water, Moonlight)
  const stoneGeo = new THREE.DodecahedronGeometry(0.4, 0);

  function addNestVisual(nest) {
    if (nestMeshes.has(nest.id)) return;
    const ny = Math.max(WORLD.waterLevel + 0.1, getTerrainHeight(nest.x, nest.z));
    const nGroup = new THREE.Group();
    nGroup.position.set(nest.x, ny, nest.z);

    const ringMat = nest.kind === 'moonlight' ? matMoonStone : nest.kind === 'water' ? matMoss : matStone;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const st = new THREE.Mesh(stoneGeo, ringMat);
      st.position.set(Math.cos(a) * 1.4, 0.2, Math.sin(a) * 1.4);
      st.scale.set(1.05, 0.62, 0.98);
      st.rotation.y = a;
      st.castShadow = shadowsEnabled;
      st.receiveShadow = true;
      nGroup.add(st);
    }

    const bedMat = nest.kind === 'water' ? matMoss : matStraw;
    const strawBed = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.32, 7, 14), bedMat);
    strawBed.rotation.x = Math.PI / 2;
    strawBed.position.y = 0.28;
    strawBed.receiveShadow = true;
    nGroup.add(strawBed);

    const strawCenter = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.0, 0.22, 12), bedMat);
    strawCenter.position.y = 0.14;
    strawCenter.receiveShadow = true;
    nGroup.add(strawCenter);

    if (nest.kind === 'warmth') {
      const brazier = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.58, 0.4, 8), matStone);
      brazier.position.set(1.62, 0.22, -0.82);
      const ember = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3, 0), matEmber);
      ember.position.set(1.62, 0.52, -0.82);
      const light = new THREE.PointLight('#ffaa4c', 1.5, 11, 1.8);
      light.position.set(0.8, 1.5, -0.4);
      nGroup.add(brazier, ember, light);
      nestLights.push({ light, ember, base: 1.5 });
    } else if (nest.kind === 'water') {
      const basin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.48, 0.55, 0.32, 8),
        new THREE.MeshStandardMaterial({ color: '#4fc3d4', emissive: '#1e6e85', emissiveIntensity: 0.28, roughness: 0.25 })
      );
      basin.position.set(-1.55, 0.22, -0.7);
      nGroup.add(basin);
    } else if (nest.kind === 'moonlight') {
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), matMoonCrystal);
      gem.position.set(1.55, 0.58, 0.65);
      nGroup.add(gem);
    }

    group.add(nGroup);
    nestMeshes.set(nest.id, nGroup);
    nestWorldPositions.set(nest.id, new THREE.Vector3(nest.x, ny + 0.34, nest.z));
  }

  for (const nest of initialNests) {
    addNestVisual(nest);
  }

  // 4. Wild Egg Glades & Gentle Beacons (Sunlit Meadow Egg + Lagoon Pond Egg)
  const beacons = {};
  function createGladeBeacon(id, coords, colorHex) {
    const g = new THREE.Group();
    const gy = getTerrainHeight(coords.x, coords.z);
    g.position.set(coords.x, gy, coords.z);

    const moss = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.9, 0.16, 10), matMoss);
    moss.position.y = 0.05;
    moss.receiveShadow = true;
    g.add(moss);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const st = new THREE.Mesh(stoneGeo, matStone);
      st.position.set(Math.cos(a) * 1.8, 0.2, Math.sin(a) * 1.8);
      st.scale.set(0.82, 0.52, 0.82);
      g.add(st);
    }

    const bMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 1.05, 9.5, 10, 1, true), bMat);
    col.position.y = 4.7;
    g.add(col);
    group.add(g);
    beacons[id] = { mesh: col, mat: bMat };
  }

  createGladeBeacon('egg_meadow_01', WORLD.eggSpawnPosition, '#ffe594');
  createGladeBeacon('egg_pond_02', WORLD.pondEggSpawnPosition, '#9be7f2');

  // 5. Warm Village Lantern Posts (react dynamically to night)
  const lanternCoords = [
    { x: -3.2, z: 2.2 },
    { x: 2.8, z: 4.1 },
    { x: -5.4, z: -6.2 },
    { x: 9.8, z: -3.8 }
  ];
  for (const lc of lanternCoords) {
    const ly = getTerrainHeight(lc.x, lc.z);
    const post = new THREE.Group();
    post.position.set(lc.x, ly, lc.z);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 2.35, 6), matWood);
    pole.position.y = 1.18;
    pole.castShadow = shadowsEnabled;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.09, 0.09), matWood);
    arm.position.set(0.28, 2.18, 0);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.16, 4), matWood);
    cap.position.set(0.52, 2.08, 0);
    const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), matWindow);
    bulb.position.set(0.52, 1.9, 0);

    const pLight = new THREE.PointLight('#ffbd63', 0.4, 9.5, 2.0);
    pLight.position.set(0.52, 1.85, 0);
    lanternLights.push(pLight);

    post.add(pole, arm, cap, bulb, pLight);
    group.add(post);
    colliders.push({ x: lc.x, z: lc.z, r: 0.28 });
  }

  // 6. Wooden Pond Dock
  const dock = new THREE.Group();
  dock.position.set(-5.8, WORLD.waterLevel + 0.35, 8.1);
  dock.rotation.y = -0.35;
  for (let i = 0; i < 6; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.14, 0.48), matWoodLight);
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

  // 7. Interactive Gatherables: Sunberry Bushes, Driftwood & Meadow Stones
  const bushGeo = new THREE.IcosahedronGeometry(0.82, 1);
  const bushMat = new THREE.MeshStandardMaterial({ color: '#4d9651', roughness: 0.9, flatShading: true });
  const berryGeo = new THREE.SphereGeometry(0.13, 6, 5);
  const berryMat = new THREE.MeshStandardMaterial({
    color: '#ef5b5b',
    emissive: '#8f1f1f',
    emissiveIntensity: 0.2,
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
    for (const [bx, by, bz] of [
      [0.45, 0.85, 0.45],
      [-0.48, 0.78, 0.42],
      [0.12, 1.08, -0.35],
      [-0.3, 0.92, -0.45],
      [0.52, 0.65, -0.22]
    ]) {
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
      respawnDuration: 20,
      popTimer: 0
    });
  });

  const materialSpots = [
    { x: -16.4, z: 12.2, itemId: 'driftwood', label: 'Gather Driftwood' },
    { x: -6.2, z: 16.5, itemId: 'driftwood', label: 'Gather Driftwood' },
    { x: 10.5, z: 12.0, itemId: 'driftwood', label: 'Gather Driftwood' },
    { x: 13.8, z: 2.5, itemId: 'meadow_stone', label: 'Gather Meadow Stone' },
    { x: -14.5, z: -2.5, itemId: 'meadow_stone', label: 'Gather Meadow Stone' },
    { x: 18.2, z: -4.2, itemId: 'meadow_stone', label: 'Gather Meadow Stone' }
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
      respawnDuration: 24,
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

  function setBeaconVisible(eggId, visible) {
    if (beacons[eggId]) beacons[eggId].mesh.visible = visible;
  }

  function getNestWorldPos(nestId) {
    return nestWorldPositions.get(nestId) || nestWorldPositions.get('nest_hearth');
  }

  function resetNodes() {
    for (const node of interactables) {
      node.available = true;
      node.respawnTimer = 0;
      node.visual.visible = true;
    }
  }

  function update(elapsed, dt, nightFactor = 0) {
    // Chimney smoke rise
    for (const puff of smokePuffs) {
      const t = (elapsed * 0.22 + puff.userData.phase) % 1;
      puff.position.set(
        1.5 + Math.sin(elapsed * 0.8 + t * 5) * 0.35 * t,
        cy + 5.6 + t * 3.4,
        -3.5 - 0.7 + t * 0.75
      );
      puff.scale.setScalar(0.55 + t * 1.3);
    }

    // Sanctuary crystal gentle bob & spin
    keystone.position.y = 4.95 + Math.sin(elapsed * 1.8) * 0.16;
    keystone.rotation.y = elapsed * 0.7;

    // Night-reactive warm glow on lanterns & cottage windows
    const lanternBoost = 0.35 + nightFactor * 1.55;
    for (const l of lanternLights) l.intensity = lanternBoost;
    for (const wm of windowMats) wm.emissiveIntensity = 0.42 + nightFactor * 0.82;

    for (const nl of nestLights) {
      nl.light.intensity = nl.base + nightFactor * 0.7 + Math.sin(elapsed * 6.5) * 0.18;
      nl.ember.scale.setScalar(0.95 + Math.sin(elapsed * 5.2) * 0.08);
    }

    for (const b of Object.values(beacons)) {
      if (!b.mesh.visible) continue;
      b.mesh.rotation.y = elapsed * 0.35;
      b.mat.opacity = 0.14 + Math.sin(elapsed * 2.1) * 0.06;
    }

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

  function dispose() {
    const seenGeo = new Set();
    const seenMat = new Set();
    group.traverse((obj) => {
      if (obj.geometry && !seenGeo.has(obj.geometry)) {
        seenGeo.add(obj.geometry);
        obj.geometry.dispose();
      }
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (!seenMat.has(m)) {
            seenMat.add(m);
            m.dispose();
          }
        }
      }
    });
  }

  return {
    group,
    colliders,
    interactables,
    nestWorldPos: getNestWorldPos('nest_hearth'),
    sanctuaryWorldPos,
    addNestVisual,
    getNestWorldPos,
    harvestNode,
    setBeaconVisible,
    resetNodes,
    update,
    dispose
  };
}
