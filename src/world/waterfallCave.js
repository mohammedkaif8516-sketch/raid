// @broodisle-phase9
import * as THREE from 'three';

// Entrance tucked directly behind Cascade Waterfalls (-74.5, 0.85, 24.0), heading West into the cliff
export const WF_CAVE_ORIGIN = { x: -74.5, y: 0.85, z: 24.0, yaw: -Math.PI * 0.5 };
export const WF_NEST_WORLD = { x: -91.5, z: 20.5 }; // Tidewater Grotto Nest inside Room 2

const COS_Y = Math.cos(WF_CAVE_ORIGIN.yaw);
const SIN_Y = Math.sin(WF_CAVE_ORIGIN.yaw);

export function wfLocalToWorld(lx, ly, lz, out = new THREE.Vector3()) {
  const wx = WF_CAVE_ORIGIN.x + lx * COS_Y + lz * SIN_Y;
  const wz = WF_CAVE_ORIGIN.z - lx * SIN_Y + lz * COS_Y;
  return out.set(wx, WF_CAVE_ORIGIN.y + ly, wz);
}

export function worldToWfLocal(wx, wz) {
  const dx = wx - WF_CAVE_ORIGIN.x;
  const dz = wz - WF_CAVE_ORIGIN.z;
  return {
    lx: dx * COS_Y - dz * SIN_Y,
    lz: dx * SIN_Y + dz * COS_Y
  };
}

export function getWaterfallCaveCameraBounds(wx, wy, wz) {
  if (wy > WF_CAVE_ORIGIN.y + 8.5) return null;
  const { lx, lz } = worldToWfLocal(wx, wz);
  if (lz < -1.8 || lz > 24.5) return null;
  const halfWidth = lz > 6.5 && lz < 21.0 ? 8.8 : 5.8;
  if (Math.abs(lx) > halfWidth) return null;

  const ceilingRel = lz > 6.5 && lz < 21.0 ? 8.4 : 6.4;
  return {
    inside: true,
    maxDistance: 5.4,
    maxPitch: 0.36,
    maxCamY: WF_CAVE_ORIGIN.y + ceilingRel - 0.65
  };
}

