// @broodisle-phase5b
import * as THREE from 'three';
import { WORLD } from '../config.js';
import { FLOATING_PLATFORMS } from '../data/landmarks.js';
import { getTerrainHeight } from './terrain.js';
import { createStarlightCave } from './starlightCave.js';
import { createWaterfallCave } from './waterfallCave.js';
import { createStarlightVillage } from './starlightVillage.js';
import { createSlumberRegion, SLUMBER_ISLAND_CENTER } from './slumberRegion.js';
import { createSporeglowMarsh } from './sporeglowMarsh.js';
import { createBlossomTerraces } from './blossomTerraces.js';
import { createMagicalForest } from './magicalForest.js';

export function createIslandLandmarks(preset, initialMonolithsLit = [false, false, false]) {
  const group = new THREE.Group();
  const colliders = [];
  const disposables = [];
  const shadows = preset.shadowsEnabled;

  // Integrate the full 30-meter multi-room Starlight Cave + Lumina Hollow village
  const starlightCave = createStarlightCave(preset, initialMonolithsLit);
  const starlightVillage = createStarlightVillage(preset);
  const waterfallCave = createWaterfallCave(preset);
  const slumberRegion = createSlumberRegion(preset);
  const sporeglowMarsh = createSporeglowMarsh(preset);
  const blossomTerraces = createBlossomTerraces(preset);
  const magicalForest = createMagicalForest(preset);

  // Sculpted golden-autumn island plateau mesh beneath Slumbering Sanctuary
  const slumberBaseMat = new THREE.MeshStandardMaterial({ color: '#c48d49', roughness: 0.92, flatShading: true });
  const slumberRimMat = new THREE.MeshStandardMaterial({ color: '#5c5357', roughness: 0.94, flatShading: true });
  const slumberTop = new THREE.Mesh(new THREE.CylinderGeometry(36, 44, 5.8, 18), slumberBaseMat);
  slumberTop.position.set(SLUMBER_ISLAND_CENTER.x, 1.3, SLUMBER_ISLAND_CENTER.z);
  slumberTop.receiveShadow = true;
  const slumberCliff = new THREE.Mesh(new THREE.CylinderGeometry(42, 49, 3.6, 16), slumberRimMat);
  slumberCliff.position.set(SLUMBER_ISLAND_CENTER.x, -1.6, SLUMBER_ISLAND_CENTER.z);
  disposables.push(slumberBaseMat, slumberRimMat);

  group.add(
    starlightCave.group, starlightVillage.group, waterfallCave.group,
    slumberTop, slumberCliff, slumberRegion.group,
    sporeglowMarsh.group, blossomTerraces.group, magicalForest.group
  );
  colliders.push(
    ...starlightCave.colliders, ...starlightVillage.colliders, ...waterfallCave.colliders,
    ...slumberRegion.colliders, ...sporeglowMarsh.colliders, ...blossomTerraces.colliders,
    ...magicalForest.colliders
  );

  // Shared warm storybook materials (balanced, low-glare emissives)
  const matRock = new THREE.MeshStandardMaterial({ color: '#8c8a84', roughness: 0.94, flatShading: true });
  const matObsidian = new THREE.MeshStandardMaterial({ color: '#453e42', roughness: 0.92, flatShading: true });
  const matMoss = new THREE.MeshStandardMaterial({ color: '#64ab59', roughness: 0.9, flatShading: true });
  const matSnow = new THREE.MeshStandardMaterial({ color: '#f0f7ff', roughness: 0.85, flatShading: true });
  const matIce = new THREE.MeshStandardMaterial({
    color: '#bce8ff',
    emissive: '#4fa3d9',
    emissiveIntensity: 0.35,
    roughness: 0.2,
    metalness: 0.1,
    flatShading: true
  });
  const matWood = new THREE.MeshStandardMaterial({ color: '#8a5d3b', roughness: 0.9, flatShading: true });
  const matWoodLight = new THREE.MeshStandardMaterial({ color: '#b8885c', roughness: 0.88, flatShading: true });
  const matPalmLeaf = new THREE.MeshStandardMaterial({ color: '#58a850', roughness: 0.84, flatShading: true });
  const matSail = new THREE.MeshStandardMaterial({ color: '#f7eedc', roughness: 0.86, side: THREE.DoubleSide });
  const matGold = new THREE.MeshStandardMaterial({ color: '#f0be5b', roughness: 0.48, metalness: 0.2, flatShading: true });
  const matWarmGlow = new THREE.MeshStandardMaterial({
    color: '#ffe399',
    emissive: '#f29e44',
    emissiveIntensity: 0.85,
    roughness: 0.35
  });
  const matLava = new THREE.MeshStandardMaterial({
    color: '#ff803d',
    emissive: '#e64c1e',
    emissiveIntensity: 1.05,
    roughness: 0.42,
    flatShading: true
  });
  const matWaterfall = new THREE.MeshStandardMaterial({
    color: '#88e3f2',
    emissive: '#3494b0',
    emissiveIntensity: 0.26,
    roughness: 0.2,
    transparent: true,
    opacity: 0.84,
    side: THREE.DoubleSide
  });
  const matFoam = new THREE.MeshBasicMaterial({ color: '#eefcff', transparent: true, opacity: 0.62 });
  const matVine = new THREE.MeshStandardMaterial({ color: '#4d8f4c', roughness: 0.9, flatShading: true });

  disposables.push(
    matRock, matObsidian, matMoss, matSnow, matIce, matWood, matWoodLight,
    matPalmLeaf, matSail, matGold, matWarmGlow, matLava, matWaterfall, matFoam, matVine
  );

  // =========================================================================
  // 1. CASCADE WATERFALLS (West: -76, 22) — Tiered falls, mossy rocks, creek bridge & rainbow
  // =========================================================================
  const fallGroup = new THREE.Group();
  const fallSheetGeo = new THREE.PlaneGeometry(5.8, 12.8, 6, 12);
  const fallMain = new THREE.Mesh(fallSheetGeo, matWaterfall);
  fallMain.position.set(-76.5, 5.2, 22.0);
  fallMain.rotation.y = 1.08;
  fallMain.rotation.x = -0.14;

  const fallSide = new THREE.Mesh(fallSheetGeo, matWaterfall);
  fallSide.position.set(-74.0, 4.5, 26.9);
  fallSide.scale.set(0.64, 0.85, 1);
  fallSide.rotation.y = 1.25;
  fallSide.rotation.x = -0.12;
  fallGroup.add(fallMain, fallSide);
  disposables.push(fallSheetGeo);

  // Framing mossy cascade boulders flanking the waterfall ledges
  const rockGeo = new THREE.DodecahedronGeometry(1.4, 1);
  disposables.push(rockGeo);
  for (const [rx, ry, rz, sx, sy, sz] of [
    [-78.2, 4.5, 17.8, 2.2, 3.2, 2.0],
    [-75.2, 3.5, 30.2, 2.0, 2.6, 1.9],
    [-72.0, 0.2, 20.5, 1.2, 0.9, 1.1],
    [-71.2, 0.1, 28.4, 1.3, 0.8, 1.1]
  ]) {
    const r = new THREE.Mesh(rockGeo, matRock);
    r.position.set(rx, ry, rz);
    r.scale.set(sx, sy, sz);
    r.castShadow = shadows;
    const cap = new THREE.Mesh(rockGeo, matMoss);
    cap.position.set(rx, ry + sy * 0.62, rz);
    cap.scale.set(sx * 0.82, sy * 0.28, sz * 0.82);
    fallGroup.add(r, cap);
  }

  // Upper stepped cascade tier, foaming white-water crest & glowing Grotto entrance behind the falls
  const fallUpper = new THREE.Mesh(fallSheetGeo, matWaterfall);
  fallUpper.position.set(-79.2, 10.6, 23.6);
  fallUpper.scale.set(0.92, 0.55, 1);
  fallUpper.rotation.y = 1.12;
  fallUpper.rotation.x = -0.22;
  const foamCrest = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.55, 1.1), matFoam);
  foamCrest.position.set(-77.4, 11.4, 22.8);
  foamCrest.rotation.y = 1.08;
  const ledgeRock = new THREE.Mesh(rockGeo, matRock);
  ledgeRock.position.set(-78.0, 6.2, 23.4);
  ledgeRock.scale.set(3.2, 1.1, 4.4);
  const grottoGlowMat = new THREE.MeshBasicMaterial({ color: '#9cf5ff', transparent: true, opacity: 0.35, side: THREE.DoubleSide });
  const grottoBeacon = new THREE.Mesh(new THREE.RingGeometry(1.4, 2.0, 16), grottoGlowMat);
  grottoBeacon.position.set(-73.4, 2.8, 24.0);
  grottoBeacon.rotation.y = Math.PI * 0.5;
  fallGroup.add(fallUpper, foamCrest, ledgeRock, grottoBeacon);
  disposables.push(grottoGlowMat);

  // Expanding plunge-pool water ripples
  const wfRipples = [];
  for (let i = 0; i < 4; i++) {
    const rMat = new THREE.MeshBasicMaterial({ color: '#e6fcff', transparent: true, opacity: 0.5, side: THREE.DoubleSide });
    const rip = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.95, 18), rMat);
    rip.rotation.x = -Math.PI / 2;
    rip.position.set(-71.8, WORLD.waterLevel + 0.08, 23.8 + (i % 2) * 2.2);
    rip.userData = { phase: i * 0.25 };
    fallGroup.add(rip);
    wfRipples.push(rip);
    disposables.push(rMat);
  }

  // Plunge pool mist puffs & soft daytime mist rainbow arc
  const fallMists = [];
  const mistGeo = new THREE.IcosahedronGeometry(0.75, 0);
  disposables.push(mistGeo);
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(mistGeo, matFoam);
    m.userData = {
      bx: -73.8 + (i % 8) * 0.82,
      bz: 20.6 + Math.floor(i / 8) * 4.4 + (i % 3) * 0.5,
      phase: i * 0.52
    };
    fallGroup.add(m);
    fallMists.push(m);
  }

  const rainbowGroup = new THREE.Group();
  rainbowGroup.position.set(-70.5, 0.8, 24.5);
  rainbowGroup.rotation.y = 1.15;
  const rainbowBands = [];
  for (const [idx, col] of ['#ffb3a7', '#ffe29a', '#b6f0b1', '#a8e6ff', '#d6bfff'].entries()) {
    const bMat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false });
    const band = new THREE.Mesh(new THREE.TorusGeometry(6.6 - idx * 0.24, 0.12, 5, 22, Math.PI), bMat);
    rainbowGroup.add(band);
    rainbowBands.push(bMat);
    disposables.push(bMat);
  }
  fallGroup.add(rainbowGroup);

  // Arched wooden footbridge spanning the eastern creek outlet (-58.5, 26)
  const bridge = new THREE.Group();
  bridge.position.set(-59.5, getTerrainHeight(-59.5, 26.0) + 0.15, 26.0);
  bridge.rotation.y = 0.28;
  for (let i = -4; i <= 4; i++) {
    const archY = Math.cos((i / 4) * (Math.PI * 0.42)) * 0.65;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.12, 2.35), matWoodLight);
    plank.position.set(i * 0.68, archY, 0);
    plank.rotation.z = -i * 0.04;
    plank.receiveShadow = true;
    bridge.add(plank);
  }
  for (const side of [-1, 1]) {
    for (const px of [-2.4, 0, 2.4]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.1, 5), matWood);
      post.position.set(px, 0.72 + (px === 0 ? 0.35 : 0), side * 1.08);
      bridge.add(post);
    }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.1, 0.1), matWood);
    rail.position.set(0, 1.45, side * 1.08);
    bridge.add(rail);
  }
  fallGroup.add(bridge);
  group.add(fallGroup);

  // =========================================================================
  // 2. SUNBEAM BEACH (South: 4, 96) — Coconut palms, beach cabana, campfire, pier & moored boat
  // =========================================================================
  const palmSegGeo = new THREE.CylinderGeometry(0.19, 0.29, 1.22, 6);
  const palmLeafGeo = new THREE.ConeGeometry(0.56, 2.9, 4);
  palmLeafGeo.scale(1.0, 1.0, 0.24);
  const cocoGeo = new THREE.SphereGeometry(0.2, 6, 5);
  const matCoco = new THREE.MeshStandardMaterial({ color: '#6b4426', roughness: 0.85, flatShading: true });
  disposables.push(palmSegGeo, palmLeafGeo, cocoGeo, matCoco);

  const palmSpots = [
    { x: -16, z: 86, rot: 0.4 }, { x: -8, z: 91, rot: 1.8 },
    { x: 18, z: 89, rot: -0.9 }, { x: 26, z: 84, rot: 2.3 },
    { x: -24, z: 80, rot: -1.6 }, { x: 12, z: 82, rot: 0.9 }
  ];
  for (const ps of palmSpots) {
    const py = getTerrainHeight(ps.x, ps.z);
    if (py < WORLD.waterLevel + 0.3) continue;
    const palm = new THREE.Group();
    palm.position.set(ps.x, py - 0.1, ps.z);
    palm.rotation.y = ps.rot;
    let curY = 0;
    let curX = 0;
    for (let s = 0; s < 5; s++) {
      const seg = new THREE.Mesh(palmSegGeo, matWood);
      seg.position.set(curX, curY + 0.55, 0);
      seg.rotation.z = -0.095 * s;
      seg.scale.setScalar(1 - s * 0.08);
      seg.castShadow = shadows;
      palm.add(seg);
      curY += 1.04;
      curX += 0.14 * s;
    }
    const crown = new THREE.Group();
    crown.position.set(curX, curY + 0.15, 0);
    for (let l = 0; l < 7; l++) {
      const leaf = new THREE.Mesh(palmLeafGeo, matPalmLeaf);
      const a = (l / 7) * Math.PI * 2;
      leaf.rotation.y = a;
      leaf.rotation.x = 1.1;
      leaf.position.set(Math.sin(a) * 1.18, -0.15, Math.cos(a) * 1.18);
      crown.add(leaf);
    }
    for (let c = 0; c < 3; c++) {
      const coco = new THREE.Mesh(cocoGeo, matCoco);
      const a = (c / 3) * Math.PI * 2;
      coco.position.set(Math.cos(a) * 0.28, -0.25, Math.sin(a) * 0.28);
      crown.add(coco);
    }
    palm.add(crown);
    group.add(palm);
    colliders.push({ x: ps.x, z: ps.z, r: 0.45 });
  }

  // Beach Driftwood Cabana & Night Campfire at (-3.5, 92)
  const campY = getTerrainHeight(-3.5, 92);
  const cabana = new THREE.Group();
  cabana.position.set(-3.5, campY, 92);
  cabana.rotation.y = 0.25;
  for (const [px, pz] of [[-1.6, -1.2], [1.6, -1.2], [-1.6, 1.2], [1.6, 1.2]]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.6, 6), matWood);
    p.position.set(px, 1.3, pz);
    p.castShadow = shadows;
    cabana.add(p);
  }
  const awningTop = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 2.9), matSail);
  awningTop.position.set(0, 2.68, 0);
  awningTop.rotation.x = 0.12;
  const stripeMat = new THREE.MeshStandardMaterial({ color: '#e87e5a', roughness: 0.8 });
  disposables.push(stripeMat);
  const awningStripe = new THREE.Mesh(new THREE.BoxGeometry(3.84, 0.16, 0.85), stripeMat);
  awningStripe.position.set(0, 2.69, 0);
  awningStripe.rotation.x = 0.12;
  cabana.add(awningTop, awningStripe);
  group.add(cabana);

  // Cozy beach campfire ring
  const beachFire = new THREE.Group();
  beachFire.position.set(0.8, getTerrainHeight(0.8, 93.5), 93.5);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), matRock);
    st.position.set(Math.cos(a) * 0.72, 0.14, Math.sin(a) * 0.72);
    beachFire.add(st);
  }
  const beachFlame = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.78, 5), matWarmGlow);
  beachFlame.position.y = 0.42;
  const beachFireLight = new THREE.PointLight('#ffaa55', 0.5, 13, 1.8);
  beachFireLight.position.y = 1.1;
  beachFire.add(beachFlame, beachFireLight);
  group.add(beachFire);

  // Decorative beach starfish & shells
  const shellColors = ['#ff9b85', '#ffd699', '#fff0db'];
  for (const [idx, [sx, sz]] of [[8, 94], [11, 97], [-10, 96], [2, 97], [15, 93]].entries()) {
    const sy = getTerrainHeight(sx, sz);
    if (sy < WORLD.waterLevel + 0.1) continue;
    const star = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.26, 0.08, 5),
      new THREE.MeshStandardMaterial({ color: shellColors[idx % 3], roughness: 0.75, flatShading: true })
    );
    star.position.set(sx, sy + 0.05, sz);
    star.rotation.y = idx * 1.1;
    group.add(star);
  }

  // Overhauled Wooden Pier with pier lanterns + bobbing moored rowboat
  const pier = new THREE.Group();
  pier.position.set(4, WORLD.waterLevel + 0.55, 102);
  for (let i = 0; i < 12; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.16, 0.66), matWoodLight);
    plank.position.set(0, 0, i * 0.78);
    plank.receiveShadow = true;
    pier.add(plank);
  }
  for (const px of [-1.1, 1.1]) {
    for (const pz of [0.8, 4.4, 8.6]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.7, 6), matWood);
      post.position.set(px, -0.5, pz);
      pier.add(post);
    }
    const pierLantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), matWarmGlow);
    pierLantern.position.set(px, 1.02, 8.6);
    pier.add(pierLantern);
  }
  group.add(pier);

  const rowboat = new THREE.Group();
  rowboat.position.set(7.6, WORLD.waterLevel + 0.14, 108.5);
  rowboat.rotation.y = 0.4;
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.52, 3.1), matWood);
  const bench = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.12, 0.42), matWoodLight);
  bench.position.y = 0.18;
  const prow = new THREE.Mesh(new THREE.ConeGeometry(0.78, 1.0, 4), matWood);
  prow.rotation.x = Math.PI / 2;
  prow.rotation.y = Math.PI / 4;
  prow.position.z = 2.0;
  rowboat.add(hull, bench, prow);
  group.add(rowboat);

  // =========================================================================
  // 3. WHISPERING FOREST (NW: -54, -40) — Spotted mushrooms, hollow mossy log & druid stone ring
  // =========================================================================
  const forestY = getTerrainHeight(-54, -40);
  const mushCapMat = new THREE.MeshStandardMaterial({
    color: '#ef866c',
    emissive: '#b84835',
    emissiveIntensity: 0.22,
    roughness: 0.65,
    flatShading: true
  });
  const mushStemMat = new THREE.MeshStandardMaterial({ color: '#f7eedc', roughness: 0.9 });
  const spotMat = new THREE.MeshBasicMaterial({ color: '#fff8e0' });
  disposables.push(mushCapMat, mushStemMat, spotMat);

  for (const [mx, mz, sc] of [
    [-48, -36, 1.15], [-58, -42, 1.4], [-51, -46, 0.95],
    [-61, -33, 1.2], [-45, -45, 0.88], [-55, -32, 1.05]
  ]) {
    const my = getTerrainHeight(mx, mz);
    const mGroup = new THREE.Group();
    mGroup.position.set(mx, my, mz);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 1.15, 6), mushStemMat);
    stem.position.y = 0.56;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.84, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.56), mushCapMat);
    cap.position.y = 0.96;
    cap.castShadow = shadows;
    mGroup.add(stem, cap);
    for (let s = 0; s < 4; s++) {
      const a = (s / 4) * Math.PI * 2 + mx;
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 5, 4), spotMat);
      dot.position.set(Math.cos(a) * 0.55, 1.38, Math.sin(a) * 0.55);
      mGroup.add(dot);
    }
    mGroup.scale.setScalar(sc);
    group.add(mGroup);
  }

  // Ancient mossy druid archway & standing rune stones
  const fArch = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.68, 7, 14, Math.PI), matMoss);
  fArch.position.set(-54, forestY + 0.15, -39);
  fArch.rotation.y = 0.6;
  group.add(fArch);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const sx = -54 + Math.cos(a) * 6.8;
    const sz = -39 + Math.sin(a) * 6.8;
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.0 + (i % 2) * 0.5, 0.55), matRock);
    st.position.set(sx, getTerrainHeight(sx, sz) + 0.95, sz);
    st.rotation.y = -a;
    st.castShadow = shadows;
    group.add(st);
    colliders.push({ x: sx, z: sz, r: 0.55 });
  }

  // Hollow mossy fallen forest log
  const logY = getTerrainHeight(-49, -31);
  const fallenLog = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 5.4, 8), matWood);
  fallenLog.rotation.z = Math.PI / 2;
  fallenLog.rotation.y = 0.55;
  fallenLog.position.set(-49, logY + 0.62, -31);
  fallenLog.castShadow = shadows;
  group.add(fallenLog);
  colliders.push({ x: -49, z: -31, r: 1.5 });

  // =========================================================================
  // 4. WINDSWEPT CLIFFS (East: 90, -6) — Wooden cliff lookout, spinning windmill & coastal birds
  // =========================================================================
  const cliffY = getTerrainHeight(90, -6);
  const windmill = new THREE.Group();
  windmill.position.set(92.5, getTerrainHeight(92.5, -10.5), -10.5);
  windmill.rotation.y = -1.2;

  const millTower = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.55, 4.6, 8), matSail);
  millTower.position.y = 2.3;
  millTower.castShadow = shadows;
  const millRoof = new THREE.Mesh(new THREE.ConeGeometry(1.45, 1.4, 8), new THREE.MeshStandardMaterial({ color: '#d46848', roughness: 0.84, flatShading: true }));
  millRoof.position.y = 5.2;
  windmill.add(millTower, millRoof);

  const millBlades = new THREE.Group();
  millBlades.position.set(0, 4.1, 1.25);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.4, 6), matWood);
  hub.rotation.x = Math.PI / 2;
  millBlades.add(hub);
  for (let b = 0; b < 4; b++) {
    const arm = new THREE.Group();
    arm.rotation.z = (b / 4) * Math.PI * 2;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.2, 0.1), matWood);
    spar.position.y = 1.6;
    const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.35, 0.05), matSail);
    cloth.position.set(0.32, 1.9, 0.04);
    arm.add(spar, cloth);
    millBlades.add(arm);
  }
  windmill.add(millBlades);
  group.add(windmill);
  colliders.push({ x: 92.5, z: -10.5, r: 1.65 });

  // Wooden coastal lookout terrace & fluttering pennants
  const lookout = new THREE.Group();
  lookout.position.set(88.5, cliffY, -2.5);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.24, 3.4), matWoodLight);
  deck.position.y = 0.22;
  deck.receiveShadow = true;
  lookout.add(deck);
  group.add(lookout);

  const pennants = [];
  const flagMat = new THREE.MeshStandardMaterial({ color: '#ff9654', roughness: 0.7, side: THREE.DoubleSide });
  disposables.push(flagMat);
  for (const [px, pz] of [[86, -12], [93, -3], [85, 4]]) {
    const py = getTerrainHeight(px, pz);
    const poleGroup = new THREE.Group();
    poleGroup.position.set(px, py, pz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 3.9, 6), matWood);
    pole.position.y = 1.95;
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 0.65, 4, 1), flagMat);
    flag.position.set(1.0, 3.5, 0);
    poleGroup.add(pole, flag);
    group.add(poleGroup);
    pennants.push(flag);
  }

  // Circling coastal storybook gulls above Windswept Cliffs
  const gulls = [];
  const gullWingGeo = new THREE.BoxGeometry(0.65, 0.05, 0.24);
  disposables.push(gullWingGeo);
  for (let i = 0; i < 5; i++) {
    const gull = new THREE.Group();
    const lw = new THREE.Mesh(gullWingGeo, matSail);
    lw.position.x = -0.32;
    const rw = new THREE.Mesh(gullWingGeo, matSail);
    rw.position.x = 0.32;
    gull.add(lw, rw);
    gull.userData = { angle: i * 1.25, radius: 10 + i * 2.4, height: cliffY + 7 + i * 1.4, lw, rw };
    group.add(gull);
    gulls.push(gull);
  }

  // =========================================================================
  // 5. FROSTCROWN PEAK (North: -8, -94) — Ice arch, frozen tarn, snow pines & Night Aurora
  // =========================================================================
  const peakY = getTerrainHeight(-8, -94);
  const shrine = new THREE.Group();
  shrine.position.set(-8, peakY, -94);

  const frozenTarn = new THREE.Mesh(
    new THREE.CircleGeometry(4.4, 18),
    new THREE.MeshStandardMaterial({ color: '#c9ecff', roughness: 0.12, metalness: 0.22 })
  );
  frozenTarn.rotation.x = -Math.PI / 2;
  frozenTarn.position.y = 0.12;
  shrine.add(frozenTarn);

  const iceArch = new THREE.Mesh(new THREE.TorusGeometry(4.0, 0.55, 6, 14, Math.PI), matIce);
  iceArch.position.set(0, 0.3, -1.8);
  const obelisk = new THREE.Mesh(new THREE.OctahedronGeometry(1.35, 0), matIce);
  obelisk.scale.set(0.7, 2.25, 0.7);
  obelisk.position.y = 2.65;
  shrine.add(iceArch, obelisk);

  const shardGeo = new THREE.ConeGeometry(0.42, 2.1, 5);
  disposables.push(shardGeo);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const shard = new THREE.Mesh(shardGeo, matIce);
    shard.position.set(Math.cos(a) * 3.8, 0.9, Math.sin(a) * 3.8);
    shard.scale.setScalar(0.75);
    shrine.add(shard);
  }
  group.add(shrine);

  // Subtle pastel Aurora Borealis ribbon unfurling above Frostcrown Peak at night
  const auroraGeo = new THREE.PlaneGeometry(54, 11, 18, 2);
  const auroraMat = new THREE.MeshBasicMaterial({
    color: '#8cf2d9',
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const auroraMesh = new THREE.Mesh(auroraGeo, auroraMat);
  auroraMesh.position.set(-8, peakY + 26, -108);
  group.add(auroraMesh);
  disposables.push(auroraGeo, auroraMat);

  // Snow-capped alpine pines
  const snowPineGeo = new THREE.ConeGeometry(1.5, 3.4, 6);
  const pineGreenMat = new THREE.MeshStandardMaterial({ color: '#427a61', roughness: 0.88, flatShading: true });
  disposables.push(snowPineGeo, pineGreenMat);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const r = 16 + (i % 3) * 8;
    const tx = -8 + Math.cos(a) * r;
    const tz = -94 + Math.sin(a) * r;
    const ty = getTerrainHeight(tx, tz);
    if (ty < 4.5) continue;
    const sp = new THREE.Group();
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 1.8, 5), matWood);
    tr.position.y = 0.9;
    const b1 = new THREE.Mesh(snowPineGeo, pineGreenMat);
    b1.position.y = 2.5;
    const b2 = new THREE.Mesh(snowPineGeo, matSnow);
    b2.position.y = 3.4;
    b2.scale.setScalar(0.65);
    sp.add(tr, b1, b2);
    sp.position.set(tx, ty - 0.1, tz);
    group.add(sp);
  }

  // =========================================================================
  // 6. EMBER VOLCANO (NE: 68, -74) — Obsidian spires, magma rim cracks, caldera & rising embers
  // =========================================================================
  const volcGroup = new THREE.Group();
  const lavaPool = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 5.6, 0.65, 14), matLava);
  lavaPool.position.set(68, 19.6, -74);
  volcGroup.add(lavaPool);

  // Floating basalt crust plates on the glowing magma caldera
  for (const [ox, oz, sc] of [[-2.4, 1.2, 1.4], [2.6, -1.6, 1.2], [0.4, 2.8, 0.95]]) {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(sc, sc * 1.1, 0.35, 6), matObsidian);
    plate.position.set(68 + ox, 20.0, -74 + oz);
    volcGroup.add(plate);
  }

  // Jagged obsidian crown spires & rim forge brazier around the caldera rim
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.25;
    if (Math.abs(a - Math.PI * 0.5) < 0.45) continue; // Keep south overlook trail clear
    const sx = 68 + Math.cos(a) * 11.2;
    const sz = -74 + Math.sin(a) * 11.2;
    const sy = getTerrainHeight(sx, sz);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(1.15, 4.2 + (i % 3) * 1.3, 5), matObsidian);
    spire.position.set(sx, sy + 1.6, sz);
    spire.rotation.z = Math.cos(a) * -0.15;
    spire.rotation.x = Math.sin(a) * 0.15;
    volcGroup.add(spire);
  }

  const volcLight = new THREE.PointLight('#ff7738', 2.6, 36, 1.6);
  volcLight.position.set(68, 23.2, -74);
  volcGroup.add(volcLight);

  const steamPuffs = [];
  const steamGeo = new THREE.IcosahedronGeometry(1.4, 0);
  const steamMat = new THREE.MeshStandardMaterial({ color: '#ffe8d6', transparent: true, opacity: 0.38, roughness: 1 });
  disposables.push(steamGeo, steamMat);
  for (let i = 0; i < 8; i++) {
    const sp = new THREE.Mesh(steamGeo, steamMat);
    sp.userData = { phase: i / 8, angle: i * 1.3 };
    volcGroup.add(sp);
    steamPuffs.push(sp);
  }

  const volcEmbers = [];
  const emberGeo = new THREE.OctahedronGeometry(0.16, 0);
  disposables.push(emberGeo);
  for (let i = 0; i < 12; i++) {
    const em = new THREE.Mesh(emberGeo, matWarmGlow);
    em.userData = { phase: i / 12, angle: i * 1.7, r: 1.5 + (i % 4) * 1.2 };
    volcGroup.add(em);
    volcEmbers.push(em);
  }
  group.add(volcGroup);

  // =========================================================================
  // 7. FLOATING SKY ROCKS — Sun-temple arch, sky waterfall, hanging vines & orbiting runes
  // =========================================================================
  const floatingMeshes = [];
  const skyOrbiters = [];
  const windRibbonMat = new THREE.MeshBasicMaterial({ color: '#fff4c2', transparent: true, opacity: 0.34, side: THREE.DoubleSide });
  disposables.push(windRibbonMat);

  FLOATING_PLATFORMS.forEach((plat, idx) => {
    const fg = new THREE.Group();
    fg.position.set(plat.x, plat.y, plat.z);

    const topDeck = new THREE.Mesh(new THREE.CylinderGeometry(plat.radius, plat.radius * 0.92, 0.78, 10), matMoss);
    topDeck.position.y = -0.36;
    topDeck.receiveShadow = true;
    const underside = new THREE.Mesh(new THREE.ConeGeometry(plat.radius * 0.92, plat.thickness, 9), matRock);
    underside.rotation.x = Math.PI;
    underside.position.y = -0.72 - plat.thickness * 0.5;
    underside.castShadow = shadows;
    fg.add(topDeck, underside);

    // Trailing hanging moss vines beneath floating sky islands
    for (let v = 0; v < 5; v++) {
      const a = (v / 5) * Math.PI * 2 + idx;
      const len = 1.6 + (v % 3) * 0.9;
      const vine = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.04, len, 4), matVine);
      vine.position.set(Math.cos(a) * (plat.radius * 0.85), -0.6 - len * 0.5, Math.sin(a) * (plat.radius * 0.85));
      fg.add(vine);
    }

    // Main floating island Sun-Temple Arch & pouring Sky Waterfall
    if (plat.id === 'sky_main') {
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.2, 0.52, 8), matSnow);
      ped.position.y = 0.26;
      const halo = new THREE.Mesh(new THREE.TorusGeometry(2.95, 0.14, 6, 18), windRibbonMat);
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 0.36;
      const sunArch = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.32, 6, 16, Math.PI), matGold);
      sunArch.position.set(0, 0.3, -2.2);
      const skyFall = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 12.5), matWaterfall);
      skyFall.position.set(plat.radius * 0.88, -6.2, 0);
      skyFall.rotation.y = Math.PI / 2;
      fg.add(ped, halo, sunArch, skyFall);

      // Orbiting sky runestones
      for (let o = 0; o < 3; o++) {
        const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), matGold);
        orb.userData = { angle: (o / 3) * Math.PI * 2, radius: plat.radius + 1.8 };
        fg.add(orb);
        skyOrbiters.push(orb);
      }
    }

    const coreGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), matIce);
    coreGem.position.y = -plat.thickness - 1.25;
    fg.add(coreGem);

    fg.userData = { baseY: plat.y, phase: idx * 1.4 };
    group.add(fg);
    floatingMeshes.push(fg);
  });

  function update(elapsed, nightFactor = 0, dt = 0.016) {
    starlightCave.update(elapsed, dt);
    starlightVillage.update(elapsed);
    waterfallCave.update(elapsed, dt);
    slumberRegion.update(elapsed);
    sporeglowMarsh.update(elapsed);
    blossomTerraces.update(elapsed);
    magicalForest.update(elapsed, dt);

    for (const rip of wfRipples) {
      const t = (elapsed * 0.48 + rip.userData.phase) % 1;
      rip.scale.setScalar(0.7 + t * 3.8);
      rip.material.opacity = (1 - t) * 0.52;
    }

    // Waterfall shimmer, mist & daylight-only rainbow
    matWaterfall.emissiveIntensity = 0.24 + Math.sin(elapsed * 5.0) * 0.07;
    const rbOp = Math.max(0, (1 - nightFactor * 1.4) * 0.24);
    for (const rb of rainbowBands) rb.opacity = rbOp;
    for (const m of fallMists) {
      const u = m.userData;
      const t = (elapsed * 0.65 + u.phase) % 1;
      m.position.set(u.bx + Math.sin(elapsed * 2 + u.phase) * 0.35, WORLD.waterLevel + 0.3 + t * 1.8, u.bz);
      m.scale.setScalar(0.4 + Math.sin(t * Math.PI) * 1.1);
    }

    // Beach moored boat bob & night campfire glow
    rowboat.position.y = WORLD.waterLevel + 0.14 + Math.sin(elapsed * 1.7) * 0.06;
    rowboat.rotation.z = Math.sin(elapsed * 1.3) * 0.04;
    beachFlame.scale.setScalar(0.88 + Math.sin(elapsed * 9.0) * 0.14);
    beachFireLight.intensity = 0.45 + nightFactor * 1.55;

    // Cliffside spinning windmill, pennants & circling gulls
    millBlades.rotation.z = -elapsed * 1.15;
    for (let i = 0; i < pennants.length; i++) {
      pennants[i].rotation.y = Math.sin(elapsed * 4.8 + i) * 0.28;
    }
    for (const g of gulls) {
      const u = g.userData;
      const a = elapsed * 0.38 + u.angle;
      g.position.set(90 + Math.cos(a) * u.radius, u.height + Math.sin(elapsed * 1.4 + u.angle) * 0.6, -6 + Math.sin(a) * u.radius);
      g.rotation.y = -a;
      const flap = Math.sin(elapsed * 6.5 + u.angle) * 0.45;
      u.lw.rotation.z = flap;
      u.rw.rotation.z = -flap;
    }

    // Frostcrown obelisk & rippling night Aurora
    obelisk.rotation.y = elapsed * 0.6;
    obelisk.position.y = 2.65 + Math.sin(elapsed * 1.8) * 0.22;
    auroraMat.opacity = nightFactor * (0.28 + Math.sin(elapsed * 0.9) * 0.08);
    if (nightFactor > 0.05) {
      const ap = auroraGeo.attributes.position;
      for (let i = 0; i < ap.count; i++) {
        const ax = ap.getX(i);
        ap.setZ(i, Math.sin(ax * 0.14 + elapsed * 0.9) * 3.4);
      }
      ap.needsUpdate = true;
    }

    // Volcano lava pulse, steam & embers
    matLava.emissiveIntensity = 0.95 + Math.sin(elapsed * 3.2) * 0.2;
    for (const sp of steamPuffs) {
      const t = (elapsed * 0.14 + sp.userData.phase) % 1;
      sp.position.set(
        68 + Math.cos(sp.userData.angle + elapsed * 0.3) * (1.2 + t * 3.5),
        20.5 + t * 13.5,
        -74 + Math.sin(sp.userData.angle + elapsed * 0.3) * (1.2 + t * 3.5)
      );
      sp.scale.setScalar(0.65 + t * 2.3);
    }
    for (const em of volcEmbers) {
      const t = (elapsed * 0.32 + em.userData.phase) % 1;
      em.position.set(
        68 + Math.cos(em.userData.angle + elapsed * 0.8) * em.userData.r,
        20.4 + t * 11.0,
        -74 + Math.sin(em.userData.angle + elapsed * 0.8) * em.userData.r
      );
      em.scale.setScalar(Math.sin(t * Math.PI) * 0.9 + 0.05);
    }

    // Floating Sky Rocks gentle hover & orbiting runestones
    for (const fg of floatingMeshes) {
      fg.position.y = fg.userData.baseY + Math.sin(elapsed * 0.85 + fg.userData.phase) * 0.22;
    }
    for (const orb of skyOrbiters) {
      const a = elapsed * 0.65 + orb.userData.angle;
      orb.position.set(Math.cos(a) * orb.userData.radius, 1.4 + Math.sin(elapsed * 2 + a) * 0.4, Math.sin(a) * orb.userData.radius);
      orb.rotation.y = elapsed * 1.5;
    }
  }

  function dispose() {
    starlightCave.dispose();
    starlightVillage.dispose();
    waterfallCave.dispose();
    slumberRegion.dispose();
    sporeglowMarsh.dispose();
    blossomTerraces.dispose();
    magicalForest.dispose();
    for (const d of disposables) d.dispose();
  }

  return {
    group, colliders, starlightCave, starlightVillage, waterfallCave,
    slumberRegion, sporeglowMarsh, blossomTerraces, magicalForest, update, dispose
  };
}
