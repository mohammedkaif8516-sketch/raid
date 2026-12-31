// @broodisle-phase7
import * as THREE from 'three';

export const CAVE_ORIGIN = { x: 56, y: 3.1, z: 56, yaw: Math.PI / 4 };
export const CAVE_INNER_SHRINE_LOCAL = { x: 0, y: 0.56, z: 22.4 };
export const CAVE_NEST_WORLD = { x: 67.03, z: 72.12 }; // Local (-3.6, 0, 19.2) inside Room 3

const COS_Y = Math.cos(CAVE_ORIGIN.yaw);
const SIN_Y = Math.sin(CAVE_ORIGIN.yaw);

export function caveLocalToWorld(lx, ly, lz, out = new THREE.Vector3()) {
  const wx = CAVE_ORIGIN.x + lx * COS_Y + lz * SIN_Y;
  const wz = CAVE_ORIGIN.z - lx * SIN_Y + lz * COS_Y;
  return out.set(wx, CAVE_ORIGIN.y + ly, wz);
}

export function worldToCaveLocal(wx, wz) {
  const dx = wx - CAVE_ORIGIN.x;
  const dz = wz - CAVE_ORIGIN.z;
  return {
    lx: dx * COS_Y - dz * SIN_Y,
    lz: dx * SIN_Y + dz * COS_Y
  };
}

export function getCaveCameraBounds(wx, wy, wz) {
  if (wy > CAVE_ORIGIN.y + 8.5) return null;
  const { lx, lz } = worldToCaveLocal(wx, wz);
  if (lz < -2.2 || lz > 26.8) return null;
  const halfWidth = lz > 8.5 && lz < 19.5 ? 8.2 : 6.2;
  if (Math.abs(lx) > halfWidth) return null;

  const ceilingRel = lz > 8.5 && lz < 19.5 ? 8.2 : 6.6;
  return {
    inside: true,
    maxDistance: 5.5,
    maxPitch: 0.36,
    maxCamY: CAVE_ORIGIN.y + ceilingRel - 0.65
  };
}