export function createWaterfallCave(preset) {
  const group = new THREE.Group();
  group.position.set(WF_CAVE_ORIGIN.x, WF_CAVE_ORIGIN.y, WF_CAVE_ORIGIN.z);
  group.rotation.y = WF_CAVE_ORIGIN.yaw;

  const colliders = [];
  const interactables = [];
  const disposables = [];
  const shadows = preset.shadowsEnabled;

  const addLocalCollider = (lx, lz, r) => {
    const wp = wfLocalToWorld(lx, 0, lz);
    colliders.push({ x: wp.x, z: wp.z, r });
  };

  // Shared Tidewater Grotto materials
  const matCliff = new THREE.MeshStandardMaterial({ color: '#616c70', roughness: 0.94, flatShading: true });
  const matDeepWall = new THREE.MeshStandardMaterial({ color: '#3b4a52', roughness: 0.94, flatShading: true });
  const matMoss = new THREE.MeshStandardMaterial({ color: '#569c5b', roughness: 0.9, flatShading: true });
  const matWood = new THREE.MeshStandardMaterial({ color: '#7e5538', roughness: 0.9, flatShading: true });
  const matDriftwood = new THREE.MeshStandardMaterial({ color: '#b59272', roughness: 0.88, flatShading: true });
  const matShellRoof = new THREE.MeshStandardMaterial({ color: '#4f9fb0', roughness: 0.72, flatShading: true });
  const matCoralRoof = new THREE.MeshStandardMaterial({ color: '#e07a64', roughness: 0.78, flatShading: true });
  const matPlaster = new THREE.MeshStandardMaterial({ color: '#f2e8d5', roughness: 0.88, flatShading: true });
  const matWindow = new THREE.MeshStandardMaterial({
    color: '#ffe8a3',
    emissive: '#f5a942',
    emissiveIntensity: 0.9,
    roughness: 0.3
  });
  const matLantern = new THREE.MeshStandardMaterial({
    color: '#9cf5ff',
    emissive: '#35b5cc',
    emissiveIntensity: 0.9,
    roughness: 0.25
  });
  const matLagoon = new THREE.MeshStandardMaterial({
    color: '#3ebfd4',
    emissive: '#17677d',
    emissiveIntensity: 0.42,
    roughness: 0.16,
    metalness: 0.12,
    transparent: true,
    opacity: 0.88
  });
  const matGold = new THREE.MeshStandardMaterial({ color: '#edb852', roughness: 0.45, metalness: 0.25, flatShading: true });
  const matSkin = new THREE.MeshStandardMaterial({ color: '#f4c59f', roughness: 0.78, flatShading: true });
  const matSail = new THREE.MeshStandardMaterial({ color: '#f7eedc', roughness: 0.85, side: THREE.DoubleSide });

  disposables.push(
    matCliff, matDeepWall, matMoss, matWood, matDriftwood, matShellRoof, matCoralRoof,
    matPlaster, matWindow, matLantern, matLagoon, matGold, matSkin, matSail
  );

  const geoRock = new THREE.DodecahedronGeometry(1.0, 1);
  const geoBox = new THREE.BoxGeometry(1, 1, 1);
  const geoCyl = new THREE.CylinderGeometry(0.3, 0.35, 1, 6);
  const geoOct = new THREE.OctahedronGeometry(0.2, 0);
  disposables.push(geoRock, geoBox, geoCyl, geoOct);

  // =========================================================================
  // 1. CAVERN SHELL, ARCHWAY & SUBTERRANEAN LAGOON
  // =========================================================================
  const arch = new THREE.Mesh(new THREE.TorusGeometry(4.4, 1.35, 7, 14, Math.PI), matCliff);
  arch.position.set(0, 0.5, -0.2);
  group.add(arch);

  // Lagoon water floor spanning the grotto
  const lagoon = new THREE.Mesh(new THREE.PlaneGeometry(19, 26), matLagoon);
  lagoon.rotation.x = -Math.PI / 2;
  lagoon.position.set(0, -0.18, 12.0);
  group.add(lagoon);

  // Solid dry stone & boardwalk floor deck so players walk smoothly across the village
  const boardwalkMain = new THREE.Mesh(geoBox, matDriftwood);
  boardwalkMain.scale.set(4.4, 0.22, 22.5);
  boardwalkMain.position.set(0, 0.02, 10.6);
  boardwalkMain.receiveShadow = true;
  group.add(boardwalkMain);

  const plazaDeck = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 7.2, 0.24, 12), matDriftwood);
  plazaDeck.position.set(0, 0.02, 13.8);
  plazaDeck.receiveShadow = true;
  group.add(plazaDeck);

  // Stilt pilings beneath the boardwalk & plaza
  for (const [px, pz] of [[-2.0, 3], [2.0, 3], [-2.0, 7], [2.0, 7], [-5.8, 12], [5.8, 12], [-5.8, 16], [5.8, 16]]) {
    const pile = new THREE.Mesh(geoCyl, matWood);
    pile.scale.set(0.55, 1.2, 0.55);
    pile.position.set(px, -0.35, pz);
    group.add(pile);
  }

  // Vaulted rocky walls & ceiling ribs
  const sections = [
    { z: 1.5, halfW: 4.8, roofY: 6.2 },
    { z: 5.0, halfW: 5.2, roofY: 6.8 },
    { z: 9.0, halfW: 7.6, roofY: 8.6 },
    { z: 13.5, halfW: 8.6, roofY: 9.2 },
    { z: 17.8, halfW: 8.2, roofY: 8.8 },
    { z: 21.5, halfW: 6.0, roofY: 7.4 }
  ];

  sections.forEach((sec, idx) => {
    for (const side of [-1, 1]) {
      const wallLow = new THREE.Mesh(geoRock, idx % 2 === 0 ? matDeepWall : matCliff);
      wallLow.position.set(side * (sec.halfW + 1.2), 2.4, sec.z);
      wallLow.scale.set(2.5, 3.4, 3.0);
      wallLow.rotation.y = idx * 0.8 + side;
      group.add(wallLow);

      const wallHigh = new THREE.Mesh(geoRock, matDeepWall);
      wallHigh.position.set(side * (sec.halfW * 0.88 + 0.6), sec.roofY - 1.3, sec.z);
      wallHigh.scale.set(2.8, 2.7, 3.1);
      wallHigh.rotation.z = side * 0.34;
      group.add(wallHigh);

      addLocalCollider(side * (sec.halfW + 0.25), sec.z, 1.65);
    }

    const ceiling = new THREE.Mesh(geoRock, matDeepWall);
    ceiling.position.set(0, sec.roofY + 1.4, sec.z);
    ceiling.scale.set(sec.halfW + 2.4, 2.2, 3.4);
    group.add(ceiling);

    const outerHill = new THREE.Mesh(geoRock, idx % 2 === 0 ? matMoss : matCliff);
    outerHill.position.set(0, sec.roofY + 3.0, sec.z);
    outerHill.scale.set(sec.halfW + 3.8, 2.0, 3.8);
    group.add(outerHill);
  });

  // Back cavern wall
  for (const bx of [-3.8, 0, 3.8]) {
    const back = new THREE.Mesh(geoRock, matDeepWall);
    back.position.set(bx, 3.5, 24.4);
    back.scale.set(3.4, 4.8, 2.6);
    group.add(back);
    addLocalCollider(bx, 23.8, 1.7);
  }

  // =========================================================================
  // 2. TIDEWATER VILLAGE: 3 DRIFTWOOD & SHELL COTTAGES
  // =========================================================================
  function buildGrottoCottage(lx, lz, rotY, roofMat) {
    const cg = new THREE.Group();
    cg.position.set(lx, 0.14, lz);
    cg.rotation.y = rotY;

    const walls = new THREE.Mesh(geoBox, matPlaster);
    walls.scale.set(3.1, 2.2, 2.6);
    walls.position.y = 1.1;
    walls.castShadow = shadows;
    const trim = new THREE.Mesh(geoBox, matWood);
    trim.scale.set(3.22, 0.28, 2.72);
    trim.position.y = 0.18;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.55, 1.65, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 2.95;
    roof.castShadow = shadows;

    const door = new THREE.Mesh(geoBox, matWood);
    door.scale.set(0.75, 1.35, 0.12);
    door.position.set(0, 0.72, 1.31);

    const winL = new THREE.Mesh(geoBox, matWindow);
    winL.scale.set(0.52, 0.52, 0.1);
    winL.position.set(-0.92, 1.25, 1.31);
    const winR = winL.clone();
    winR.position.x = 0.92;

    const porchLantern = new THREE.Mesh(geoOct, matLantern);
    porchLantern.position.set(0.68, 1.62, 1.52);

    cg.add(walls, trim, roof, door, winL, winR, porchLantern);
    group.add(cg);
    addLocalCollider(lx, lz, 1.9);
  }

  buildGrottoCottage(-5.4, 10.6, 0.85, matShellRoof);
  buildGrottoCottage(5.4, 11.2, -0.95, matCoralRoof);
  buildGrottoCottage(-4.8, 18.2, 2.35, matShellRoof);

  // =========================================================================
  // 3. GROTTO MARKET STALL, HEALING TIDE FOUNTAIN, HIDDEN CHEST & LANTERNS
  // =========================================================================
  const stall = new THREE.Group();
  stall.position.set(4.8, 0.14, 16.8);
  stall.rotation.y = -2.2;
  const counter = new THREE.Mesh(geoBox, matDriftwood);
  counter.scale.set(2.8, 0.92, 1.15);
  counter.position.y = 0.46;
  const awning = new THREE.Mesh(geoBox, matSail);
  awning.scale.set(3.2, 0.12, 1.65);
  awning.position.set(0, 2.35, 0.1);
  awning.rotation.x = 0.16;
  const stripe = new THREE.Mesh(geoBox, matCoralRoof);
  stripe.scale.set(3.24, 0.14, 0.5);
  stripe.position.set(0, 2.36, 0.1);
  stripe.rotation.x = 0.16;
  for (const px of [-1.3, 1.3]) {
    const p = new THREE.Mesh(geoCyl, matWood);
    p.scale.set(0.28, 2.4, 0.28);
    p.position.set(px, 1.2, -0.42);
    stall.add(p);
  }
  stall.add(counter, awning, stripe);
  group.add(stall);
  addLocalCollider(4.8, 16.8, 1.5);

  interactables.push({
    id: 'wf_grotto_market',
    type: 'grotto_trade',
    label: 'Tidewater Market (Swap 2 Sunberries → 1 Tide Pearl + 1 Frostberry)',
    pos: wfLocalToWorld(4.2, 0.9, 16.2),
    range: 3.8,
    mesh: stall,
    available: true
  });

  // Central Healing Tide Fountain in the Grotto Plaza (0, 0.14, 13.8)
  const fountain = new THREE.Group();
  fountain.position.set(0, 0.14, 13.8);
  const fBasin = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.26, 7, 16), matCliff);
  fBasin.rotation.x = Math.PI / 2;
  fBasin.position.y = 0.35;
  const fWater = new THREE.Mesh(new THREE.CircleGeometry(1.55, 16), matLagoon);
  fWater.rotation.x = -Math.PI / 2;
  fWater.position.y = 0.42;
  const fSpire = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.75, 6), matShellRoof);
  fSpire.position.y = 0.95;
  const fGem = new THREE.Mesh(geoOct, matLantern);
  fGem.scale.setScalar(1.4);
  fGem.position.y = 2.15;
  fountain.add(fBasin, fWater, fSpire, fGem);
  group.add(fountain);
  addLocalCollider(0, 13.8, 1.75);

  interactables.push({
    id: 'wf_tide_fountain',
    type: 'moonpool',
    label: 'Sip from Tidewater Fountain (Heal All Dragons & Stamina)',
    pos: wfLocalToWorld(0, 0.8, 13.8),
    range: 3.9,
    mesh: fountain,
    available: true
  });

  // Hidden Pearl Chest at the back grotto alcove (0.4, 0.14, 21.4)
  const chest = new THREE.Group();
  chest.position.set(0.4, 0.14, 21.4);
  const cBase = new THREE.Mesh(geoBox, matWood);
  cBase.scale.set(1.05, 0.62, 0.72);
  cBase.position.y = 0.31;
  const cLid = new THREE.Mesh(geoBox, matGold);
  cLid.scale.set(1.1, 0.2, 0.76);
  cLid.position.y = 0.68;
  chest.add(cBase, cLid);
  group.add(chest);

  interactables.push({
    id: 'wf_grotto_chest',
    type: 'chest',
    label: 'Open Tidewater Treasure Chest',
    rewards: [
      { itemId: 'tide_pearl', qty: 2 },
      { itemId: 'honey_apple', qty: 2 },
      { itemId: 'driftwood', qty: 3 }
    ],
    pos: wfLocalToWorld(0.4, 0.6, 21.4),
    mesh: chest,
    visual: cLid,
    available: true,
    respawnTimer: 0,
    respawnDuration: 150,
    popTimer: 0
  });

  // 2 Tidewater Village NPCs (Captain Coral & Nori the Pearl Diver)
  const npcList = [];
  const grottoNpcs = [
    {
      id: 'wf_npc_coral',
      name: 'Captain Coral',
      lx: -2.4,
      lz: 11.4,
      robe: '#2f7f8f',
      accent: '#f0c25b',
      message: 'Captain Coral: "Welcome to Tidewater Village! Our grotto nest hatches Water & Frost eggs at 2x speed!"'
    },
    {
      id: 'wf_npc_nori',
      name: 'Nori the Pearl Diver',
      lx: 2.6,
      lz: 15.6,
      robe: '#d96e59',
      accent: '#9cf5ff',
      message: 'Nori: "Trade fresh Sunberries at our Market Stall for Tide Pearls, or dip in the Fountain to heal your brood!"'
    }
  ];

  for (const n of grottoNpcs) {
    const ng = new THREE.Group();
    ng.position.set(n.lx, 0.14, n.lz);
    const rMat = new THREE.MeshStandardMaterial({ color: n.robe, roughness: 0.85, flatShading: true });
    const aMat = new THREE.MeshStandardMaterial({ color: n.accent, roughness: 0.7, flatShading: true });
    disposables.push(rMat, aMat);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.95, 8), rMat);
    body.position.y = 0.72;
    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 1), matSkin);
    head.position.y = 1.48;
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.42, 7), aMat);
    hat.position.y = 1.88;
    const marker = new THREE.Mesh(geoOct, matLantern);
    marker.position.y = 2.42;
    ng.add(body, head, hat, marker);
    group.add(ng);
    addLocalCollider(n.lx, n.lz, 0.6);
    npcList.push({ marker, phase: npcList.length * 1.3 });

    interactables.push({
      id: n.id,
      type: 'signpost',
      label: `Talk to ${n.name}`,
      message: n.message,
      pos: wfLocalToWorld(n.lx, 1.0, n.lz),
      range: 3.6,
      mesh: ng,
      available: true
    });
  }

  // Hanging Aqua-Lanterns & Interior Lighting
  const lanterns = [];
  for (const [lx, ly, lz] of [[-2.4, 4.2, 4.0], [2.4, 4.2, 4.0], [-4.2, 5.2, 13.5], [4.2, 5.2, 13.5], [0, 5.0, 19.2]]) {
    const l = new THREE.Mesh(geoOct, matLantern);
    l.scale.setScalar(1.25);
    l.position.set(lx, ly, lz);
    group.add(l);
    lanterns.push(l);
  }

  const lightEntry = new THREE.PointLight('#9cf5ff', 1.7, 16, 1.6);
  lightEntry.position.set(0, 4.0, 4.5);
  const lightPlaza = new THREE.PointLight('#ffe0a8', 2.2, 24, 1.5);
  lightPlaza.position.set(0, 5.4, 13.8);
  const lightBack = new THREE.PointLight('#7ce6f5', 1.6, 16, 1.6);
  lightBack.position.set(0, 4.2, 20.5);
  group.add(lightEntry, lightPlaza, lightBack);

  function harvestNode(node) {
    if (!node.available) return false;
    node.available = false;
    node.respawnTimer = node.respawnDuration || 120;
    node.popTimer = 0.28;
    if (node.visual) node.visual.visible = false;
    return true;
  }

  function update(elapsed, dt = 0.016) {
    fGem.rotation.y = elapsed * 1.4;
    fGem.position.y = 2.15 + Math.sin(elapsed * 2.2) * 0.14;

    for (let i = 0; i < lanterns.length; i++) {
      lanterns[i].position.y += Math.sin(elapsed * 1.8 + i) * 0.002;
      lanterns[i].rotation.y = elapsed * 0.9 + i;
    }
    for (const n of npcList) {
      n.marker.position.y = 2.42 + Math.sin(elapsed * 3.0 + n.phase) * 0.12;
      n.marker.rotation.y = elapsed * 1.8;
    }

    for (const node of interactables) {
      if (node.type !== 'chest') continue;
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
        const s = 1 + Math.sin((node.popTimer / 0.32) * Math.PI) * 0.15;
        node.mesh.scale.setScalar(s);
      }
    }
  }

  function dispose() {
    for (const d of disposables) d.dispose();
  }

  return { group, colliders, interactables, harvestNode, update, dispose };
}
