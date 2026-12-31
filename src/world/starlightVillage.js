// @broodisle-overhaul-p8p9
import * as THREE from 'three';
import { CAVE_ORIGIN, caveLocalToWorld } from './starlightCave.js';

// Lumina Hollow — Overhauled subterranean crystal-timber village inside Starlight Cave
export function createStarlightVillage(preset) {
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

  // Shared Lumina Hollow materials
  const matStone = new THREE.MeshStandardMaterial({ color: '#635f7a', roughness: 0.92, flatShading: true });
  const matStoneLight = new THREE.MeshStandardMaterial({ color: '#8a85a6', roughness: 0.88, flatShading: true });
  const matPlaster = new THREE.MeshStandardMaterial({ color: '#ede7f7', roughness: 0.88, flatShading: true });
  const matWood = new THREE.MeshStandardMaterial({ color: '#6e4a33', roughness: 0.9, flatShading: true });
  const matWoodLight = new THREE.MeshStandardMaterial({ color: '#9c7150', roughness: 0.88, flatShading: true });
  const matDark = new THREE.MeshStandardMaterial({ color: '#292733', roughness: 0.65, flatShading: true });
  const matRoofAmethyst = new THREE.MeshStandardMaterial({
    color: '#8868cc',
    emissive: '#422c7a',
    emissiveIntensity: 0.32,
    roughness: 0.5,
    flatShading: true
  });
  const matRoofQuartz = new THREE.MeshStandardMaterial({
    color: '#6ec4db',
    emissive: '#276b82',
    emissiveIntensity: 0.32,
    roughness: 0.46,
    flatShading: true
  });
  const matWindow = new THREE.MeshStandardMaterial({
    color: '#ffe8a3',
    emissive: '#f5a942',
    emissiveIntensity: 0.95,
    roughness: 0.28
  });
  const matLantern = new THREE.MeshStandardMaterial({
    color: '#d4c2ff',
    emissive: '#8f6ef5',
    emissiveIntensity: 0.95,
    roughness: 0.22
  });
  const matCyanGlow = new THREE.MeshStandardMaterial({
    color: '#9cf5ff',
    emissive: '#35b5cc',
    emissiveIntensity: 0.9,
    roughness: 0.24
  });
  const matFlame = new THREE.MeshStandardMaterial({
    color: '#ffe08a',
    emissive: '#f29538',
    emissiveIntensity: 1.0,
    roughness: 0.3
  });
  const matLeaf = new THREE.MeshStandardMaterial({ color: '#5ca388', roughness: 0.85, flatShading: true });
  const matSail = new THREE.MeshStandardMaterial({ color: '#f5edff', roughness: 0.85, side: THREE.DoubleSide });
  const matSkin = new THREE.MeshStandardMaterial({ color: '#f4c6a2', roughness: 0.78, flatShading: true });
  const matGold = new THREE.MeshStandardMaterial({ color: '#f0c25b', roughness: 0.45, metalness: 0.25, flatShading: true });

  disposables.push(
    matStone, matStoneLight, matPlaster, matWood, matWoodLight, matDark,
    matRoofAmethyst, matRoofQuartz, matWindow, matLantern, matCyanGlow,
    matFlame, matLeaf, matSail, matSkin, matGold
  );

  const geoBox = new THREE.BoxGeometry(1, 1, 1);
  const geoCyl = new THREE.CylinderGeometry(0.28, 0.34, 1, 6);
  const geoOct = new THREE.OctahedronGeometry(0.19, 0);
  const geoArm = new THREE.CapsuleGeometry(0.08, 0.3, 4, 5);
  const geoEye = new THREE.SphereGeometry(0.04, 5, 4);
  disposables.push(geoBox, geoCyl, geoOct, geoArm, geoEye);

  // =========================================================================
  // 1. 3 TIMBER-FRAMED CRYSTAL COTTAGES (Chimneys, Flower Boxes & Porch Lamps)
  // =========================================================================
  function buildStarlightCottage(lx, lz, rotY, roofMat) {
    const cg = new THREE.Group();
    cg.position.set(lx, 0.02, lz);
    cg.rotation.y = rotY;

    const plinth = new THREE.Mesh(geoBox, matStone);
    plinth.scale.set(2.55, 0.3, 2.25);
    plinth.position.y = 0.15;

    const walls = new THREE.Mesh(geoBox, matPlaster);
    walls.scale.set(2.3, 1.9, 2.0);
    walls.position.y = 1.22;
    walls.castShadow = shadows;

    // Corner timber beams & horizontal lintel
    for (const [bx, bz] of [[-1.14, -0.98], [1.14, -0.98], [-1.14, 0.98], [1.14, 0.98]]) {
      const beam = new THREE.Mesh(geoBox, matWood);
      beam.scale.set(0.14, 1.94, 0.14);
      beam.position.set(bx, 1.22, bz);
      cg.add(beam);
    }
    const eavesBeam = new THREE.Mesh(geoBox, matWood);
    eavesBeam.scale.set(2.44, 0.14, 2.14);
    eavesBeam.position.y = 2.16;

    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.02, 1.55, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 2.94;
    roof.castShadow = shadows;

    const finial = new THREE.Mesh(geoOct, matLantern);
    finial.scale.setScalar(1.2);
    finial.position.y = 3.82;

    // Stone chimney on roof slope
    const chimney = new THREE.Mesh(geoBox, matStoneLight);
    chimney.scale.set(0.36, 1.05, 0.36);
    chimney.position.set(0.68, 3.05, -0.45);

    // Timber door with stoop & warm brass knob
    const stoop = new THREE.Mesh(geoBox, matStoneLight);
    stoop.scale.set(0.95, 0.14, 0.55);
    stoop.position.set(0, 0.12, 1.18);
    const doorFrame = new THREE.Mesh(geoBox, matWood);
    doorFrame.scale.set(0.76, 1.22, 0.12);
    doorFrame.position.set(0, 0.78, 1.0);
    const door = new THREE.Mesh(geoBox, matWoodLight);
    door.scale.set(0.62, 1.12, 0.14);
    door.position.set(0, 0.76, 1.01);

    // Glowing windows with timber shutters & luminescent flower boxes
    for (const side of [-1, 1]) {
      const win = new THREE.Mesh(geoBox, matWindow);
      win.scale.set(0.44, 0.44, 0.1);
      win.position.set(side * 0.72, 1.32, 1.01);
      const box = new THREE.Mesh(geoBox, matWood);
      box.scale.set(0.54, 0.14, 0.22);
      box.position.set(side * 0.72, 1.04, 1.08);
      const foliage = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 0), matLeaf);
      foliage.scale.set(1.4, 0.7, 0.8);
      foliage.position.set(side * 0.72, 1.14, 1.1);
      cg.add(win, box, foliage);
    }

    // Porch hanging crystal lantern
    const porchLamp = new THREE.Mesh(geoOct, matLantern);
    porchLamp.position.set(0.55, 1.65, 1.24);

    cg.add(plinth, walls, eavesBeam, roof, finial, chimney, stoop, doorFrame, door, porchLamp);
    group.add(cg);
    addLocalCollider(lx, lz, 1.48);
  }

  buildStarlightCottage(-5.3, 12.6, Math.PI * 0.46, matRoofAmethyst);
  buildStarlightCottage(4.7, 8.6, -Math.PI * 0.62, matRoofQuartz);
  buildStarlightCottage(-4.8, 17.4, Math.PI * 0.68, matRoofQuartz);

  // =========================================================================
  // 2. LUMINA APOTHECARY STALL (Potion Shelves, Herb Bundles & Lanterns)
  // =========================================================================
  const stall = new THREE.Group();
  stall.position.set(4.5, 0.02, 18.6);
  stall.rotation.y = -Math.PI * 0.76;

  const counter = new THREE.Mesh(geoBox, matWood);
  counter.scale.set(2.45, 0.9, 1.05);
  counter.position.y = 0.45;
  const counterTop = new THREE.Mesh(geoBox, matWoodLight);
  counterTop.scale.set(2.58, 0.1, 1.18);
  counterTop.position.y = 0.94;
  const backShelf = new THREE.Mesh(geoBox, matWood);
  backShelf.scale.set(2.2, 0.1, 0.35);
  backShelf.position.set(0, 1.48, -0.42);

  const awning = new THREE.Mesh(geoBox, matSail);
  awning.scale.set(2.8, 0.12, 1.55);
  awning.position.set(0, 2.32, 0.1);
  awning.rotation.x = 0.16;
  const stripe = new THREE.Mesh(geoBox, matRoofAmethyst);
  stripe.scale.set(2.84, 0.14, 0.52);
  stripe.position.set(0, 2.33, 0.1);
  stripe.rotation.x = 0.16;
  for (const px of [-1.14, 1.14]) {
    const post = new THREE.Mesh(geoCyl, matWood);
    post.scale.set(0.24, 2.35, 0.24);
    post.position.set(px, 1.16, -0.42);
    stall.add(post);
  }

  // Glowing alchemy bottles & mortar on counter & shelf
  const potionMats = [matLantern, matCyanGlow, matWindow];
  for (let i = 0; i < 5; i++) {
    const b = new THREE.Mesh(geoOct, potionMats[i % 3]);
    b.scale.set(0.7, 1.05, 0.7);
    b.position.set(-0.8 + i * 0.4, i < 3 ? 1.12 : 1.66, i < 3 ? 0.12 : -0.42);
    stall.add(b);
  }
  const stallLamp = new THREE.Mesh(geoOct, matWindow);
  stallLamp.position.set(1.08, 1.98, 0.52);
  stall.add(counter, counterTop, backShelf, awning, stripe, stallLamp);
  group.add(stall);
  addLocalCollider(4.5, 18.6, 1.38);

  interactables.push({
    id: 'lumina_apothecary',
    type: 'lumina_trade',
    label: 'Lumina Apothecary (Swap 2 Moonshrooms → 1 Starlight Shard + 1 Honey Apple)',
    pos: caveLocalToWorld(3.9, 0.9, 18.1),
    range: 3.6,
    mesh: stall,
    available: true
  });

  // =========================================================================
  // 3. CAVERN HEARTH, CARVED STONE BENCH & NOTICEBOARD
  // =========================================================================
  const hearth = new THREE.Group();
  hearth.position.set(-3.3, 0.02, 8.8);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), matStone);
    st.position.set(Math.cos(a) * 0.7, 0.15, Math.sin(a) * 0.7);
    hearth.add(st);
  }
  // Crossed firewood logs & flickering flame
  for (const rot of [0.5, -0.5]) {
    const log = new THREE.Mesh(geoCyl, matWood);
    log.scale.set(0.24, 0.85, 0.24);
    log.rotation.z = Math.PI / 2;
    log.rotation.y = rot;
    log.position.y = 0.14;
    hearth.add(log);
  }
  const hearthFlame = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.82, 5), matFlame);
  hearthFlame.position.y = 0.48;
  const hearthLight = new THREE.PointLight('#ffb866', 1.65, 13, 1.7);
  hearthLight.position.y = 1.25;

  // Curved stone bench beside the hearth
  const benchSeat = new THREE.Mesh(geoBox, matStoneLight);
  benchSeat.scale.set(1.55, 0.16, 0.48);
  benchSeat.position.set(0.2, 0.42, -1.25);
  benchSeat.rotation.y = 0.18;
  hearth.add(hearthFlame, hearthLight, benchSeat);
  group.add(hearth);
  addLocalCollider(-3.3, 8.8, 0.88);

  interactables.push({
    id: 'lumina_hearth',
    type: 'shrine',
    shrineKind: 'campfire',
    label: 'Rest by Lumina Hollow Hearth (Shift Day / Night)',
    pos: caveLocalToWorld(-3.3, 0.6, 8.8),
    range: 3.4,
    mesh: hearth,
    cooldown: 0,
    available: true
  });

  // Ornate Lumina Hollow Village Noticeboard (2.9, 5.4)
  const board = new THREE.Group();
  board.position.set(2.9, 0.02, 5.4);
  board.rotation.y = -0.45;
  const bPostL = new THREE.Mesh(geoCyl, matWood);
  bPostL.scale.set(0.24, 1.85, 0.24);
  bPostL.position.set(-0.62, 0.92, 0);
  const bPostR = bPostL.clone();
  bPostR.position.x = 0.62;
  const bRoof = new THREE.Mesh(geoBox, matRoofAmethyst);
  bRoof.scale.set(1.55, 0.14, 0.42);
  bRoof.position.set(0, 1.82, 0);
  const bFace = new THREE.Mesh(geoBox, matWoodLight);
  bFace.scale.set(1.26, 0.82, 0.1);
  bFace.position.y = 1.28;
  const note1 = new THREE.Mesh(geoBox, matSail);
  note1.scale.set(0.38, 0.46, 0.12);
  note1.position.set(-0.28, 1.3, 0.01);
  const note2 = new THREE.Mesh(geoBox, matWindow);
  note2.scale.set(0.34, 0.36, 0.12);
  note2.position.set(0.28, 1.26, 0.01);
  board.add(bPostL, bPostR, bRoof, bFace, note1, note2);
  group.add(board);

  interactables.push({
    id: 'lumina_noticeboard',
    type: 'signpost',
    label: 'Read Lumina Hollow Noticeboard',
    message: 'Lumina Hollow: "Welcome to our cavern village! Visit the Apothecary, rest by the Hearth, hatch eggs in the 2x Starlight Nest, and awaken the 3 Monoliths!"',
    pos: caveLocalToWorld(2.9, 1.0, 5.4),
    range: 3.4,
    mesh: board,
    available: true
  });

  // =========================================================================
  // 4. 2 ARTICULATED LUMINA HOLLOW NPCs (Lyra & Orin)
  // =========================================================================
  const npcList = [];
  const luminaNpcs = [
    {
      id: 'lumina_npc_lyra',
      name: 'Lantern-Keeper Lyra',
      lx: -2.6,
      lz: 10.6,
      robe: '#66529c',
      accent: '#ffe08a',
      message: 'Lyra: "Our cottages glow with humming moonquartz! Your Shadow & Light eggs hatch twice as fast in the Starlight Cavern Nest."'
    },
    {
      id: 'lumina_npc_orin',
      name: 'Alchemist Orin',
      lx: 2.9,
      lz: 17.6,
      robe: '#3f7f91',
      accent: '#d4c2ff',
      message: 'Orin: "Pick glowing Moonshrooms around the Moonpool and bring them to my Apothecary Stall for Starlight Shards!"'
    }
  ];

  for (const n of luminaNpcs) {
    const ng = new THREE.Group();
    ng.position.set(n.lx, 0.02, n.lz);
    const rMat = new THREE.MeshStandardMaterial({ color: n.robe, roughness: 0.85, flatShading: true });
    const aMat = new THREE.MeshStandardMaterial({ color: n.accent, roughness: 0.65, flatShading: true });
    disposables.push(rMat, aMat);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.96, 8), rMat);
    body.position.y = 0.72;
    const shawl = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.44, 0.24, 8), aMat);
    shawl.position.y = 1.08;
    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 1), matSkin);
    head.position.y = 1.48;
    const eyeL = new THREE.Mesh(geoEye, matDark);
    eyeL.position.set(-0.1, 1.5, 0.28);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.1;
    const armL = new THREE.Mesh(geoArm, rMat);
    armL.position.set(-0.4, 0.9, 0.06);
    armL.rotation.z = 0.22;
    const armR = new THREE.Mesh(geoArm, rMat);
    armR.position.set(0.4, 0.9, 0.06);
    armR.rotation.z = -0.22;
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.48, 7), aMat);
    hood.position.y = 1.88;
    const marker = new THREE.Mesh(geoOct, matLantern);
    marker.position.y = 2.48;

    ng.add(body, shawl, head, eyeL, eyeR, armL, armR, hood, marker);
    group.add(ng);
    addLocalCollider(n.lx, n.lz, 0.6);
    npcList.push({ marker, armR, phase: npcList.length * 1.4 });

    interactables.push({
      id: n.id,
      type: 'signpost',
      label: `Talk to ${n.name}`,
      message: n.message,
      pos: caveLocalToWorld(n.lx, 1.0, n.lz),
      range: 3.5,
      mesh: ng,
      available: true
    });
  }

  // Overhead Glowing Lantern Garland with rope span across Room 2
  const garlands = [];
  const ropeSpan = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 9.6, 5), matWood);
  ropeSpan.rotation.z = Math.PI / 2;
  ropeSpan.position.set(0, 5.15, 11.2);
  group.add(ropeSpan);

  for (let i = -3; i <= 3; i++) {
    const lx = i * 1.55;
    const sag = Math.cos((i / 3) * (Math.PI * 0.45)) * -0.55;
    const l = new THREE.Mesh(geoOct, i % 2 === 0 ? matLantern : matWindow);
    l.scale.setScalar(1.08);
    l.position.set(lx, 5.15 + sag, 11.2);
    group.add(l);
    garlands.push(l);
  }

  function update(elapsed) {
    hearthFlame.scale.setScalar(0.9 + Math.sin(elapsed * 8.5) * 0.14);
    for (let i = 0; i < garlands.length; i++) {
      garlands[i].rotation.y = elapsed * 1.2 + i;
    }
    for (const n of npcList) {
      n.marker.position.y = 2.48 + Math.sin(elapsed * 3.0 + n.phase) * 0.12;
      n.marker.rotation.y = elapsed * 1.8;
      n.armR.rotation.x = Math.sin(elapsed * 2.1 + n.phase) * 0.12;
    }
  }

  function dispose() {
    for (const d of disposables) d.dispose();
  }

  return { group, colliders, interactables, update, dispose };
}
