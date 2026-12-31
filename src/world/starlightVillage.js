// @broodisle-phase9
import * as THREE from 'three';
import { CAVE_ORIGIN, caveLocalToWorld } from './starlightCave.js';

// Lumina Hollow — a complete cozy subterranean village built inside Starlight Cave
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
  const matStone = new THREE.MeshStandardMaterial({ color: '#6b6782', roughness: 0.9, flatShading: true });
  const matPlaster = new THREE.MeshStandardMaterial({ color: '#eae4f5', roughness: 0.88, flatShading: true });
  const matWood = new THREE.MeshStandardMaterial({ color: '#755038', roughness: 0.9, flatShading: true });
  const matRoofAmethyst = new THREE.MeshStandardMaterial({
    color: '#8868cc',
    emissive: '#422c7a',
    emissiveIntensity: 0.28,
    roughness: 0.55,
    flatShading: true
  });
  const matRoofQuartz = new THREE.MeshStandardMaterial({
    color: '#6ec4db',
    emissive: '#276b82',
    emissiveIntensity: 0.28,
    roughness: 0.5,
    flatShading: true
  });
  const matWindow = new THREE.MeshStandardMaterial({
    color: '#ffe8a3',
    emissive: '#f5a942',
    emissiveIntensity: 0.95,
    roughness: 0.3
  });
  const matLantern = new THREE.MeshStandardMaterial({
    color: '#d4c2ff',
    emissive: '#8f6ef5',
    emissiveIntensity: 0.92,
    roughness: 0.25
  });
  const matFlame = new THREE.MeshStandardMaterial({
    color: '#ffe08a',
    emissive: '#f29538',
    emissiveIntensity: 1.0,
    roughness: 0.3
  });
  const matSail = new THREE.MeshStandardMaterial({ color: '#f5edff', roughness: 0.85, side: THREE.DoubleSide });
  const matSkin = new THREE.MeshStandardMaterial({ color: '#f4c6a2', roughness: 0.78, flatShading: true });
  const matGold = new THREE.MeshStandardMaterial({ color: '#f0c25b', roughness: 0.45, metalness: 0.25, flatShading: true });

  disposables.push(
    matStone, matPlaster, matWood, matRoofAmethyst, matRoofQuartz,
    matWindow, matLantern, matFlame, matSail, matSkin, matGold
  );

  const geoBox = new THREE.BoxGeometry(1, 1, 1);
  const geoCyl = new THREE.CylinderGeometry(0.28, 0.34, 1, 6);
  const geoOct = new THREE.OctahedronGeometry(0.19, 0);
  disposables.push(geoBox, geoCyl, geoOct);

  // =========================================================================
  // 1. 3 CRYSTAL-ROOFED SUBTERRANEAN COTTAGES
  // =========================================================================
  function buildStarlightCottage(lx, lz, rotY, roofMat) {
    const cg = new THREE.Group();
    cg.position.set(lx, 0.02, lz);
    cg.rotation.y = rotY;

    const plinth = new THREE.Mesh(geoBox, matStone);
    plinth.scale.set(2.45, 0.26, 2.15);
    plinth.position.y = 0.13;

    const walls = new THREE.Mesh(geoBox, matPlaster);
    walls.scale.set(2.25, 1.85, 1.95);
    walls.position.y = 1.15;
    walls.castShadow = shadows;

    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.92, 1.45, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 2.75;
    roof.castShadow = shadows;

    const finial = new THREE.Mesh(geoOct, matLantern);
    finial.position.y = 3.58;

    const door = new THREE.Mesh(geoBox, matWood);
    door.scale.set(0.62, 1.12, 0.12);
    door.position.set(0, 0.72, 0.99);

    const winL = new THREE.Mesh(geoBox, matWindow);
    winL.scale.set(0.42, 0.42, 0.1);
    winL.position.set(-0.68, 1.24, 0.99);
    const winR = winL.clone();
    winR.position.x = 0.68;

    cg.add(plinth, walls, roof, finial, door, winL, winR);
    group.add(cg);
    addLocalCollider(lx, lz, 1.45);
  }

  buildStarlightCottage(-5.3, 12.6, Math.PI * 0.46, matRoofAmethyst);
  buildStarlightCottage(4.7, 8.6, -Math.PI * 0.62, matRoofQuartz);
  buildStarlightCottage(-4.8, 17.4, Math.PI * 0.68, matRoofQuartz);

  // =========================================================================
  // 2. LUMINA APOTHECARY STALL, CAVERN HEARTH & NOTICEBOARD
  // =========================================================================
  const stall = new THREE.Group();
  stall.position.set(4.5, 0.02, 18.6);
  stall.rotation.y = -Math.PI * 0.76;

  const counter = new THREE.Mesh(geoBox, matWood);
  counter.scale.set(2.35, 0.88, 1.0);
  counter.position.y = 0.44;
  const awning = new THREE.Mesh(geoBox, matSail);
  awning.scale.set(2.7, 0.12, 1.45);
  awning.position.set(0, 2.22, 0.08);
  awning.rotation.x = 0.16;
  const stripe = new THREE.Mesh(geoBox, matRoofAmethyst);
  stripe.scale.set(2.74, 0.14, 0.48);
  stripe.position.set(0, 2.23, 0.08);
  stripe.rotation.x = 0.16;
  for (const px of [-1.08, 1.08]) {
    const post = new THREE.Mesh(geoCyl, matWood);
    post.scale.set(0.24, 2.25, 0.24);
    post.position.set(px, 1.12, -0.38);
    stall.add(post);
  }
  const bottle = new THREE.Mesh(geoOct, matLantern);
  bottle.position.set(-0.55, 1.06, 0.12);
  const bottle2 = new THREE.Mesh(geoOct, matWindow);
  bottle2.position.set(0.45, 1.06, 0.12);
  stall.add(counter, awning, stripe, bottle, bottle2);
  group.add(stall);
  addLocalCollider(4.5, 18.6, 1.35);

  interactables.push({
    id: 'lumina_apothecary',
    type: 'lumina_trade',
    label: 'Lumina Apothecary (Swap 2 Moonshrooms → 1 Starlight Shard + 1 Honey Apple)',
    pos: caveLocalToWorld(3.9, 0.9, 18.1),
    range: 3.6,
    mesh: stall,
    available: true
  });

  // Cozy Cavern Hearth & Stone Bench (-3.3, 8.8)
  const hearth = new THREE.Group();
  hearth.position.set(-3.3, 0.02, 8.8);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 0), matStone);
    st.position.set(Math.cos(a) * 0.65, 0.14, Math.sin(a) * 0.65);
    hearth.add(st);
  }
  const hearthFlame = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.78, 5), matFlame);
  hearthFlame.position.y = 0.42;
  const hearthLight = new THREE.PointLight('#ffb866', 1.5, 12, 1.7);
  hearthLight.position.y = 1.2;
  hearth.add(hearthFlame, hearthLight);
  group.add(hearth);
  addLocalCollider(-3.3, 8.8, 0.85);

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

  // Lumina Hollow Village Noticeboard (2.9, 5.4)
  const board = new THREE.Group();
  board.position.set(2.9, 0.02, 5.4);
  board.rotation.y = -0.45;
  const bPostL = new THREE.Mesh(geoCyl, matWood);
  bPostL.scale.set(0.24, 1.6, 0.24);
  bPostL.position.set(-0.55, 0.8, 0);
  const bPostR = bPostL.clone();
  bPostR.position.x = 0.55;
  const bFace = new THREE.Mesh(geoBox, matPlaster);
  bFace.scale.set(1.25, 0.78, 0.1);
  bFace.position.y = 1.25;
  board.add(bPostL, bPostR, bFace);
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
  // 3. 2 LUMINA HOLLOW NPCs (Lantern-Keeper Lyra & Alchemist Orin)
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

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 0.94, 8), rMat);
    body.position.y = 0.72;
    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 1), matSkin);
    head.position.y = 1.48;
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.46, 7), aMat);
    hood.position.y = 1.88;
    const marker = new THREE.Mesh(geoOct, matLantern);
    marker.position.y = 2.42;
    ng.add(body, head, hood, marker);
    group.add(ng);
    addLocalCollider(n.lx, n.lz, 0.6);
    npcList.push({ marker, phase: npcList.length * 1.4 });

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

  // Overhead Glowing Lantern Garland arching across Room 2
  const garlands = [];
  for (let i = -3; i <= 3; i++) {
    const lx = i * 1.55;
    const sag = Math.cos((i / 3) * (Math.PI * 0.45)) * -0.75;
    const l = new THREE.Mesh(geoOct, i % 2 === 0 ? matLantern : matWindow);
    l.scale.setScalar(1.05);
    l.position.set(lx, 5.4 + sag, 11.2);
    group.add(l);
    garlands.push(l);
  }

  function update(elapsed) {
    hearthFlame.scale.setScalar(0.9 + Math.sin(elapsed * 8.5) * 0.14);
    for (let i = 0; i < garlands.length; i++) {
      garlands[i].rotation.y = elapsed * 1.2 + i;
    }
    for (const n of npcList) {
      n.marker.position.y = 2.42 + Math.sin(elapsed * 3.0 + n.phase) * 0.12;
      n.marker.rotation.y = elapsed * 1.8;
    }
  }

  function dispose() {
    for (const d of disposables) d.dispose();
  }

  return { group, colliders, interactables, update, dispose };
}
