// @broodisle-phase5b
import * as THREE from 'three';

// Deep 30-meter multi-room Starlight Cave oriented southeast (+45 deg) from (56, 3.1, 56).
// Local +Z leads deeper into the hillside; local -Z faces Home Village.
export const CAVE_ORIGIN = { x: 56, y: 3.1, z: 56, yaw: Math.PI / 4 };
export const CAVE_INNER_SHRINE_LOCAL = { x: 0, y: 0.56, z: 22.4 };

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

// Used by PlayerController to smoothly pull in the camera & respect the vaulted cave ceiling
export function getCaveCameraBounds(wx, wy, wz) {
  if (wy > CAVE_ORIGIN.y + 8.5) return null;
  const { lx, lz } = worldToCaveLocal(wx, wz);
  if (lz < -2.2 || lz > 26.8) return null;
  const halfWidth = lz > 8.5 && lz < 19.5 ? 8.2 : 6.2;
  if (Math.abs(lx) > halfWidth) return null;

  // Higher ceiling in Moonpool Hall (z 9..19), slightly lower in Corridor & Sanctuary
  const ceilingRel = lz > 8.5 && lz < 19.5 ? 8.2 : 6.6;
  return {
    inside: true,
    maxDistance: 5.5,
    maxPitch: 0.36,
    maxCamY: CAVE_ORIGIN.y + ceilingRel - 0.65
  };
}