export function createStarlightCave(preset, initialMonolithsLit = [false, false, false]) {
  const group = new THREE.Group();
  group.position.set(CAVE_ORIGIN.x, CAVE_ORIGIN.y, CAVE_ORIGIN.z);
  group.rotation.y = CAVE_ORIGIN.yaw;

  const colliders = [];
  const interactables = [];
  const disposables = [];
  const shadows = preset.shadowsEnabled;

  const addLocalCollider = (lx, lz, r) => {
    const wp = caveLocalToWorld(lx, 0, lz);
    colliders.push({ x: wp.x, z: wp.z, r });
  };

  const matOuterRock = new THREE.MeshStandardMaterial({ color: '#7a7b79', roughness: 0.94, flatShading: true });
  const matInnerWall = new THREE.MeshStandardMaterial({ color: '#535163', roughness: 0.92, flatShading: true });
  const matDeepStone = new THREE.MeshStandardMaterial({ color: '#3f3d4f', roughness: 0.94, flatShading: true });
  const matMoss = new THREE.MeshStandardMaterial({ color: '#5d9e58', roughness: 0.92, flatShading: true });
  const matWood = new THREE.MeshStandardMaterial({ color: '#7a5234', roughness: 0.9, flatShading: true });
  const matIron = new THREE.MeshStandardMaterial({ color: '#3c3b42', roughness: 0.65, metalness: 0.35, flatShading: true });
  const matGold = new THREE.MeshStandardMaterial({ color: '#edb852', roughness: 0.45, metalness: 0.25, flatShading: true });
  const matRuneStone = new THREE.MeshStandardMaterial({ color: '#c4c7d9', roughness: 0.8, flatShading: true });

  const matAmethyst = new THREE.MeshStandardMaterial({
    color: '#b59cff',
    emissive: '#624cb8',
    emissiveIntensity: 0.58,
    roughness: 0.3,
    flatShading: true
  });
  const matMoonQuartz = new THREE.MeshStandardMaterial({
    color: '#9ee4f5',
    emissive: '#3c9ab5',
    emissiveIntensity: 0.52,
    roughness: 0.28,
    flatShading: true
  });
  const matMushroomCap = new THREE.MeshStandardMaterial({
    color: '#8fd9e8',
    emissive: '#418ea8',
    emissiveIntensity: 0.45,
    roughness: 0.55,
    flatShading: true
  });
  const matMushroomStem = new THREE.MeshStandardMaterial({ color: '#e6e4f2', roughness: 0.85, flatShading: true });
  const matTorchFlame = new THREE.MeshStandardMaterial({
    color: '#ffe39e',
    emissive: '#f29f46',
    emissiveIntensity: 0.95,
    roughness: 0.35
  });
  const matPool = new THREE.MeshStandardMaterial({
    color: '#4fc3d9',
    emissive: '#226f8c',
    emissiveIntensity: 0.45,
    roughness: 0.16,
    metalness: 0.12,
    transparent: true,
    opacity: 0.88
  });
  const matCaveFall = new THREE.MeshStandardMaterial({
    color: '#9be9f7',
    emissive: '#429bb5',
    emissiveIntensity: 0.42,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide
  });
  const matRuneGlow = new THREE.MeshBasicMaterial({
    color: '#d8ccff',
    transparent: true,
    opacity: 0.62,
    side: THREE.DoubleSide
  });
  const matVine = new THREE.MeshStandardMaterial({ color: '#4f8c4d', roughness: 0.9, flatShading: true });

  disposables.push(
    matOuterRock, matInnerWall, matDeepStone, matMoss, matWood, matIron, matGold, matRuneStone,
    matAmethyst, matMoonQuartz, matMushroomCap, matMushroomStem, matTorchFlame,
    matPool, matCaveFall, matRuneGlow, matVine
  );

  const geoRock = new THREE.DodecahedronGeometry(1.0, 1);
  const geoSlab = new THREE.BoxGeometry(1, 1, 1);
  const geoCrystal = new THREE.ConeGeometry(0.38, 1.9, 5);
  const geoStalactite = new THREE.ConeGeometry(0.45, 2.2, 6);
  const geoPillar = new THREE.CylinderGeometry(0.28, 0.34, 1.0, 6);
  disposables.push(geoRock, geoSlab, geoCrystal, geoStalactite, geoPillar);

  // =========================================================================
  // 1. ENTRANCE PORTAL, LANTERN BRAZIER & JOURNAL SIGNPOST
  // =========================================================================
  const entranceArch = new THREE.Mesh(new THREE.TorusGeometry(4.8, 1.45, 7, 14, Math.PI), matOuterRock);
  entranceArch.position.set(0, 0.6, -0.4);
  entranceArch.castShadow = shadows;
  entranceArch.receiveShadow = true;
  group.add(entranceArch);

  const browCap = new THREE.Mesh(geoRock, matMoss);
  browCap.position.set(0, 5.7, -0.8);
  browCap.scale.set(5.4, 1.35, 2.4);
  group.add(browCap);

  for (let i = -3; i <= 3; i++) {
    const vineLen = 1.1 + ((Math.abs(i * 7) % 3) * 0.45);
    const vine = new THREE.Mesh(geoPillar, matVine);
    vine.scale.set(0.18, vineLen, 0.18);
    vine.position.set(i * 0.95, 5.15 - Math.abs(i) * 0.28 - vineLen * 0.4, -1.25);
    group.add(vine);
  }

  for (let i = 0; i < 4; i++) {
    const slab = new THREE.Mesh(geoSlab, matRuneStone);
    slab.scale.set(2.8 - (i % 2) * 0.5, 0.14, 1.25);
    slab.position.set((i % 2 === 0 ? -0.2 : 0.2), 0.04, -4.2 + i * 1.45);
    slab.receiveShadow = true;
    group.add(slab);
  }

  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(geoPillar, matWood);
    post.scale.set(0.55, 3.1, 0.55);
    post.position.set(side * 4.2, 1.55, -2.5);
    post.castShadow = shadows;
    const arm = new THREE.Mesh(geoSlab, matWood);
    arm.scale.set(0.9, 0.12, 0.12);
    arm.position.set(side * 3.85, 2.85, -2.5);
    const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), matTorchFlame);
    lantern.position.set(side * 3.45, 2.55, -2.5);
    group.add(post, arm, lantern);
    addLocalCollider(side * 4.4, -2.5, 0.55);
  }

  // Interactive Cave Journal Signpost at entrance (-2.6, -3.2)
  const sign = new THREE.Group();
  sign.position.set(-2.6, 0, -3.2);
  const sPost = new THREE.Mesh(geoPillar, matWood);
  sPost.scale.set(0.32, 1.45, 0.32);
  sPost.position.y = 0.72;
  const sBoard = new THREE.Mesh(geoSlab, matWood);
  sBoard.scale.set(1.15, 0.65, 0.12);
  sBoard.position.y = 1.38;
  sBoard.rotation.y = 0.3;
  sign.add(sPost, sBoard);
  group.add(sign);
  interactables.push({
    id: 'cave_signpost',
    type: 'signpost',
    label: 'Read Starlight Cave Journal',
    message: 'Journal: "Mine humming shards in the Corridor, drink from the Moonpool, check behind the falls, and awaken all 3 Sanctuary Monoliths!"',
    pos: caveLocalToWorld(-2.6, 0.9, -3.2),
    mesh: sign,
    available: true
  });

  // =========================================================================
  // 2. VAULTED CAVERN WALLS, CEILING & OUTER HILLSIDE SHELL
  // =========================================================================
  const caveFloorRun = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 30),
    new THREE.MeshStandardMaterial({ color: '#454354', roughness: 0.95, flatShading: true })
  );
  caveFloorRun.rotation.x = -Math.PI / 2;
  caveFloorRun.position.set(0, 0.01, 12.2);
  caveFloorRun.receiveShadow = true;
  group.add(caveFloorRun);

  const sections = [
    { z: 1.5, halfW: 5.2, roofY: 6.4 },
    { z: 4.8, halfW: 5.1, roofY: 6.6 },
    { z: 8.2, halfW: 5.8, roofY: 7.4 },
    { z: 11.6, halfW: 7.5, roofY: 8.9 },
    { z: 15.2, halfW: 7.8, roofY: 9.2 },
    { z: 18.4, halfW: 6.8, roofY: 8.4 },
    { z: 21.6, halfW: 5.8, roofY: 7.6 },
    { z: 24.4, halfW: 5.0, roofY: 7.0 }
  ];

  sections.forEach((sec, idx) => {
    for (const side of [-1, 1]) {
      const wallLow = new THREE.Mesh(geoRock, idx % 2 === 0 ? matInnerWall : matDeepStone);
      wallLow.position.set(side * (sec.halfW + 1.2), 2.3, sec.z);
      wallLow.scale.set(2.4, 3.2, 2.8);
      wallLow.rotation.y = idx * 0.7 + side;
      wallLow.receiveShadow = true;
      group.add(wallLow);

      const wallHigh = new THREE.Mesh(geoRock, matInnerWall);
      wallHigh.position.set(side * (sec.halfW * 0.88 + 0.7), sec.roofY - 1.4, sec.z);
      wallHigh.scale.set(2.8, 2.7, 2.9);
      wallHigh.rotation.z = side * 0.35;
      group.add(wallHigh);

      const outerMound = new THREE.Mesh(geoRock, idx < 3 ? matOuterRock : matMoss);
      outerMound.position.set(side * (sec.halfW + 3.4), 3.6 + (idx % 2) * 0.8, sec.z);
      outerMound.scale.set(4.0, 4.4, 3.8);
      group.add(outerMound);

      addLocalCollider(side * (sec.halfW + 0.35), sec.z, 1.55);
    }

    const ceiling = new THREE.Mesh(geoRock, matDeepStone);
    ceiling.position.set(0, sec.roofY + 1.4, sec.z);
    ceiling.scale.set(sec.halfW + 2.2, 2.2, 3.2);
    group.add(ceiling);

    const hillCrown = new THREE.Mesh(geoRock, idx % 2 === 0 ? matMoss : matOuterRock);
    hillCrown.position.set(0, sec.roofY + 3.1, sec.z);
    hillCrown.scale.set(sec.halfW + 3.8, 2.1, 3.6);
    hillCrown.castShadow = shadows;
    hillCrown.receiveShadow = true;
    group.add(hillCrown);
  });

  for (const bx of [-3.6, 0, 3.6]) {
    const backRock = new THREE.Mesh(geoRock, matDeepStone);
    backRock.position.set(bx, 3.4, 26.9);
    backRock.scale.set(3.2, 4.6, 2.6);
    group.add(backRock);
    addLocalCollider(bx, 26.4, 1.65);
  }
  const backHill = new THREE.Mesh(geoRock, matOuterRock);
  backHill.position.set(0, 5.2, 29.5);
  backHill.scale.set(8.5, 5.4, 4.2);
  group.add(backHill);

  // =========================================================================
  // 3. ROOM 1: CRYSTAL CORRIDOR — TIMBER RIBS, SCONCES & MINEABLE CRYSTAL VEINS
  // =========================================================================
  const torchFlames = [];
  for (const tz of [2.2, 6.4]) {
    for (const side of [-1, 1]) {
      const timberPost = new THREE.Mesh(geoSlab, matWood);
      timberPost.scale.set(0.32, 4.9, 0.32);
      timberPost.position.set(side * 4.25, 2.45, tz);
      timberPost.rotation.z = side * 0.08;
      group.add(timberPost);

      const bracket = new THREE.Mesh(geoSlab, matIron);
      bracket.scale.set(0.42, 0.09, 0.09);
      bracket.position.set(side * 3.9, 2.55, tz);
      const cup = new THREE.Mesh(geoPillar, matIron);
      cup.scale.set(0.55, 0.24, 0.55);
      cup.position.set(side * 3.7, 2.62, tz);
      const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), matTorchFlame);
      flame.position.set(side * 3.7, 2.86, tz);
      group.add(bracket, cup, flame);
      torchFlames.push(flame);
    }
    const crossBeam = new THREE.Mesh(geoSlab, matWood);
    crossBeam.scale.set(8.4, 0.34, 0.34);
    crossBeam.position.set(0, 4.92, tz);
    group.add(crossBeam);
  }

  for (const [sx, sy, sz, sc] of [
    [-2.4, 6.2, 2.8, 0.85], [2.1, 6.3, 4.6, 1.05], [-1.2, 6.5, 7.2, 0.9],
    [-4.2, 8.6, 11.4, 1.25], [3.8, 8.7, 13.0, 1.15], [0.5, 8.9, 15.8, 1.35],
    [-3.1, 8.4, 17.5, 1.0], [2.6, 7.4, 21.0, 0.95], [-2.5, 7.3, 23.0, 0.9]
  ]) {
    const st = new THREE.Mesh(geoStalactite, matInnerWall);
    st.rotation.x = Math.PI;
    st.position.set(sx, sy - sc * 0.7, sz);
    st.scale.setScalar(sc);
    group.add(st);
  }

  // Mineable Starlight Crystal Veins (shrink when harvested & regrow!)
  const crystalVeins = [
    [-3.8, 1.8, matAmethyst, 0.95, 'Mine Amethyst Shards'],
    [3.8, 4.0, matMoonQuartz, 1.0, 'Mine Moonquartz Shards'],
    [-3.9, 7.2, matMoonQuartz, 1.05, 'Mine Moonquartz Shards'],
    [4.4, 10.0, matAmethyst, 1.1, 'Mine Amethyst Shards'],
    [-5.8, 14.5, matAmethyst, 1.25, 'Mine Starlight Shards']
  ];
  crystalVeins.forEach(([cx, cz, cMat, sc, label], idx) => {
    const holder = new THREE.Group();
    holder.position.set(cx, 0, cz);
    const baseRock = new THREE.Mesh(geoRock, matDeepStone);
    baseRock.scale.set(0.75 * sc, 0.35 * sc, 0.75 * sc);
    baseRock.position.y = 0.16;
    holder.add(baseRock);

    const visual = new THREE.Group();
    for (let k = 0; k < 3; k++) {
      const shard = new THREE.Mesh(geoCrystal, cMat);
      shard.scale.set(sc * (0.75 - k * 0.14), sc * (1.1 - k * 0.22), sc * (0.75 - k * 0.14));
      shard.position.set((k - 1) * 0.32 * sc, 0.85 * sc * (1 - k * 0.18), k % 2 === 0 ? 0.14 : -0.14);
      shard.rotation.z = (k - 1) * 0.26;
      visual.add(shard);
    }
    holder.add(visual);
    group.add(holder);
    addLocalCollider(cx, cz, 0.6 * sc);

    interactables.push({
      id: `cave_crystal_${idx}`,
      type: 'gather',
      itemId: 'starlight_shard',
      qty: 1,
      bonusItemId: 'meadow_stone',
      bonusQty: 1,
      label,
      pos: caveLocalToWorld(cx, 0.8, cz),
      mesh: holder,
      visual,
      available: true,
      respawnTimer: 0,
      respawnDuration: 34,
      popTimer: 0
    });
  });

  // =========================================================================
  // 4. ROOM 2: SUBTERRANEAN MOONPOOL HALL — HEALING SPRING, GLOWCAPS & HIDDEN CHEST
  // =========================================================================
  const poolRim = new THREE.Mesh(new THREE.TorusGeometry(4.25, 0.34, 7, 22), matRuneStone);
  poolRim.rotation.x = Math.PI / 2;
  poolRim.position.set(0, 0.12, 13.6);
  const poolWater = new THREE.Mesh(new THREE.CircleGeometry(4.15, 22), matPool);
  poolWater.rotation.x = -Math.PI / 2;
  poolWater.position.set(0, 0.09, 13.6);
  group.add(poolRim, poolWater);

  // Interactive Moonpool Healing Spring
  interactables.push({
    id: 'cave_moonpool',
    type: 'moonpool',
    label: 'Drink from Moonpool (Heal All Dragons)',
    pos: caveLocalToWorld(0, 0.4, 13.6),
    range: 4.9,
    mesh: poolRim,
    available: true
  });

  for (const [px, pz, sc] of [[-0.35, 10.4, 1.05], [0.45, 12.2, 1.15], [-0.3, 14.2, 1.1], [0.25, 16.0, 1.05]]) {
    const step = new THREE.Mesh(new THREE.CylinderGeometry(0.85 * sc, 0.95 * sc, 0.2, 8), matRuneStone);
    step.position.set(px, 0.11, pz);
    step.receiveShadow = true;
    group.add(step);
  }

  const caveFall = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 7.6, 3, 8), matCaveFall);
  caveFall.position.set(5.9, 3.8, 13.8);
  caveFall.rotation.y = -Math.PI / 2;
  caveFall.rotation.z = 0.08;
  group.add(caveFall);

  const fallRipples = [];
  for (let i = 0; i < 3; i++) {
    const rip = new THREE.Mesh(
      new THREE.RingGeometry(0.35, 0.55, 14),
      new THREE.MeshBasicMaterial({ color: '#d6f8ff', transparent: true, opacity: 0.45, side: THREE.DoubleSide })
    );
    rip.rotation.x = -Math.PI / 2;
    rip.position.set(4.1, 0.11, 13.8);
    rip.userData = { phase: i / 3 };
    group.add(rip);
    fallRipples.push(rip);
  }

  // Hidden Explorer Treasure Chest tucked beside the interior cave waterfall (5.1, 0, 15.8)
  const chestGroup = new THREE.Group();
  chestGroup.position.set(5.1, 0, 15.8);
  chestGroup.rotation.y = -1.2;
  const chestBox = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.62, 0.72), matWood);
  chestBox.position.y = 0.31;
  const chestLid = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 0.76), matGold);
  chestLid.position.y = 0.68;
  chestGroup.add(chestBox, chestLid);
  group.add(chestGroup);

  interactables.push({
    id: 'cave_waterfall_chest',
    type: 'chest',
    label: 'Open Hidden Cave Chest',
    rewards: [
      { itemId: 'starlight_shard', qty: 2 },
      { itemId: 'warm_ember', qty: 1 },
      { itemId: 'honey_apple', qty: 2 }
    ],
    pos: caveLocalToWorld(5.1, 0.5, 15.8),
    mesh: chestGroup,
    visual: chestLid,
    available: true,
    respawnTimer: 0,
    respawnDuration: 150,
    popTimer: 0
  });

  // Harvestable Bioluminescent Moonshroom Clusters around the Moonpool
  const mushGeoCap = new THREE.SphereGeometry(0.62, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.56);
  disposables.push(mushGeoCap);
  const caveMushrooms = [
    [-4.9, 10.9, 1.08],
    [-5.5, 15.8, 1.15],
    [4.6, 11.4, 0.92],
    [4.8, 17.5, 1.02]
  ];
  caveMushrooms.forEach(([mx, mz, sc], idx) => {
    const mg = new THREE.Group();
    mg.position.set(mx, 0, mz);
    const visual = new THREE.Group();
    const stem = new THREE.Mesh(geoPillar, matMushroomStem);
    stem.scale.set(0.42, 1.0, 0.42);
    stem.position.y = 0.5;
    const cap = new THREE.Mesh(mushGeoCap, matMushroomCap);
    cap.position.y = 0.88;
    visual.add(stem, cap);
    mg.add(visual);
    mg.scale.setScalar(sc);
    group.add(mg);

    interactables.push({
      id: `cave_mush_${idx}`,
      type: 'gather',
      itemId: 'moonshroom',
      qty: 2,
      label: 'Harvest Moonshrooms',
      pos: caveLocalToWorld(mx, 0.65, mz),
      mesh: mg,
      visual,
      available: true,
      respawnTimer: 0,
      respawnDuration: 26,
      popTimer: 0
    });
  });

  // =========================================================================
  // 5. ROOM 3: INNER STARLIGHT SANCTUARY — 3 INTERACTIVE RUNE MONOLITHS
  // =========================================================================
  const dais1 = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 0.28, 12), matRuneStone);
  dais1.position.set(0, 0.14, CAVE_INNER_SHRINE_LOCAL.z);
  dais1.receiveShadow = true;
  const dais2 = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.45, 0.26, 12), matRuneStone);
  dais2.position.set(0, 0.4, CAVE_INNER_SHRINE_LOCAL.z);
  dais2.receiveShadow = true;
  const runeDisc = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.88, 24), matRuneGlow);
  runeDisc.rotation.x = -Math.PI / 2;
  runeDisc.position.set(0, 0.55, CAVE_INNER_SHRINE_LOCAL.z);
  group.add(dais1, dais2, runeDisc);

  const monolithVisuals = [];
  const monolithSpecs = [
    { idx: 0, name: 'Dawn Rune Monolith', px: -3.1, pz: 23.6, h: 4.4, rotY: 0.45 },
    { idx: 1, name: 'Starlight Zenith Monolith', px: 0, pz: 24.9, h: 5.2, rotY: 0 },
    { idx: 2, name: 'Dusk Rune Monolith', px: 3.1, pz: 23.6, h: 4.4, rotY: -0.45 }
  ];

  for (const ms of monolithSpecs) {
    const isLit = Boolean(initialMonolithsLit[ms.idx]);
    const mono = new THREE.Mesh(geoSlab, matRuneStone);
    mono.scale.set(0.95, ms.h, 0.58);
    mono.position.set(ms.px, ms.h * 0.5, ms.pz);
    mono.rotation.y = ms.rotY;

    const stripMat = new THREE.MeshStandardMaterial({
      color: isLit ? '#ffe680' : '#7a6ca8',
      emissive: isLit ? '#f5b841' : '#3a2d6b',
      emissiveIntensity: isLit ? 1.05 : 0.22,
      roughness: 0.3
    });
    disposables.push(stripMat);

    const runeStrip = new THREE.Mesh(geoSlab, stripMat);
    runeStrip.scale.set(0.2, ms.h * 0.62, 0.64);
    runeStrip.position.set(ms.px, ms.h * 0.52, ms.pz);
    runeStrip.rotation.y = ms.rotY;
    group.add(mono, runeStrip);
    addLocalCollider(ms.px, ms.pz, 0.62);

    const entry = {
      id: `cave_monolith_${ms.idx}`,
      type: 'monolith',
      monolithIdx: ms.idx,
      label: isLit ? `${ms.name} (Awakened)` : `Awaken ${ms.name}`,
      pos: caveLocalToWorld(ms.px, 1.0, ms.pz - 0.8),
      range: 3.8,
      mesh: mono,
      stripMat,
      lit: isLit,
      available: !isLit
    };
    monolithVisuals.push(entry);
    interactables.push(entry);
  }

  const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.06, 6, 24), matRuneGlow);
  ringOuter.position.set(0, 3.6, CAVE_INNER_SHRINE_LOCAL.z);
  const ringInner = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.055, 6, 20), matMoonQuartz);
  ringInner.position.set(0, 3.6, CAVE_INNER_SHRINE_LOCAL.z);
  group.add(ringOuter, ringInner);

  const lightCorridor = new THREE.PointLight('#ffbe78', 1.65, 16, 1.7);
  lightCorridor.position.set(0, 3.8, 4.2);
  const lightPool = new THREE.PointLight('#78d7f0', 2.0, 22, 1.6);
  lightPool.position.set(0, 4.8, 13.6);
  const lightSanctuary = new THREE.PointLight('#b49aff', 2.1, 20, 1.6);
  lightSanctuary.position.set(0, 4.4, CAVE_INNER_SHRINE_LOCAL.z);
  group.add(lightCorridor, lightPool, lightSanctuary);

  const moteCount = preset.id === 'low' ? 18 : 34;
  const motes = [];
  const moteGeo = new THREE.OctahedronGeometry(0.065, 0);
  const moteMat = new THREE.MeshBasicMaterial({ color: '#e6dcff', transparent: true, opacity: 0.65 });
  disposables.push(moteGeo, moteMat);
  for (let i = 0; i < moteCount; i++) {
    const m = new THREE.Mesh(moteGeo, moteMat);
    m.userData = {
      bx: ((i * 37) % 100 / 100 - 0.5) * 9.5,
      by: 1.0 + ((i * 53) % 100 / 100) * 5.2,
      bz: 1.5 + ((i * 71) % 100 / 100) * 23.0,
      phase: i * 0.9
    };
    group.add(m);
    motes.push(m);
  }

  function setMonolithLit(idx, lit) {
    const entry = monolithVisuals[idx];
    if (!entry) return;
    entry.lit = lit;
    entry.available = !lit;
    entry.stripMat.color.set(lit ? '#ffe680' : '#7a6ca8');
    entry.stripMat.emissive.set(lit ? '#f5b841' : '#3a2d6b');
    entry.stripMat.emissiveIntensity = lit ? 1.05 : 0.22;
  }

  function harvestNode(node) {
    if (!node.available) return false;
    node.available = false;
    node.respawnTimer = node.respawnDuration || 30;
    node.popTimer = 0.28;
    if (node.visual) node.visual.visible = false;
    return true;
  }

  function update(elapsed, dt = 0.016) {
    for (let i = 0; i < torchFlames.length; i++) {
      const f = torchFlames[i];
      f.scale.setScalar(0.9 + Math.sin(elapsed * 8.2 + i * 1.3) * 0.14);
      f.rotation.y = elapsed * 2.4;
    }

    matAmethyst.emissiveIntensity = 0.48 + Math.sin(elapsed * 1.8) * 0.12;
    matMoonQuartz.emissiveIntensity = 0.45 + Math.cos(elapsed * 1.6) * 0.1;
    matCaveFall.emissiveIntensity = 0.36 + Math.sin(elapsed * 4.5) * 0.08;

    for (const rip of fallRipples) {
      const t = (elapsed * 0.55 + rip.userData.phase) % 1;
      rip.scale.setScalar(0.5 + t * 2.6);
      rip.material.opacity = (1 - t) * 0.48;
    }

    const litCount = monolithVisuals.filter((m) => m.lit).length;
    const ringSpd = 0.42 + litCount * 0.32;
    ringOuter.rotation.x = Math.PI * 0.35 + Math.sin(elapsed * 0.6) * 0.15;
    ringOuter.rotation.y = elapsed * ringSpd;
    ringInner.rotation.x = Math.PI * 0.55;
    ringInner.rotation.z = -elapsed * (ringSpd * 1.45);
    lightSanctuary.intensity = 1.9 + litCount * 0.35;

    for (const m of motes) {
      const u = m.userData;
      m.position.set(
        u.bx + Math.sin(elapsed * 0.65 + u.phase) * 0.45,
        u.by + Math.sin(elapsed * 0.9 + u.phase) * 0.35,
        u.bz + Math.cos(elapsed * 0.55 + u.phase) * 0.4
      );
      m.rotation.y = elapsed * 1.5;
    }

    // Regrow mined crystals, glowcaps & hidden chest
    for (const node of interactables) {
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

  return { group, colliders, interactables, setMonolithLit, harvestNode, update, dispose };
}
