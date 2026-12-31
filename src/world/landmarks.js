// @broodisle-phase4
import * as THREE from 'three';
import { WORLD } from '../config.js';
import { FLOATING_PLATFORMS } from '../data/landmarks.js';
import { getTerrainHeight } from './terrain.js';

export function createIslandLandmarks(preset) {
  const group = new THREE.Group();
  const colliders = [];
  const disposables = [];
  const shadows = preset.shadowsEnabled;

  const matRock = new THREE.MeshStandardMaterial({ color: '#8c8a84', roughness: 0.94, flatShading: true });
  const matDarkRock = new THREE.MeshStandardMaterial({ color: '#544a4c', roughness: 0.95, flatShading: true });
  const matMoss = new THREE.MeshStandardMaterial({ color: '#64ab59', roughness: 0.9, flatShading: true });
  const matSnow = new THREE.MeshStandardMaterial({ color: '#f0f7ff', roughness: 0.85, flatShading: true });
  const matWood = new THREE.MeshStandardMaterial({ color: '#8c603d', roughness: 0.9, flatShading: true });
  const matPalmLeaf = new THREE.MeshStandardMaterial({ color: '#5ba852', roughness: 0.85, flatShading: true });
  const matCrystal = new THREE.MeshStandardMaterial({
    color: '#b79cff',
    emissive: '#6e56c9',
    emissiveIntensity: 0.85,
    roughness: 0.28,
    flatShading: true
  });
  const matFrostCrystal = new THREE.MeshStandardMaterial({
    color: '#bfe8ff',
    emissive: '#5db4e8',
    emissiveIntensity: 0.55,
    roughness: 0.25,
    flatShading: true
  });
  const matLava = new THREE.MeshStandardMaterial({
    color: '#ff7d3b',
    emissive: '#ff4f1f',
    emissiveIntensity: 1.35,
    roughness: 0.4,
    flatShading: true
  });
  const matWaterfall = new THREE.MeshStandardMaterial({
    color: '#88e3f2',
    emissive: '#389cb8',
    emissiveIntensity: 0.3,
    roughness: 0.22,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide
  });
  const matFoam = new THREE.MeshBasicMaterial({ color: '#eefcff', transparent: true, opacity: 0.65 });
  disposables.push(
    matRock, matDarkRock, matMoss, matSnow, matWood, matPalmLeaf,
    matCrystal, matFrostCrystal, matLava, matWaterfall, matFoam
  );

  // 1. CASCADE WATERFALLS (-76, 21 -> plunge pool -68, 26)
  const fallGroup = new THREE.Group();
  const fallSheetGeo = new THREE.PlaneGeometry(5.6, 12.8, 5, 10);
  const fallSheet = new THREE.Mesh(fallSheetGeo, matWaterfall);
  fallSheet.position.set(-76.5, 5.2, 22.0);
  fallSheet.rotation.y = 1.08;
  fallSheet.rotation.x = -0.14;
  fallGroup.add(fallSheet);

  const fallSheet2 = new THREE.Mesh(fallSheetGeo, matWaterfall);
  fallSheet2.position.set(-74.0, 4.6, 26.8);
  fallSheet2.scale.set(0.62, 0.86, 1);
  fallSheet2.rotation.y = 1.25;
  fallSheet2.rotation.x = -0.12;
  fallGroup.add(fallSheet2);
  disposables.push(fallSheetGeo);

  // Plunge foam bubbles
  const fallMists = [];
  const mistGeo = new THREE.IcosahedronGeometry(0.65, 0);
  disposables.push(mistGeo);
  for (let i = 0; i < 10; i++) {
    const m = new THREE.Mesh(mistGeo, matFoam);
    m.userData = {
      bx: -73.8 + (i % 5) * 1.1,
      bz: 21.8 + Math.floor(i / 5) * 3.8 + (i % 3) * 0.6,
      phase: i * 0.72
    };
    fallGroup.add(m);
    fallMists.push(m);
  }
  group.add(fallGroup);

  // 2. STARLIGHT CAVES (56, 56) — Sculpted stone arch, cavern dome & glowing amethyst crystals
  const caveGroup = new THREE.Group();
  const caveY = getTerrainHeight(56, 56);
  caveGroup.position.set(56, caveY, 56);
  caveGroup.rotation.y = -2.35;

  const archGeo = new THREE.TorusGeometry(5.6, 1.85, 7, 14, Math.PI);
  const arch1 = new THREE.Mesh(archGeo, matRock);
  arch1.position.set(0, 0.5, 2.2);
  arch1.castShadow = shadows;
  arch1.receiveShadow = true;
  const arch2 = new THREE.Mesh(archGeo, matRock);
  arch2.position.set(0, 0.8, -1.6);
  arch2.scale.set(1.12, 1.08, 1.3);
  const backWall = new THREE.Mesh(new THREE.DodecahedronGeometry(6.2, 1), matDarkRock);
  backWall.position.set(0, 3.0, -6.2);
  backWall.scale.set(1.25, 0.9, 0.85);
  caveGroup.add(arch1, arch2, backWall);
  disposables.push(archGeo);

  const crystalGeo = new THREE.ConeGeometry(0.45, 2.2, 5);
  const caveCrystals = [];
  for (const [cx, cy, cz, sc, rz] of [
    [-3.4, 0.9, 0.8, 0.9, 0.25],
    [3.3, 1.0, 1.1, 1.1, -0.22],
    [-2.1, 1.1, -2.5, 1.25, 0.16],
    [2.4, 0.95, -2.2, 0.95, -0.28],
    [0.2, 1.2, -3.4, 1.35, 0.05]
  ]) {
    const cr = new THREE.Mesh(crystalGeo, matCrystal);
    cr.position.set(cx, cy, cz);
    cr.scale.setScalar(sc);
    cr.rotation.z = rz;
    caveGroup.add(cr);
    caveCrystals.push(cr);
  }
  const caveLight = new THREE.PointLight('#a68aff', 2.2, 18, 1.6);
  caveLight.position.set(0, 3.4, -0.5);
  caveGroup.add(caveLight);
  group.add(caveGroup);
  disposables.push(crystalGeo);

  // 3. SUNBEAM BEACH (South: 4, 96) — Curved palm trees, wooden beach pier & sea shells
  const palmSpots = [
    { x: -16, z: 86, rot: 0.4 },
    { x: -8, z: 91, rot: 1.8 },
    { x: 18, z: 89, rot: -0.9 },
    { x: 26, z: 84, rot: 2.3 },
    { x: -24, z: 80, rot: -1.6 }
  ];
  const palmSegGeo = new THREE.CylinderGeometry(0.2, 0.28, 1.25, 6);
  const palmLeafGeo = new THREE.ConeGeometry(0.55, 2.8, 4);
  palmLeafGeo.scale(1.0, 1.0, 0.26);
  disposables.push(palmSegGeo, palmLeafGeo);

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
      seg.rotation.z = -0.09 * s;
      seg.scale.setScalar(1 - s * 0.08);
      seg.castShadow = shadows;
      palm.add(seg);
      curY += 1.05;
      curX += 0.14 * s;
    }
    const crown = new THREE.Group();
    crown.position.set(curX, curY + 0.15, 0);
    for (let l = 0; l < 6; l++) {
      const leaf = new THREE.Mesh(palmLeafGeo, matPalmLeaf);
      const a = (l / 6) * Math.PI * 2;
      leaf.rotation.y = a;
      leaf.rotation.x = 1.08;
      leaf.position.set(Math.sin(a) * 1.15, -0.15, Math.cos(a) * 1.15);
      crown.add(leaf);
    }
    palm.add(crown);
    group.add(palm);
    colliders.push({ x: ps.x, z: ps.z, r: 0.45 });
  }

  // Beach wooden pier jutting into the swimmable bay
  const pier = new THREE.Group();
  pier.position.set(4, WORLD.waterLevel + 0.55, 102);
  for (let i = 0; i < 12; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 0.65), matWood);
    plank.position.set(0, 0, i * 0.78);
    plank.receiveShadow = true;
    pier.add(plank);
  }
  for (const px of [-1.05, 1.05]) {
    for (const pz of [0.8, 4.4, 8.2]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.6, 6), matWood);
      post.position.set(px, -0.65, pz);
      pier.add(post);
    }
  }
  group.add(pier);

  // 4. WHISPERING FOREST (-54, -40) — Ancient stone arch & glowing giant mushrooms
  const forestY = getTerrainHeight(-54, -40);
  const mushCapMat = new THREE.MeshStandardMaterial({
    color: '#ff9478',
    emissive: '#c9503e',
    emissiveIntensity: 0.25,
    roughness: 0.65,
    flatShading: true
  });
  const mushStemMat = new THREE.MeshStandardMaterial({ color: '#f7eedc', roughness: 0.9 });
  disposables.push(mushCapMat, mushStemMat);

  for (const [mx, mz, sc] of [
    [-48, -36, 1.1],
    [-58, -42, 1.35],
    [-51, -46, 0.9],
    [-61, -33, 1.15],
    [-45, -45, 0.85]
  ]) {
    const my = getTerrainHeight(mx, mz);
    const mGroup = new THREE.Group();
    mGroup.position.set(mx, my, mz);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 1.1, 6), mushStemMat);
    stem.position.y = 0.55;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.82, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), mushCapMat);
    cap.position.y = 0.95;
    cap.castShadow = shadows;
    mGroup.add(stem, cap);
    mGroup.scale.setScalar(sc);
    group.add(mGroup);
  }
  const fArch = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.65, 6, 12, Math.PI), matMoss);
  fArch.position.set(-54, forestY + 0.2, -39);
  fArch.rotation.y = 0.6;
  group.add(fArch);

  // 5. WINDSWEPT CLIFFS (East: 90, -6) — Fluttering storybook wind pennants
  const pennants = [];
  const flagMat = new THREE.MeshStandardMaterial({
    color: '#ff9f59',
    roughness: 0.7,
    side: THREE.DoubleSide
  });
  disposables.push(flagMat);
  for (const [px, pz] of [
    [86, -12],
    [93, -3],
    [85, 4]
  ]) {
    const py = getTerrainHeight(px, pz);
    const poleGroup = new THREE.Group();
    poleGroup.position.set(px, py, pz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 3.8, 6), matWood);
    pole.position.y = 1.9;
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 0.65, 4, 1), flagMat);
    flag.position.set(0.95, 3.45, 0);
    poleGroup.add(pole, flag);
    group.add(poleGroup);
    pennants.push(flag);
  }

  // 6. FROSTCROWN PEAK (North: -8, -94) — Snow pines & Frost Crystal Shrine
  const peakY = getTerrainHeight(-8, -94);
  const shrine = new THREE.Group();
  shrine.position.set(-8, peakY, -94);
  const obelisk = new THREE.Mesh(new THREE.OctahedronGeometry(1.35, 0), matFrostCrystal);
  obelisk.scale.set(0.7, 2.2, 0.7);
  obelisk.position.y = 2.6;
  shrine.add(obelisk);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const shard = new THREE.Mesh(crystalGeo, matFrostCrystal);
    shard.position.set(Math.cos(a) * 3.2, 0.8, Math.sin(a) * 3.2);
    shard.scale.setScalar(0.65);
    shrine.add(shard);
  }
  group.add(shrine);

  // Snow-dusted alpine pines around Frostcrown lower slopes
  const snowPineGeo = new THREE.ConeGeometry(1.5, 3.4, 6);
  const pineGreenMat = new THREE.MeshStandardMaterial({ color: '#427a61', roughness: 0.88, flatShading: true });
  disposables.push(snowPineGeo, pineGreenMat);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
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

  // 7. EMBER VOLCANO (Northeast: 68, -74) — Glowing lava caldera & slow rising steam plumes
  const volcGroup = new THREE.Group();
  const lavaPool = new THREE.Mesh(new THREE.CylinderGeometry(6.6, 5.5, 0.6, 14), matLava);
  lavaPool.position.set(68, 19.6, -74);
  volcGroup.add(lavaPool);

  const volcLight = new THREE.PointLight('#ff7738', 3.4, 34, 1.6);
  volcLight.position.set(68, 23.2, -74);
  volcGroup.add(volcLight);

  const steamPuffs = [];
  const steamGeo = new THREE.IcosahedronGeometry(1.4, 0);
  const steamMat = new THREE.MeshStandardMaterial({
    color: '#ffe8d6',
    transparent: true,
    opacity: 0.42,
    roughness: 1
  });
  disposables.push(steamGeo, steamMat);
  for (let i = 0; i < 8; i++) {
    const sp = new THREE.Mesh(steamGeo, steamMat);
    sp.userData = { phase: i / 8, angle: i * 1.3 };
    volcGroup.add(sp);
    steamPuffs.push(sp);
  }
  group.add(volcGroup);

  // 8. FLOATING SKY ROCKS — Landable levitating sky islands + sun pedestal + glowing wind streams
  const floatingMeshes = [];
  const windRibbonMat = new THREE.MeshBasicMaterial({
    color: '#fff4c2',
    transparent: true,
    opacity: 0.32,
    side: THREE.DoubleSide
  });
  disposables.push(windRibbonMat);

  FLOATING_PLATFORMS.forEach((plat, idx) => {
    const fg = new THREE.Group();
    fg.position.set(plat.x, plat.y, plat.z);

    // Flat mossy walkable top deck
    const topDeck = new THREE.Mesh(new THREE.CylinderGeometry(plat.radius, plat.radius * 0.92, 0.75, 10), matMoss);
    topDeck.position.y = -0.35;
    topDeck.receiveShadow = true;
    // Tapered floating stone underside
    const underside = new THREE.Mesh(new THREE.ConeGeometry(plat.radius * 0.92, plat.thickness, 9), matRock);
    underside.rotation.x = Math.PI;
    underside.position.y = -0.7 - plat.thickness * 0.5;
    underside.castShadow = shadows;
    fg.add(topDeck, underside);

    // Sunlit stone pedestal on main sky island
    if (plat.id === 'sky_main') {
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.0, 0.5, 8), matSnow);
      ped.position.y = 0.25;
      const halo = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.14, 6, 18), windRibbonMat);
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 0.35;
      fg.add(ped, halo);
    }

    // Floating crystal below underside
    const coreGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), matFrostCrystal);
    coreGem.position.y = -plat.thickness - 1.25;
    fg.add(coreGem);

    fg.userData = { baseY: plat.y, phase: idx * 1.4 };
    group.add(fg);
    floatingMeshes.push(fg);
  });

  function update(elapsed) {
    // Animate waterfall shimmer & plunge mist
    matWaterfall.emissiveIntensity = 0.26 + Math.sin(elapsed * 5.0) * 0.08;
    for (const m of fallMists) {
      const u = m.userData;
      const t = (elapsed * 0.65 + u.phase) % 1;
      m.position.set(u.bx + Math.sin(elapsed * 2 + u.phase) * 0.35, WORLD.waterLevel + 0.3 + t * 1.8, u.bz);
      const s = 0.4 + Math.sin(t * Math.PI) * 1.1;
      m.scale.setScalar(s);
    }

    // Cave crystals gentle breath
    matCrystal.emissiveIntensity = 0.72 + Math.sin(elapsed * 2.1) * 0.18;

    // Cliffside pennant flutter
    for (let i = 0; i < pennants.length; i++) {
      pennants[i].rotation.y = Math.sin(elapsed * 4.8 + i) * 0.26;
    }

    // Frost obelisk hover spin
    obelisk.rotation.y = elapsed * 0.6;
    obelisk.position.y = 2.6 + Math.sin(elapsed * 1.8) * 0.22;

    // Volcano lava pulse & rising steam
    matLava.emissiveIntensity = 1.2 + Math.sin(elapsed * 3.2) * 0.24;
    for (const sp of steamPuffs) {
      const t = (elapsed * 0.14 + sp.userData.phase) % 1;
      sp.position.set(
        68 + Math.cos(sp.userData.angle + elapsed * 0.3) * (1.2 + t * 3.5),
        20.5 + t * 13.5,
        -74 + Math.sin(sp.userData.angle + elapsed * 0.3) * (1.2 + t * 3.5)
      );
      sp.scale.setScalar(0.65 + t * 2.3);
    }

    // Gentle levitation bob on Floating Sky Rocks
    for (const fg of floatingMeshes) {
      fg.position.y = fg.userData.baseY + Math.sin(elapsed * 0.85 + fg.userData.phase) * 0.22;
    }
  }

  function dispose() {
    for (const d of disposables) d.dispose();
  }

  return { group, colliders, update, dispose };
}
