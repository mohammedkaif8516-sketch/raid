// @fix-zfight-marsh
// @broodisle-phase12-overhaul
import * as THREE from 'three';

export const MARSH_CENTER = { x: -132, z: -24, radius: 38 };
export const GARDEN_GROW_SECONDS = 45;

export const GARDEN_CROPS = [
  {
    id: 'honey_apple',
    name: 'Honey Apple',
    icon: '🍎',
    color: '#f2795c',
    yieldQty: 2,
    source: 'Forage in Sunlit Meadow / Home Village, or trade at Lumina Apothecary'
  },
  {
    id: 'frostberry',
    name: 'Frostberry',
    icon: '🫐',
    color: '#78d4f5',
    yieldQty: 2,
    source: 'Forage on Frostpeak Ridge, or trade at Tidewater Market (Waterfall Cave)'
  },
  {
    id: 'moonshroom',
    name: 'Moonshroom',
    icon: '🍄',
    color: '#b794f6',
    yieldQty: 2,
    source: 'Pick glowing mushrooms inside Starlight Cave / Moonpool Hall'
  },
  {
    id: 'star_fruit',
    name: 'Starlight Fruit',
    icon: '🌟',
    color: '#ffe078',
    yieldQty: 2,
    source: 'Find in Treasure Chests, Elemental Barriers, or Starlight Cave'
  }
];

const PLOT_OFFSETS = [
  { id: 'plot_1', dx: -4.2, dz: -2.6 },
  { id: 'plot_2', dx: 0.0, dz: -2.6 },
  { id: 'plot_3', dx: 4.2, dz: -2.6 },
  { id: 'plot_4', dx: -4.2, dz: 2.6 },
  { id: 'plot_5', dx: 0.0, dz: 2.6 },
  { id: 'plot_6', dx: 4.2, dz: 2.6 }
];

