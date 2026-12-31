// @broodisle-overhaul-p8p9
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
  const matCliff = new THREE.MeshStandardMaterial({ color: '#5c696e', roughness: 0.94, flatShading: true });
  const matDeepWall = new THREE.MeshStandardMaterial({ color: '#374750', roughness: 0.94, flatShading: true });
  const matMoss = new THREE.MeshStandardMaterial({ color: '#539959', roughness: 0.9, flatShading: true });
  const matWood = new THREE.MeshStandardMaterial({ color: '#785035', roughness: 0.9, flatShading: true });
  const matDriftwood = new THREE.MeshStandardMaterial({ color: '#b89474', roughness: 0.88, flatShading: true });
  const matRope = new THREE.MeshStandardMaterial({ color: '#dbc08a', roughness: 0.92, flatShading: true });
  const matShellRoof = new THREE.MeshStandardMaterial({ color: '#4a9eb0', roughness: 0.68, flatShading: true });
  const matCoralRoof = new THREE.MeshStandardMaterial({ color: '#e07a64', roughness: 0.74, flatShading: true });
  const matPlaster = new THREE.MeshStandardMaterial({ color: '#f3ead9', roughness: 0.88, flatShading: true });
  const matDark = new THREE.MeshStandardMaterial({ color: '#272b33', roughness: 0.65, flatShading: true });
  const matWindow = new THREE.MeshStandardMaterial({
    color: '#ffe8a3',
    emissive: '#f5a942',
    emissiveIntensity: 0.92,
    roughness: 0.28
  });
  const matLantern = new THREE.MeshStandardMaterial({
    color: '#9cf5ff',
    emissive: '#35b5cc',
    emissiveIntensity: 0.95,
    roughness: 0.22
  });
  const matPearl = new THREE.MeshStandardMaterial({
    color: '#e6fcff',
    emissive: '#6ad2e6',
    emissiveIntensity: 0.55,
    roughness: 0.18
  });
  const matLagoon = new THREE.MeshStandardMaterial({
    color: '#3ebfd4',
    emissive: '#17677d',
    emissiveIntensity: 0.44,
    roughness: 0.15,
    metalness: 0.14,
    transparent: true,
    opacity: 0.88
  });
  const matSpray = new THREE.MeshBasicMaterial({
    color: '#dffbff',
    transparent: true,
    opacity: 0.65
  });
  const matGold = new THREE.MeshStandardMaterial({ color: '#edb852', roughness: 0.45, metalness: 0.26, flatShading: true });
  const matSkin = new THREE.MeshStandardMaterial({ color: '#f4c59f', roughness: 0.78, flatShading: true });
  const matSail = new THREE.MeshStandardMaterial({ color: '#f7eedc', roughness: 0.85, side: THREE.DoubleSide });

  disposables.push(
    matCliff, matDeepWall, matMoss, matWood, matDriftwood, matRope, matShellRoof, matCoralRoof,
    matPlaster, matDark, matWindow, matLantern, matPearl, matLagoon, matSpray, matGold, matSkin, matSail
  );

  const geoRock = new THREE.DodecahedronGeometry(1.0, 1);
  const geoBox = new THREE.BoxGeometry(1, 1, 1);
  const geoCyl = new THREE.CylinderGeometry(0.3, 0.35, 1, 6);
  const geoOct = new THREE.OctahedronGeometry(0.2, 0);
  const geoArm = new THREE.CapsuleGeometry(0.08, 0.3, 4, 5);
  const geoEye = new THREE.SphereGeometry(0.04, 5, 4);
  disposables.push(geoRock, geoBox, geoCyl, geoOct, geoArm, geoEye);

  // =========================================================================
  // 1. CAVERN SHELL, ROPE-RAILED STILT BOARDWALK & LAGOON
  // =========================================================================
  const arch = new THREE.Mesh(new THREE.TorusGeometry(4.4, 1.35, 7, 14, Math.PI), matCliff);
  arch.position.set(0, 0.5, -0.2);
  group.add(arch);

  const lagoon = new THREE.Mesh(new THREE.PlaneGeometry(19, 26), matLagoon);
  lagoon.rotation.x = -Math.PI / 2;
  lagoon.position.set(0, -0.18, 12.0);
  group.add(lagoon);

  // Planked boardwalk & central circular plaza deck
  const boardwalkMain = new THREE.Mesh(geoBox, matDriftwood);
  boardwalkMain.scale.set(4.5, 0.22, 22.5);
  boardwalkMain.position.set(0, 0.02, 10.6);
  boardwalkMain.receiveShadow = true;
  group.add(boardwalkMain);

  // Cross-plank accent strips along the entry walkway
  for (let z = 0.8; z <= 8.2; z += 1.45) {
    const strip = new THREE.Mesh(geoBox, matWood);
    strip.scale.set(4.55, 0.04, 0.16);
    strip.position.set(0, 0.14, z);
    group.add(strip);
  }

  const plazaDeck = new THREE.Mesh(new THREE.CylinderGeometry(6.9, 7.3, 0.24, 14), matDriftwood);
  plazaDeck.position.set(0, 0.02, 13.8);
  plazaDeck.receiveShadow = true;
  group.add(plazaDeck);

  // Rope-railed boardwalk posts along the entry pier
  for (const side of [-1, 1]) {
    for (const pz of [1.6, 4.4, 7.2]) {
      const post = new THREE.Mesh(geoCyl, matWood);
      post.scale.set(0.38, 1.55, 0.38);
      post.position.set(side * 2.18, 0.42, pz);
      group.add(post);
    }
    const ropeRail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 5.8, 5), matRope);
    ropeRail.rotation.x = Math.PI / 2;
    ropeRail.position.set(side * 2.18, 0.96, 4.4);
    group.add(ropeRail);
  }

  for (const [px, pz] of [[-5.8, 12], [5.8, 12], [-5.8, 16], [5.8, 16]]) {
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

  for (const bx of [-3.8, 0, 3.8]) {
    const back = new THREE.Mesh(geoRock, matDeepWall);
    back.position.set(bx, 3.5, 24.4);
    back.scale.set(3.4, 4.8, 2.6);
    group.add(back);
    addLocalCollider(bx, 23.8, 1.7);
  }

  // =========================================================================
  // 2. 3 COASTAL PORTHOLE COTTAGES (Driftwood Trim, Life Rings & Porch Lamps)
  // =========================================================================
  function buildGrottoCottage(lx, lz, rotY, roofMat) {
    const cg = new THREE.Group();
    cg.position.set(lx, 0.14, lz);
    cg.rotation.y = rotY;

    const walls = new THREE.Mesh(geoBox, matPlaster);
    walls.scale.set(3.15, 2.25, 2.65);
    walls.position.y = 1.12;
    walls.castShadow = shadows;

    const baseTrim = new THREE.Mesh(geoBox, matWood);
    baseTrim.scale.set(3.28, 0.3, 2.78);
    baseTrim.position.y = 0.16;

    // Corner driftwood pillars
    for (const [bx, bz] of [[-1.56, -1.3], [1.56, -1.3], [-1.56, 1.3], [1.56, 1.3]]) {
      const col = new THREE.Mesh(geoBox, matWood);
      col.scale.set(0.16, 2.28, 0.16);
      col.position.set(bx, 1.14, bz);
      cg.add(col);
    }

    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.65, 1.75, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 3.05;
    roof.castShadow = shadows;
    const roofFinial = new THREE.Mesh(geoOct, matLantern);
    roofFinial.position.y = 4.02;

    // Arched coastal door & timber awning
    const door = new THREE.Mesh(geoBox, matWood);
    door.scale.set(0.78, 1.38, 0.12);
    door.position.set(0, 0.72, 1.34);
    const doorAwning = new THREE.Mesh(geoBox, matDriftwood);
    doorAwning.scale.set(1.2, 0.1, 0.55);
    doorAwning.position.set(0, 1.54, 1.54);
    doorAwning.rotation.x = 0.22;

    // Round brass-rimmed ship porthole windows
    for (const side of [-1, 1]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 6, 12), matGold);
      rim.position.set(side * 0.96, 1.28, 1.35);
      const glass = new THREE.Mesh(new THREE.CircleGeometry(0.28, 12), matWindow);
      glass.position.set(side * 0.96, 1.28, 1.36);
      cg.add(rim, glass);
    }

    // Coastal buoy ring & glowing aqua porch lantern
    const buoy = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.07, 6, 12), matCoralRoof);
    buoy.position.set(-1.12, 0.74, 1.36);
    const porchLantern = new THREE.Mesh(geoOct, matLantern);
    porchLantern.position.set(0.72, 1.68, 1.58);

    cg.add(walls, baseTrim, roof, roofFinial, door, doorAwning, buoy, porchLantern);
    group.add(cg);
    addLocalCollider(lx, lz, 1.92);
  }

  buildGrottoCottage(-5.4, 10.6, 0.85, matShellRoof);
  buildGrottoCottage(5.4, 11.2, -0.95, matCoralRoof);
  buildGrottoCottage(-4.8, 18.2, 2.35, matShellRoof);

  // =========================================================================
  // 3. TIDEWATER MARKET STALL (Pearl Baskets & Shells) & TIERED TIDE FOUNTAIN
  // =========================================================================
  const stall = new THREE.Group();
  stall.position.set(4.8, 0.14, 16.8);
  stall.rotation.y = -2.2;
  const counter = new THREE.Mesh(geoBox, matDriftwood);
  counter.scale.set(2.9, 0.94, 1.18);
  counter.position.y = 0.47;
  const counterTop = new THREE.Mesh(geoBox, matWood);
  counterTop.scale.set(3.04, 0.1, 1.28);
  counterTop.position.y = 0.96;
  const awning = new THREE.Mesh(geoBox, matSail);
  awning.scale.set(3.3, 0.12, 1.72);
  awning.position.set(0, 2.42, 0.1);
  awning.rotation.x = 0.16;
  const stripe = new THREE.Mesh(geoBox, matCoralRoof);
  stripe.scale.set(3.34, 0.14, 0.54);
  stripe.position.set(0, 2.43, 0.1);
  stripe.rotation.x = 0.16;
  for (const px of [-1.34, 1.34]) {
    const p = new THREE.Mesh(geoCyl, matWood);
    p.scale.set(0.28, 2.46, 0.28);
    p.position.set(px, 1.22, -0.44);
    stall.add(p);
  }
  // Display pearl basket & glowing pearls on the counter
  const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.28, 0.26, 8), matRope);
  basket.position.set(-0.65, 1.12, 0.12);
  for (const [px, pz] of [[-0.72, 0.1], [-0.58, 0.14], [0.55, 0.08]]) {
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 6), matPearl);
    pearl.position.set(px, 1.26, pz);
    stall.add(pearl);
  }
  const stallLantern = new THREE.Mesh(geoOct, matLantern);
  stallLantern.position.set(1.25, 2.08, 0.52);
  stall.add(counter, counterTop, awning, stripe, basket, stallLantern);
  group.add(stall);
  addLocalCollider(4.8, 16.8, 1.52);

  interactables.push({
    id: 'wf_grotto_market',
    type: 'grotto_trade',
    label: 'Tidewater Market (Swap 2 Sunberries → 1 Tide Pearl + 1 Frostberry)',
    pos: wfLocalToWorld(4.2, 0.9, 16.2),
    range: 3.8,
    mesh: stall,
    available: true
  });

  // Tiered Healing Tide Fountain with animated sparkling water jets (0, 0.14, 13.8)
  const fountain = new THREE.Group();
  fountain.position.set(0, 0.14, 13.8);
  const fBasin = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.28, 7, 18), matCliff);
  fBasin.rotation.x = Math.PI / 2;
  fBasin.position.y = 0.36;
  const fWater = new THREE.Mesh(new THREE.CircleGeometry(1.65, 18), matLagoon);
  fWater.rotation.x = -Math.PI / 2;
  fWater.position.y = 0.44;
  const fTier2 = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.65, 0.32, 10), matShellRoof);
  fTier2.position.y = 1.15;
  const fSpire = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.95, 7), matShellRoof);
  fSpire.position.y = 1.05;
  const fGem = new THREE.Mesh(geoOct, matLantern);
  fGem.scale.setScalar(1.45);
  fGem.position.y = 2.42;

  const fountainDrops = [];
  for (let i = 0; i < 6; i++) {
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.11, 5, 4), matSpray);
    drop.userData = { angle: (i / 6) * Math.PI * 2, phase: i / 6 };
    fountain.add(drop);
    fountainDrops.push(drop);
  }
  fountain.add(fBasin, fWater, fTier2, fSpire, fGem);
  group.add(fountain);
  addLocalCollider(0, 13.8, 1.82);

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
  cBase.scale.set(1.08, 0.64, 0.74);
  cBase.position.y = 0.32;
  const cLid = new THREE.Mesh(geoBox, matGold);
  cLid.scale.set(1.12, 0.22, 0.78);
  cLid.position.y = 0.7;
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

  // =========================================================================
  // 4. 2 ARTICULATED TIDEWATER NPCs (Captain Coral & Nori the Pearl Diver)
  // =========================================================================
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

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.96, 8), rMat);
    body.position.y = 0.72;
    const scarf = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.44, 0.24, 8), aMat);
    scarf.position.y = 1.08;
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
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.44, 7), aMat);
    hat.position.y = 1.9;
    const marker = new THREE.Mesh(geoOct, matLantern);
    marker.position.y = 2.48;

    ng.add(body, scarf, head, eyeL, eyeR, armL, armR, hat, marker);
    group.add(ng);
    addLocalCollider(n.lx, n.lz, 0.6);
    npcList.push({ marker, armR, phase: npcList.length * 1.3 });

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

  const lightEntry = new THREE.PointLight('#9cf5ff', 1.75, 16, 1.6);
  lightEntry.position.set(0, 4.0, 4.5);
  const lightPlaza = new THREE.PointLight('#ffe0a8', 2.3, 25, 1.5);
  lightPlaza.position.set(0, 5.5, 13.8);
  const lightBack = new THREE.PointLight('#7ce6f5', 1.65, 16, 1.6);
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
    fGem.rotation.y = elapsed * 1.45;
    fGem.position.y = 2.42 + Math.sin(elapsed * 2.2) * 0.14;

    for (const d of fountainDrops) {
      const t = (elapsed * 0.9 + d.userData.phase) % 1;
      const r = 0.2 + t * 1.15;
      const y = 2.05 - t * t * 1.65 + Math.sin(t * Math.PI) * 0.35;
      d.position.set(Math.cos(d.userData.angle) * r, y, Math.sin(d.userData.angle) * r);
      d.scale.setScalar(Math.sin(t * Math.PI) * 1.1 + 0.1);
    }

    for (let i = 0; i < lanterns.length; i++) {
      lanterns[i].rotation.y = elapsed * 0.9 + i;
    }
    for (const n of npcList) {
      n.marker.position.y = 2.48 + Math.sin(elapsed * 3.0 + n.phase) * 0.12;
      n.marker.rotation.y = elapsed * 1.8;
      n.armR.rotation.x = Math.sin(elapsed * 2.1 + n.phase) * 0.12;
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