export function createStarlightCave(preset) {
  const group = new THREE.Group();
  group.position.set(CAVE_ORIGIN.x, CAVE_ORIGIN.y, CAVE_ORIGIN.z);
  group.rotation.y = CAVE_ORIGIN.yaw;

  const colliders = [];
  const disposables = [];
  const shadows = preset.shadowsEnabled;

  const addLocalCollider = (lx, lz, r) => {
    const wp = caveLocalToWorld(lx, 0, lz);
    colliders.push({ x: wp.x, z: wp.z, r });
  };

  // Soft, storybook low-poly cavern palette (eye-friendly gentle glow)
  const matOuterRock = new THREE.MeshStandardMaterial({ color: '#7a7b79', roughness: 0.94, flatShading: true });
  const matInnerWall = new THREE.MeshStandardMaterial({ color: '#535163', roughness: 0.92, flatShading: true });
  const matDeepStone = new THREE.MeshStandardMaterial({ color: '#3f3d4f', roughness: 0.94, flatShading: true });
  const matMoss = new THREE.MeshStandardMaterial({ color: '#5d9e58', roughness: 0.92, flatShading: true });
  const matWood = new THREE.MeshStandardMaterial({ color: '#7a5234', roughness: 0.9, flatShading: true });
  const matIron = new THREE.MeshStandardMaterial({ color: '#3c3b42', roughness: 0.65, metalness: 0.35, flatShading: true });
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
    matOuterRock, matInnerWall, matDeepStone, matMoss, matWood, matIron, matRuneStone,
    matAmethyst, matMoonQuartz, matMushroomCap, matMushroomStem, matTorchFlame,
    matPool, matCaveFall, matRuneGlow, matVine
  );

  // Reusable primitive geometries
  const geoRock = new THREE.DodecahedronGeometry(1.0, 1);
  const geoSlab = new THREE.BoxGeometry(1, 1, 1);
  const geoCrystal = new THREE.ConeGeometry(0.38, 1.9, 5);
  const geoStalactite = new THREE.ConeGeometry(0.45, 2.2, 6);
  const geoPillar = new THREE.CylinderGeometry(0.28, 0.34, 1.0, 6);
  disposables.push(geoRock, geoSlab, geoCrystal, geoStalactite, geoPillar);

  // =========================================================================
  // 1. ENTRANCE PORTAL & EXPLORER PORCH (z = -5 .. 0)
  // =========================================================================
  const entranceArch = new THREE.Mesh(new THREE.TorusGeometry(4.8, 1.45, 7, 14, Math.PI), matOuterRock);
  entranceArch.position.set(0, 0.6, -0.4);
  entranceArch.castShadow = shadows;
  entranceArch.receiveShadow = true;
  group.add(entranceArch);

  // Mossy brow cap & hanging vines draping across the cave mouth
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

  // Carved stone entrance threshold paving stones
  for (let i = 0; i < 4; i++) {
    const slab = new THREE.Mesh(geoSlab, matRuneStone);
    slab.scale.set(2.8 - (i % 2) * 0.5, 0.14, 1.25);
    slab.position.set((i % 2 === 0 ? -0.2 : 0.2), 0.04, -4.2 + i * 1.45);
    slab.receiveShadow = true;
    group.add(slab);
  }

  // Entrance timber signpost & twin glowing hanging lanterns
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

  // =========================================================================
  // 2. CONTINUOUS VAULTED CAVERN WALLS, CEILING RIBS & OUTER HILLSIDE SHELL
  // =========================================================================
  const caveFloorRun = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 30),
    new THREE.MeshStandardMaterial({ color: '#454354', roughness: 0.95, flatShading: true })
  );
  caveFloorRun.rotation.x = -Math.PI / 2;
  caveFloorRun.position.set(0, 0.01, 12.2);
  caveFloorRun.receiveShadow = true;
  group.add(caveFloorRun);

  // Side wall rock columns + ceiling rock vaults along the full 26m depth
  const sections = [
    { z: 1.5, halfW: 5.2, roofY: 6.4 },
    { z: 4.8, halfW: 5.1, roofY: 6.6 },
    { z: 8.2, halfW: 5.8, roofY: 7.4 },
    // Wide Moonpool Chamber
    { z: 11.6, halfW: 7.5, roofY: 8.9 },
    { z: 15.2, halfW: 7.8, roofY: 9.2 },
    { z: 18.4, halfW: 6.8, roofY: 8.4 },
    // Inner Starlight Sanctuary Alcove
    { z: 21.6, halfW: 5.8, roofY: 7.6 },
    { z: 24.4, halfW: 5.0, roofY: 7.0 }
  ];

  sections.forEach((sec, idx) => {
    for (const side of [-1, 1]) {
      // Lower sculpted inner wall boulder
      const wallLow = new THREE.Mesh(geoRock, idx % 2 === 0 ? matInnerWall : matDeepStone);
      wallLow.position.set(side * (sec.halfW + 1.2), 2.3, sec.z);
      wallLow.scale.set(2.4, 3.2, 2.8);
      wallLow.rotation.y = idx * 0.7 + side;
      wallLow.receiveShadow = true;
      group.add(wallLow);

      // Upper overhanging rock shoulder curving toward roof
      const wallHigh = new THREE.Mesh(geoRock, matInnerWall);
      wallHigh.position.set(side * (sec.halfW * 0.88 + 0.7), sec.roofY - 1.4, sec.z);
      wallHigh.scale.set(2.8, 2.7, 2.9);
      wallHigh.rotation.z = side * 0.35;
      group.add(wallHigh);

      // Outer mountainside casing so cave looks like a real rocky hill from outside & air
      const outerMound = new THREE.Mesh(geoRock, idx < 3 ? matOuterRock : matMoss);
      outerMound.position.set(side * (sec.halfW + 3.4), 3.6 + (idx % 2) * 0.8, sec.z);
      outerMound.scale.set(4.0, 4.4, 3.8);
      group.add(outerMound);

      // Wall collider keeps player & dragons neatly inside the cavern corridor
      addLocalCollider(side * (sec.halfW + 0.35), sec.z, 1.55);
    }

    // Vaulted rock ceiling slab + exterior grassy hilltop crown above it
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

  // Back sanctuary sealed cavern wall (z = 26.8)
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
  // 3. ROOM 1: CRYSTAL CORRIDOR — TIMBER RIBS, WALL SCONCES & STALACTITES
  // =========================================================================
  const torchFlames = [];
  for (const tz of [2.2, 6.4]) {
    // Timber support arch beams framing the tunnel
    for (const side of [-1, 1]) {
      const timberPost = new THREE.Mesh(geoSlab, matWood);
      timberPost.scale.set(0.32, 4.9, 0.32);
      timberPost.position.set(side * 4.25, 2.45, tz);
      timberPost.rotation.z = side * 0.08;
      group.add(timberPost);

      // Iron wall sconce + warm flame contrasting cool cave crystals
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

  // Hanging ceiling stalactites & rising floor stalagmites
  const stalactiteSpots = [
    [-2.4, 6.2, 2.8, 0.85], [2.1, 6.3, 4.6, 1.05], [-1.2, 6.5, 7.2, 0.9],
    [-4.2, 8.6, 11.4, 1.25], [3.8, 8.7, 13.0, 1.15], [0.5, 8.9, 15.8, 1.35],
    [-3.1, 8.4, 17.5, 1.0], [2.6, 7.4, 21.0, 0.95], [-2.5, 7.3, 23.0, 0.9]
  ];
  for (const [sx, sy, sz, sc] of stalactiteSpots) {
    const st = new THREE.Mesh(geoStalactite, matInnerWall);
    st.rotation.x = Math.PI;
    st.position.set(sx, sy - sc * 0.7, sz);
    st.scale.setScalar(sc);
    group.add(st);
  }

  const stalagmiteSpots = [
    [-4.1, 3.8, 0.75], [4.0, 5.2, 0.85], [-6.1, 12.2, 1.0], [6.2, 17.2, 0.95]
  ];
  for (const [sx, sz, sc] of stalagmiteSpots) {
    const sm = new THREE.Mesh(geoStalactite, matDeepStone);
    sm.position.set(sx, sc * 0.8, sz);
    sm.scale.set(sc * 1.1, sc, sc * 1.1);
    group.add(sm);
    addLocalCollider(sx, sz, 0.55 * sc);
  }

  // =========================================================================
  // 4. ROOM 2: SUBTERRANEAN MOONPOOL HALL (z = 9 .. 19)
  // =========================================================================
  // Glowing subterranean moonpool basin with smooth rim & walkable stepping stones
  const poolRim = new THREE.Mesh(new THREE.TorusGeometry(4.35, 0.34, 7, 22), matRuneStone);
  poolRim.rotation.x = Math.PI / 2;
  poolRim.position.set(0, 0.12, 14.0);
  const poolWater = new THREE.Mesh(new THREE.CircleGeometry(4.25, 22), matPool);
  poolWater.rotation.x = -Math.PI / 2;
  poolWater.position.set(0, 0.09, 14.0);
  group.add(poolRim, poolWater);

  // Carved stepping stones across the glowing pool
  const steppingStones = [
    [-0.35, 10.7, 1.05],
    [0.45, 12.6, 1.15],
    [-0.3, 14.6, 1.1],
    [0.25, 16.5, 1.05]
  ];
  for (const [px, pz, sc] of steppingStones) {
    const step = new THREE.Mesh(new THREE.CylinderGeometry(0.85 * sc, 0.95 * sc, 0.2, 8), matRuneStone);
    step.position.set(px, 0.11, pz);
    step.receiveShadow = true;
    group.add(step);
  }

  // Luminous subterranean cave waterfall trickling down the right cavern wall into the moonpool
  const caveFall = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 7.6, 3, 8), matCaveFall);
  caveFall.position.set(5.9, 3.8, 14.1);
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
    rip.position.set(4.1, 0.11, 14.1);
    rip.userData = { phase: i / 3 };
    group.add(rip);
    fallRipples.push(rip);
  }

  // Giant bioluminescent cave mushrooms framing the moonpool shore
  const mushGeoCap = new THREE.SphereGeometry(0.68, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.56);
  disposables.push(mushGeoCap);
  const caveMushrooms = [
    [-5.2, 11.2, 1.15], [-5.8, 13.4, 0.82], [-5.4, 16.4, 1.25],
    [5.0, 10.6, 0.9], [5.2, 17.5, 1.05], [-3.8, 7.5, 0.72]
  ];
  for (const [mx, mz, sc] of caveMushrooms) {
    const mg = new THREE.Group();
    mg.position.set(mx, 0, mz);
    const stem = new THREE.Mesh(geoPillar, matMushroomStem);
    stem.scale.set(0.45, 1.05, 0.45);
    stem.position.y = 0.52;
    const cap = new THREE.Mesh(mushGeoCap, matMushroomCap);
    cap.position.y = 0.92;
    mg.add(stem, cap);
    mg.scale.setScalar(sc);
    group.add(mg);
  }

  // =========================================================================
  // 5. ROOM 3: INNER STARLIGHT SANCTUARY ALCOVE (z = 19 .. 26)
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

  // Three ancient carved starlight monoliths standing behind the sanctuary dais
  for (const [px, pz, h, rotY] of [
    [-3.1, 23.6, 4.4, 0.45],
    [0, 24.9, 5.2, 0],
    [3.1, 23.6, 4.4, -0.45]
  ]) {
    const mono = new THREE.Mesh(geoSlab, matRuneStone);
    mono.scale.set(0.95, h, 0.58);
    mono.position.set(px, h * 0.5, pz);
    mono.rotation.y = rotY;
    const runeStrip = new THREE.Mesh(geoSlab, matAmethyst);
    runeStrip.scale.set(0.18, h * 0.62, 0.64);
    runeStrip.position.set(px, h * 0.52, pz);
    runeStrip.rotation.y = rotY;
    group.add(mono, runeStrip);
    addLocalCollider(px, pz, 0.62);
  }

  // Slowly rotating starlight halo rings suspended above the inner dais
  const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.06, 6, 24), matRuneGlow);
  ringOuter.position.set(0, 3.6, CAVE_INNER_SHRINE_LOCAL.z);
  const ringInner = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.055, 6, 20), matMoonQuartz);
  ringInner.position.set(0, 3.6, CAVE_INNER_SHRINE_LOCAL.z);
  group.add(ringOuter, ringInner);

  // Rich clustered amethyst & moonquartz crystal formations throughout all 3 rooms
  const crystalClusters = [
    [-4.3, 1.4, matAmethyst, 0.95], [4.2, 3.4, matMoonQuartz, 1.0],
    [-4.4, 6.9, matMoonQuartz, 1.05], [4.4, 8.6, matAmethyst, 1.1],
    [-6.2, 14.5, matAmethyst, 1.35], [5.8, 12.0, matMoonQuartz, 1.15],
    [-4.4, 20.6, matAmethyst, 1.25], [4.4, 20.6, matAmethyst, 1.25],
    [-2.5, 24.4, matMoonQuartz, 1.1], [2.5, 24.4, matMoonQuartz, 1.1]
  ];
  for (const [cx, cz, cMat, sc] of crystalClusters) {
    const cg = new THREE.Group();
    cg.position.set(cx, 0, cz);
    for (let k = 0; k < 3; k++) {
      const shard = new THREE.Mesh(geoCrystal, cMat);
      shard.scale.set(sc * (0.75 - k * 0.14), sc * (1.1 - k * 0.22), sc * (0.75 - k * 0.14));
      shard.position.set((k - 1) * 0.34 * sc, 0.85 * sc * (1 - k * 0.18), (k % 2 === 0 ? 0.15 : -0.15));
      shard.rotation.z = (k - 1) * 0.26;
      shard.rotation.x = (k === 1 ? 0.12 : -0.14);
      cg.add(shard);
    }
    group.add(cg);
    addLocalCollider(cx, cz, 0.65 * sc);
  }

  // Three gentle atmospheric interior lights (warm corridor, cool moonpool, soft violet sanctuary)
  const lightCorridor = new THREE.PointLight('#ffbe78', 1.65, 16, 1.7);
  lightCorridor.position.set(0, 3.8, 4.2);
  const lightPool = new THREE.PointLight('#78d7f0', 2.0, 22, 1.6);
  lightPool.position.set(0, 4.8, 14.0);
  const lightSanctuary = new THREE.PointLight('#b49aff', 2.1, 20, 1.6);
  lightSanctuary.position.set(0, 4.4, CAVE_INNER_SHRINE_LOCAL.z);
  group.add(lightCorridor, lightPool, lightSanctuary);

  // Softly drifting subterranean starlight motes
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

  function update(elapsed) {
    // Gentle torch flicker
    for (let i = 0; i < torchFlames.length; i++) {
      const f = torchFlames[i];
      f.scale.setScalar(0.9 + Math.sin(elapsed * 8.2 + i * 1.3) * 0.14);
      f.rotation.y = elapsed * 2.4;
    }

    // Soft crystal & rune breathing
    matAmethyst.emissiveIntensity = 0.48 + Math.sin(elapsed * 1.8) * 0.12;
    matMoonQuartz.emissiveIntensity = 0.45 + Math.cos(elapsed * 1.6) * 0.1;
    matCaveFall.emissiveIntensity = 0.36 + Math.sin(elapsed * 4.5) * 0.08;

    // Moonpool waterfall expanding ripples
    for (const rip of fallRipples) {
      const t = (elapsed * 0.55 + rip.userData.phase) % 1;
      rip.scale.setScalar(0.5 + t * 2.6);
      rip.material.opacity = (1 - t) * 0.48;
    }

    // Rotating starlight sanctuary rings
    ringOuter.rotation.x = Math.PI * 0.35 + Math.sin(elapsed * 0.6) * 0.15;
    ringOuter.rotation.y = elapsed * 0.42;
    ringInner.rotation.x = Math.PI * 0.55;
    ringInner.rotation.z = -elapsed * 0.68;

    // Floating subterranean starlight dust
    for (const m of motes) {
      const u = m.userData;
      m.position.set(
        u.bx + Math.sin(elapsed * 0.65 + u.phase) * 0.45,
        u.by + Math.sin(elapsed * 0.9 + u.phase) * 0.35,
        u.bz + Math.cos(elapsed * 0.55 + u.phase) * 0.4
      );
      m.rotation.y = elapsed * 1.5;
    }
  }

  function dispose() {
    for (const d of disposables) d.dispose();
  }

  return { group, colliders, update, dispose };
}