export function createSporeglowMarsh(preset) {
  const group = new THREE.Group();
  group.position.set(MARSH_CENTER.x, 2.2, MARSH_CENTER.z);

  const colliders = [];
  const interactables = [];
  const disposables = [];
  const fireflies = [];
  const spores = [];
  const shadows = preset.shadowsEnabled;

  const addLocalCollider = (dx, dz, r) => {
    colliders.push({ x: MARSH_CENTER.x + dx, z: MARSH_CENTER.z + dz, r });
  };

  // Balanced bioluminescent storybook marsh palette (soft, non-blinding glow)
  const matMoss = new THREE.MeshStandardMaterial({ color: '#396b50', roughness: 0.92, flatShading: true });
  const matMossDark = new THREE.MeshStandardMaterial({ color: '#2b523e', roughness: 0.94, flatShading: true });
  const matPool = new THREE.MeshStandardMaterial({
    color: '#2c8291',
    emissive: '#134957',
    emissiveIntensity: 0.36,
    roughness: 0.18,
    transparent: true,
    opacity: 0.88
  , polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const matStem = new THREE.MeshStandardMaterial({ color: '#e6def0', roughness: 0.86, flatShading: true });
  const matGills = new THREE.MeshStandardMaterial({
    color: '#a8f0e8',
    emissive: '#389e98',
    emissiveIntensity: 0.42,
    roughness: 0.6,
    flatShading: true
  });
  const matCapTeal = new THREE.MeshStandardMaterial({
    color: '#3bb5a6',
    emissive: '#1b6963',
    emissiveIntensity: 0.3,
    roughness: 0.5,
    flatShading: true
  });
  const matCapViolet = new THREE.MeshStandardMaterial({
    color: '#8c68d6',
    emissive: '#4b2f8c',
    emissiveIntensity: 0.32,
    roughness: 0.5,
    flatShading: true
  });
  const matSpot = new THREE.MeshStandardMaterial({
    color: '#d8fdff',
    emissive: '#7be8f5',
    emissiveIntensity: 0.55,
    roughness: 0.28
  });
  const matLily = new THREE.MeshStandardMaterial({ color: '#4da361', roughness: 0.85, flatShading: true });
  const matLotus = new THREE.MeshStandardMaterial({
    color: '#ffd1e3',
    emissive: '#b85c84',
    emissiveIntensity: 0.25,
    roughness: 0.65,
    flatShading: true
  });
  const matStone = new THREE.MeshStandardMaterial({ color: '#6b7573', roughness: 0.92, flatShading: true });
  const matStoneLight = new THREE.MeshStandardMaterial({ color: '#8a9491', roughness: 0.88, flatShading: true });
  const matSoil = new THREE.MeshStandardMaterial({ color: '#4d382b', roughness: 0.96, flatShading: true });
  const matWood = new THREE.MeshStandardMaterial({ color: '#6b4933', roughness: 0.9, flatShading: true });
  const matWoodLight = new THREE.MeshStandardMaterial({ color: '#8f6548', roughness: 0.88, flatShading: true });
  const matLantern = new THREE.MeshStandardMaterial({
    color: '#d9ffe6',
    emissive: '#6be6a8',
    emissiveIntensity: 0.85,
    roughness: 0.25
  });
  const matFirefly = new THREE.MeshBasicMaterial({ color: '#ccffa3' });
  const matSpore = new THREE.MeshBasicMaterial({ color: '#c4b5fd', transparent: true, opacity: 0.65 });

  disposables.push(
    matMoss, matMossDark, matPool, matStem, matGills, matCapTeal, matCapViolet,
    matSpot, matLily, matLotus, matStone, matStoneLight, matSoil, matWood,
    matWoodLight, matLantern, matFirefly, matSpore
  );

  // =========================================================================
  // 1. MARSH PLATEAU, POOLS, LOTUS LILY PADS & STEPPING STONES
  // =========================================================================
  const marshBase = new THREE.Mesh(new THREE.CylinderGeometry(33, 40, 4.4, 20), matMoss);
  marshBase.position.y = -2.45;
  marshBase.receiveShadow = true;
  const marshRim = new THREE.Mesh(new THREE.CylinderGeometry(36, 42, 2.2, 18), matMossDark);
  marshRim.position.y = -3.6;
  group.add(marshBase, marshRim);

  for (const [px, pz, rad] of [[-12, -10, 7.6], [14, 8, 8.2], [-10, 14, 6.5], [12, -13, 6.2]]) {
    const bank = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.45, 5, 16), matMossDark);
    bank.rotation.x = Math.PI / 2;
    bank.position.set(px, 0.18, pz);

    const pool = new THREE.Mesh(new THREE.CircleGeometry(rad, 16), matPool);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(px, 0.18, pz);
    group.add(bank, pool);

    // Lily pads + blooming pink lotus flowers
    for (let i = 0; i < 4; i++) {
      const a = i * 1.65 + px;
      const lx = px + Math.cos(a) * (rad * 0.48);
      const lz = pz + Math.sin(a) * (rad * 0.48);
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.08, 10), matLily);
      pad.position.set(lx, 0.18, lz);
      group.add(pad);
      if (i % 2 === 0) {
        const lotus = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), matLotus);
        lotus.scale.set(1.2, 0.7, 1.2);
        lotus.position.set(lx, 0.24, lz);
        group.add(lotus);
      }
    }
  }

  // Mossy stepping stones leading into the central garden clearing
  for (let i = 0; i < 4; i++) {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.14, 7), matStoneLight);
    st.position.set(0, 0.18, 7.6 + i * 2.1);
    st.rotation.y = i * 0.7;
    group.add(st);
  }

  // =========================================================================
  // 2. GIANT BIOLUMINESCENT MUSHROOMS (Gills, Dome Caps & Baby Clusters)
  // =========================================================================
  const capDomeGeo = new THREE.SphereGeometry(1.0, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const gillGeo = new THREE.CylinderGeometry(0.85, 0.45, 0.28, 12);
  const stemGeo = new THREE.CylinderGeometry(0.26, 0.44, 1.0, 8);
  const spotGeo = new THREE.SphereGeometry(0.18, 6, 5);
  disposables.push(capDomeGeo, gillGeo, stemGeo, spotGeo);

  const mushrooms = [
    [-16, -4, 6.6, 4.2, true],
    [16, -6, 7.4, 4.6, false],
    [-18, 10, 5.8, 3.8, false],
    [18, 12, 6.5, 4.1, true],
    [-6, -18, 7.8, 4.8, true],
    [8, -19, 5.6, 3.5, false],
    [-8, 19, 6.3, 4.0, true],
    [7, 20, 7.1, 4.4, false],
    [-24, 2, 5.1, 3.3, true],
    [24, 2, 5.5, 3.5, false]
  ];

  for (const [mx, mz, h, capR, isTeal] of mushrooms) {
    const mg = new THREE.Group();
    mg.position.set(mx, 0, mz);
    const capMat = isTeal ? matCapTeal : matCapViolet;

    const stem = new THREE.Mesh(stemGeo, matStem);
    stem.scale.set(capR * 0.4, h, capR * 0.4);
    stem.position.y = h * 0.5;
    stem.castShadow = shadows;

    // Glowing gill collar beneath the cap
    const gills = new THREE.Mesh(gillGeo, matGills);
    gills.scale.set(capR * 0.92, 1.0, capR * 0.92);
    gills.position.y = h - 0.08;

    const cap = new THREE.Mesh(capDomeGeo, capMat);
    cap.scale.set(capR, capR * 0.52, capR);
    cap.position.y = h - 0.04;
    cap.castShadow = shadows;

    mg.add(stem, gills, cap);

    // Glowing cap spots
    for (let s = 0; s < 5; s++) {
      const a = (s / 5) * Math.PI * 2 + mx;
      const sp = new THREE.Mesh(spotGeo, matSpot);
      sp.position.set(Math.cos(a) * capR * 0.55, h + capR * 0.28, Math.sin(a) * capR * 0.55);
      mg.add(sp);
    }

    // 2 baby toadstools clustered around the base
    for (let b = 0; b < 2; b++) {
      const ba = b * 2.4 + mz;
      const bh = 1.1 + b * 0.45;
      const bStem = new THREE.Mesh(stemGeo, matStem);
      bStem.scale.set(0.32, bh, 0.32);
      bStem.position.set(Math.cos(ba) * 1.4, bh * 0.5, Math.sin(ba) * 1.4);
      const bCap = new THREE.Mesh(capDomeGeo, isTeal ? matCapViolet : matCapTeal);
      bCap.scale.set(0.75, 0.42, 0.75);
      bCap.position.set(Math.cos(ba) * 1.4, bh, Math.sin(ba) * 1.4);
      mg.add(bStem, bCap);
    }

    group.add(mg);
    addLocalCollider(mx, mz, capR * 0.3);
  }

  // =========================================================================
  // 3. MOSSY GREENHOUSE RUIN PERGOLA & 6 UPGRADED GARDEN PLOTS
  // =========================================================================
  const cornerPosts = [[-7.4, -5.6], [7.4, -5.6], [-7.4, 5.6], [7.4, 5.6]];
  for (const [rx, rz] of cornerPosts) {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.5, 1.2), matStone);
    plinth.position.set(rx, 0.25, rz);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.48, 3.8, 7), matStoneLight);
    col.position.set(rx, 2.15, rz);
    col.castShadow = shadows;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.26, 1.1), matStone);
    cap.position.set(rx, 4.15, rz);
    const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), matLantern);
    lamp.position.set(rx, 3.55, rz + (rz < 0 ? 0.55 : -0.55));
    group.add(plinth, col, cap, lamp);
    addLocalCollider(rx, rz, 0.7);
  }

  // Timber pergola cross-beams over the greenhouse ruin
  for (const sideZ of [-5.6, 5.6]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.24, 0.28), matWood);
    beam.position.set(0, 4.35, sideZ);
    group.add(beam);
  }
  for (const bx of [-4.2, 0, 4.2]) {
    const rafter = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 11.4), matWoodLight);
    rafter.position.set(bx, 4.5, 0);
    group.add(rafter);
  }

  const gardenLight = new THREE.PointLight('#9cf5d0', 1.4, 18, 1.6);
  gardenLight.position.set(0, 4.0, 0);
  group.add(gardenLight);

  // 6 Fertile Garden Plots with corner timber posts & harvest glow halos
  const plotVisuals = new Map();
  const sproutGeo = new THREE.ConeGeometry(0.28, 0.52, 6);
  const fruitGeo = new THREE.IcosahedronGeometry(0.44, 0);
  const haloGeo = new THREE.RingGeometry(0.42, 0.65, 16);
  disposables.push(sproutGeo, fruitGeo, haloGeo);

  for (const p of PLOT_OFFSETS) {
    const pg = new THREE.Group();
    pg.position.set(p.dx, 0.18, p.dz);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.28, 2.3), matWood);
    frame.position.y = 0.14;
    frame.receiveShadow = true;

    for (const [cx, cz] of [[-1.3, -1.1], [1.3, -1.1], [-1.3, 1.1], [1.3, 1.1]]) {
      const stake = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.18), matWoodLight);
      stake.position.set(cx, 0.21, cz);
      pg.add(stake);
    }

    const soil = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.3, 1.96), matSoil);
    soil.position.y = 0.16;
    soil.receiveShadow = true;

    const cropMat = new THREE.MeshStandardMaterial({
      color: '#78d4f5',
      emissive: '#307080',
      emissiveIntensity: 0.35,
      roughness: 0.44,
      flatShading: true
    });
    const haloMat = new THREE.MeshBasicMaterial({
      color: '#ffe078',
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    disposables.push(cropMat, haloMat);

    // Multi-leaf sprout cluster
    const sproutGroup = new THREE.Group();
    sproutGroup.position.y = 0.32;
    for (const [sx, sz, rot] of [[-0.25, 0, 0.25], [0.25, 0.1, -0.25], [0, -0.2, 0]]) {
      const leaf = new THREE.Mesh(sproutGeo, matLily);
      leaf.position.set(sx, 0.22, sz);
      leaf.rotation.z = rot;
      sproutGroup.add(leaf);
    }
    sproutGroup.visible = false;

    const matureMesh = new THREE.Mesh(fruitGeo, cropMat);
    matureMesh.position.y = 0.78;
    matureMesh.visible = false;

    const readyHalo = new THREE.Mesh(haloGeo, haloMat);
    readyHalo.rotation.x = -Math.PI / 2;
    readyHalo.position.y = 0.34;
    readyHalo.visible = false;

    pg.add(frame, soil, sproutGroup, matureMesh, readyHalo);
    group.add(pg);

    const entry = {
      id: `interact_${p.id}`,
      type: 'garden_plot',
      plotId: p.id,
      label: 'Plant Rare Treat in Garden Plot',
      pos: new THREE.Vector3(MARSH_CENTER.x + p.dx, 2.2 + 0.6, MARSH_CENTER.z + p.dz),
      range: 3.4,
      mesh: pg,
      sproutMesh: sproutGroup,
      matureMesh,
      readyHalo,
      cropMat,
      haloMat,
      available: true
    };
    plotVisuals.set(p.id, entry);
    interactables.push(entry);
  }

  // Drifting fireflies & rising violet spore motes
  const flyGeo = new THREE.OctahedronGeometry(0.09, 0);
  disposables.push(flyGeo);
  const isMobileMarsh = typeof window !== 'undefined' && (window.innerWidth <= 1024 || window.innerHeight <= 540);
  const flyCount = !shadows || isMobileMarsh ? 8 : 18;
  for (let i = 0; i < flyCount; i++) {
    const f = new THREE.Mesh(flyGeo, i % 3 === 0 ? matSpore : matFirefly);
    f.userData = {
      bx: Math.cos(i * 1.7) * (7 + (i % 4) * 4.6),
      by: 1.4 + (i % 4) * 0.95,
      bz: Math.sin(i * 1.7) * (7 + (i % 4) * 4.6),
      phase: i * 0.75
    };
    group.add(f);
    if (i % 3 === 0) spores.push(f);
    else fireflies.push(f);
  }

  function syncPlots(gardenPlots = {}) {
    for (const [plotId, entry] of plotVisuals.entries()) {
      const rec = gardenPlots[plotId];
      if (!rec || !rec.cropId) {
        entry.sproutMesh.visible = false;
        entry.matureMesh.visible = false;
        entry.readyHalo.visible = false;
        entry.label = 'Plant Rare Treat in Garden Plot';
      } else {
        const crop = GARDEN_CROPS.find((c) => c.id === rec.cropId) || GARDEN_CROPS[0];
        const ready = (rec.progress || 0) >= 1;
        entry.sproutMesh.visible = !ready;
        entry.matureMesh.visible = ready;
        entry.readyHalo.visible = ready;
        entry.cropMat.color.set(crop.color);
        entry.cropMat.emissive.set(crop.color);
        entry.haloMat.color.set(crop.color);
        entry.label = ready
          ? `Harvest ${crop.icon} ${crop.name} (+${crop.yieldQty})`
          : `Growing ${crop.icon} ${crop.name} (${Math.floor((rec.progress || 0) * 100)}%)`;
      }
    }
  }

  function update(elapsed) {
    for (const f of fireflies) {
      const d = f.userData;
      f.position.set(
        d.bx + Math.sin(elapsed * 0.8 + d.phase) * 0.95,
        d.by + Math.sin(elapsed * 1.3 + d.phase) * 0.45,
        d.bz + Math.cos(elapsed * 0.7 + d.phase) * 0.95
      );
    }
    for (const s of spores) {
      const d = s.userData;
      const t = (elapsed * 0.22 + d.phase) % 1;
      s.position.set(d.bx + Math.sin(elapsed + d.phase) * 0.5, 0.8 + t * 5.2, d.bz);
    }
    for (const entry of plotVisuals.values()) {
      if (entry.matureMesh.visible) {
        entry.matureMesh.rotation.y = elapsed * 1.2;
        entry.matureMesh.position.y = 0.78 + Math.sin(elapsed * 2.4) * 0.06;
        entry.readyHalo.rotation.z = elapsed * 0.8;
      }
    }
  }

  function dispose() {
    for (const d of disposables) d.dispose();
  }

  return { group, colliders, interactables, syncPlots, update, dispose };
}
