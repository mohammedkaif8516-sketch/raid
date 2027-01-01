// @fix-zfight-forest
// @broodisle-phase14-overhaul
import * as THREE from 'three';
import { getTerrainHeight } from './terrain.js';

export const FOREST_CENTER = { x: -10, z: 158, radius: 68 };
export const FOREST_FAIRY_RING_WORLD = { x: -34, y: 2.8, z: 152 };
export const HOME_FAIRY_RING_WORLD = { x: -16, z: 14 };

export const FOREST_BLESSINGS = [
  {
    id: 'swiftwing',
    name: 'Swiftwing Blessing',
    icon: '🍃',
    cost: [
      { itemId: 'wisp_essence', qty: 2 },
      { itemId: 'honey_apple', qty: 1 }
    ],
    desc: 'Refills 100% Stamina, grants +60 XP, and permanently marks your dragon with Swiftwing (+Flight Grace).'
  },
  {
    id: 'heartwood',
    name: 'Heartwood Blessing',
    icon: '💚',
    cost: [
      { itemId: 'wisp_essence', qty: 2 },
      { itemId: 'moonshroom', qty: 1 }
    ],
    desc: 'Permanently boosts Max HP (+25), restores 100% HP, and grants +20 Bond.'
  },
  {
    id: 'starweaver',
    name: 'Starweaver Blessing',
    icon: '✨',
    cost: [
      { itemId: 'wisp_essence', qty: 3 },
      { itemId: 'starlight_shard', qty: 1 }
    ],
    desc: 'Grants +140 XP, +30 Bond, and attunes your dragon with Starweaver aura.'
  }
];

const RUNE_STONE_OFFSETS = [
  { id: 'rune_glade', name: 'Glade Rune Stone', dx: -22, dz: -24 },
  { id: 'rune_brook', name: 'Brook Rune Stone', dx: -28, dz: 18 },
  { id: 'rune_ruins', name: 'Ruins Rune Stone', dx: 26, dz: 16 }
];

const WISP_OFFSETS = [
  { id: 'wisp_1', dx: -12, dy: 2.0, dz: -32 },
  { id: 'wisp_2', dx: 14, dy: 2.2, dz: -26 },
  { id: 'wisp_3', dx: -26, dy: 1.9, dz: -4 },
  { id: 'wisp_4', dx: -18, dy: 2.1, dz: 14 },
  { id: 'wisp_5', dx: 8, dy: 2.4, dz: 24 },
  { id: 'wisp_6', dx: 24, dy: 2.2, dz: 6 },
  { id: 'wisp_7', dx: 18, dy: 2.6, dz: -10 },
  { id: 'wisp_8', dx: 0, dy: 7.4, dz: -2 }
];

export function createMagicalForest(preset, initialForestState = {}) {
  const group = new THREE.Group();
  const islandGroup = new THREE.Group();
  islandGroup.position.set(FOREST_CENTER.x, 2.6, FOREST_CENTER.z);
  group.add(islandGroup);

  const colliders = [];
  const interactables = [];
  const disposables = [];
  const ambientMotes = [];
  const shadows = preset.shadowsEnabled;
  const isMobile = typeof window !== 'undefined' && (window.innerWidth <= 1024 || window.innerHeight <= 540);
  const lowDetail = !shadows || isMobile;

  const addLocalCollider = (dx, dz, r) => {
    colliders.push({ x: FOREST_CENTER.x + dx, z: FOREST_CENTER.z + dz, r });
  };

  // Enchanted Storybook Forest Palette (soft, non-blinding bioluminescence)
  const matMoss = new THREE.MeshStandardMaterial({ color: '#33694e', roughness: 0.92, flatShading: true });
  const matMossDeep = new THREE.MeshStandardMaterial({ color: '#244d3b', roughness: 0.94, flatShading: true });
  const matSilverBark = new THREE.MeshStandardMaterial({ color: '#948ea3', roughness: 0.88, flatShading: true });
  const matAncientBark = new THREE.MeshStandardMaterial({ color: '#594239', roughness: 0.92, flatShading: true });
  const matWood = new THREE.MeshStandardMaterial({ color: '#7d563c', roughness: 0.88, flatShading: true });
  const matWoodDark = new THREE.MeshStandardMaterial({ color: '#4f3628', roughness: 0.9, flatShading: true });
  const matStone = new THREE.MeshStandardMaterial({ color: '#7e828f', roughness: 0.9, flatShading: true });
  const matStoneDark = new THREE.MeshStandardMaterial({ color: '#50535e', roughness: 0.92, flatShading: true });
  const matCanopyTeal = new THREE.MeshStandardMaterial({ color: '#389176', roughness: 0.84, flatShading: true });
  const matCanopyEmerald = new THREE.MeshStandardMaterial({ color: '#48a86f', roughness: 0.84, flatShading: true });
  const matCanopyViolet = new THREE.MeshStandardMaterial({
    color: '#7f6bc4',
    emissive: '#3b2b73',
    emissiveIntensity: 0.24,
    roughness: 0.78,
    flatShading: true
  });
  const matBrook = new THREE.MeshStandardMaterial({
    color: '#3ec7d4',
    emissive: '#166675',
    emissiveIntensity: 0.36,
    roughness: 0.16,
    transparent: true,
    opacity: 0.88
  , polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const matRuneGlow = new THREE.MeshStandardMaterial({
    color: '#b8f7ff',
    emissive: '#45c4d6',
    emissiveIntensity: 0.72,
    roughness: 0.25
  });
  const matRuneDormant = new THREE.MeshStandardMaterial({
    color: '#6b6f7a',
    emissive: '#1f222b',
    emissiveIntensity: 0.15,
    roughness: 0.7
  });
  const matFairyCap = new THREE.MeshStandardMaterial({
    color: '#b88ef5',
    emissive: '#5e35a8',
    emissiveIntensity: 0.36,
    roughness: 0.48,
    flatShading: true
  });
  const matGold = new THREE.MeshStandardMaterial({ color: '#f0c45e', roughness: 0.42, metalness: 0.26, flatShading: true });
  const matLantern = new THREE.MeshStandardMaterial({
    color: '#ffeaa8',
    emissive: '#f5a942',
    emissiveIntensity: 0.88,
    roughness: 0.28
  });
  const matSkin = new THREE.MeshStandardMaterial({ color: '#f4c7a3', roughness: 0.78, flatShading: true });
  const matDark = new THREE.MeshStandardMaterial({ color: '#272933', roughness: 0.65, flatShading: true });
  const matWisp = new THREE.MeshBasicMaterial({ color: '#c4fbff', transparent: true, opacity: 0.92 });
  const matWispHalo = new THREE.MeshBasicMaterial({ color: '#86efac', transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false });
  const matFern = new THREE.MeshStandardMaterial({
    color: '#6be3b5',
    emissive: '#227a61',
    emissiveIntensity: 0.34,
    roughness: 0.6,
    flatShading: true
  });
  const matLotus = new THREE.MeshStandardMaterial({ color: '#ffd1e3', emissive: '#b55a82', emissiveIntensity: 0.24, roughness: 0.65, flatShading: true });
  const matMote = new THREE.MeshBasicMaterial({ color: '#d9ffe6', transparent: true, opacity: 0.7 });

  disposables.push(
    matMoss, matMossDeep, matSilverBark, matAncientBark, matWood, matWoodDark, matStone, matStoneDark,
    matCanopyTeal, matCanopyEmerald, matCanopyViolet, matBrook, matRuneGlow, matRuneDormant,
    matFairyCap, matGold, matLantern, matSkin, matDark, matWisp, matWispHalo, matFern, matLotus, matMote
  );

  // =========================================================================
  // 1. MASSIVE 68m FOREST ISLAND PLATEAU & WHISPERING BROOK
  // =========================================================================
  const baseTop = new THREE.Mesh(new THREE.CylinderGeometry(62, 70, 5.2, 24), matMoss);
  baseTop.position.y = -2.85;
  baseTop.receiveShadow = true;
  const baseRim = new THREE.Mesh(new THREE.CylinderGeometry(67, 74, 3.0, 22), matMossDeep);
  baseRim.position.y = -4.3;
  islandGroup.add(baseTop, baseRim);

  // Winding Whispering Brook with mossy bank borders
  const brookSegs = [
    { x: -18, z: -28, rot: 0.35, len: 22 },
    { x: -24, z: -8, rot: 0.12, len: 22 },
    { x: -22, z: 12, rot: -0.25, len: 22 },
    { x: -14, z: 30, rot: -0.45, len: 20 }
  ];
  for (const seg of brookSegs) {
    const bank = new THREE.Mesh(new THREE.PlaneGeometry(7.2, seg.len + 1), matMossDeep);
    bank.rotation.x = -Math.PI / 2;
    bank.rotation.z = seg.rot;
    bank.position.set(seg.x, 0.14, seg.z);

    const water = new THREE.Mesh(new THREE.PlaneGeometry(5.6, seg.len), matBrook);
    water.rotation.x = -Math.PI / 2;
    water.rotation.z = seg.rot;
    water.position.set(seg.x, 0.20, seg.z);
    islandGroup.add(bank, water);
  }

  // 2 Arched timber bridges with side railing posts crossing the Whispering Brook
  for (const [bx, bz, rot] of [[-23, -10, 0.12], [-21, 14, -0.25]]) {
    const br = new THREE.Group();
    br.position.set(bx, 0.08, bz);
    br.rotation.y = rot;
    for (let i = -3; i <= 3; i++) {
      const archY = Math.cos((i / 3) * (Math.PI * 0.42)) * 0.52;
      const plank = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.14, 2.6), matWood);
      plank.position.set(i * 1.05, archY, 0);
      plank.rotation.z = -i * 0.08;
      plank.receiveShadow = true;
      br.add(plank);
      if (Math.abs(i) === 3 || i === 0) {
        for (const side of [-1.2, 1.2]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.95, 5), matWoodDark);
          post.position.set(i * 1.05, archY + 0.48, side);
          br.add(post);
        }
      }
    }
    islandGroup.add(br);
  }

  // Glowing crystal ferns & brook lilies (trimmed on mobile)
  const fernGeo = new THREE.ConeGeometry(0.35, 0.95, 5);
  const lilyGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.06, 8);
  disposables.push(fernGeo, lilyGeo);
  const fernCount = lowDetail ? 8 : 16;
  for (let i = 0; i < fernCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const fz = -30 + i * (60 / fernCount);
    const fx = -22 + side * 4.2 + Math.sin(i * 1.7) * 1.1;
    const fern = new THREE.Mesh(fernGeo, matFern);
    fern.position.set(fx, 0.45, fz);
    fern.rotation.z = side * -0.22;
    islandGroup.add(fern);
    if (i % 3 === 0) {
      const pad = new THREE.Mesh(lilyGeo, matCanopyEmerald);
      pad.position.set(-22 + Math.sin(i) * 1.2, 0.09, fz);
      const lotus = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), matLotus);
      lotus.position.set(-22 + Math.sin(i) * 1.2, 0.22, fz);
      islandGroup.add(pad, lotus);
    }
  }

  // =========================================================================
  // 2. SUB-ZONE 1: RUNE-GATE GLADE & SYLVAN KEEPER VEYRA
  // =========================================================================
  const gateGroup = new THREE.Group();
  gateGroup.position.set(0, 0, -40);
  for (const side of [-1, 1]) {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.8, 2.8), matStoneDark);
    plinth.position.set(side * 5.2, 0.4, 0);
    const monolith = new THREE.Mesh(new THREE.BoxGeometry(2.1, 7.2, 2.1), matStone);
    monolith.position.set(side * 5.2, 4.0, 0);
    monolith.castShadow = shadows;
    const runeStrip = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5.4, 2.18), matRuneGlow);
    runeStrip.position.set(side * 5.2, 4.0, 0);
    const brazier = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), matLantern);
    brazier.position.set(side * 5.2, 8.2, 0);
    gateGroup.add(plinth, monolith, runeStrip, brazier);
    addLocalCollider(side * 5.2, -40, 1.35);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(13.6, 1.5, 2.4), matStoneDark);
  lintel.position.set(0, 7.9, 0);
  lintel.castShadow = shadows;
  const keystone = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), matRuneGlow);
  keystone.position.set(0, 8.0, 1.25);
  gateGroup.add(lintel, keystone);

  // Glowing floor sigil inside the Rune-Gate Glade
  const gladeSigil = new THREE.Mesh(new THREE.RingGeometry(2.8, 3.2, 20), matWispHalo);
  gladeSigil.rotation.x = -Math.PI / 2;
  gladeSigil.position.set(0, 0.18, 6);
  gateGroup.add(gladeSigil);
  islandGroup.add(gateGroup);

  for (let i = 0; i < 7; i++) {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 0.14, 8), matStone);
    st.position.set(Math.sin(i * 0.6) * 1.4, 0.07, -34 + i * 3.8);
    islandGroup.add(st);
  }

  // Articulated NPC: Sylvan Keeper Veyra (-4.2, 0, -31)
  const veyra = new THREE.Group();
  veyra.position.set(-4.2, 0.04, -31.0);
  const vRobeMat = new THREE.MeshStandardMaterial({ color: '#3b7a68', roughness: 0.85, flatShading: true });
  const vAccMat = new THREE.MeshStandardMaterial({ color: '#b8f7ff', emissive: '#3ea8b8', emissiveIntensity: 0.4, roughness: 0.5 });
  disposables.push(vRobeMat, vAccMat);

  const vBody = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.44, 0.98, 8), vRobeMat);
  vBody.position.y = 0.74;
  const vShawl = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.46, 0.26, 8), vAccMat);
  vShawl.position.y = 1.1;
  const vHead = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 1), matSkin);
  vHead.position.y = 1.5;
  const vEyeL = new THREE.Mesh(new THREE.SphereGeometry(0.04, 5, 4), matDark);
  vEyeL.position.set(-0.1, 1.52, 0.28);
  const vEyeR = vEyeL.clone();
  vEyeR.position.x = 0.1;
  const vCrown = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 5, 12), matGold);
  vCrown.rotation.x = Math.PI / 2;
  vCrown.position.y = 1.76;
  const vStaff = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 2.1, 5), matWood);
  vStaff.position.set(0.46, 1.05, 0.16);
  const vOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), matRuneGlow);
  vOrb.position.set(0.46, 2.16, 0.16);
  const vMarker = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), matLantern);
  vMarker.position.y = 2.55;
  veyra.add(vBody, vShawl, vHead, vEyeL, vEyeR, vCrown, vStaff, vOrb, vMarker);
  islandGroup.add(veyra);
  addLocalCollider(-4.2, -31.0, 0.65);

  interactables.push({
    id: 'interact_veyra',
    type: 'forest_npc',
    label: 'Talk to Sylvan Keeper Veyra',
    pos: new THREE.Vector3(FOREST_CENTER.x - 4.2, 3.6, FOREST_CENTER.z - 31.0),
    range: 4.0,
    mesh: veyra,
    available: true
  });

  // =========================================================================
  // 3. SUB-ZONE 2: ELDER WORLD-TREE (ROOTS, RUNE BANDS & SPIRAL WALKWAY)
  // =========================================================================
  const elderTree = new THREE.Group();
  elderTree.position.set(0, 0, -2);

  const eTrunkLow = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.9, 7.6, 12), matAncientBark);
  eTrunkLow.position.y = 3.8;
  eTrunkLow.castShadow = shadows;
  eTrunkLow.receiveShadow = true;
  const eTrunkHigh = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.5, 6.6, 10), matAncientBark);
  eTrunkHigh.position.y = 10.2;
  eTrunkHigh.castShadow = shadows;
  elderTree.add(eTrunkLow, eTrunkHigh);

  // 6 Sprawling buttress roots & glowing cyan trunk rune bands
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const root = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.15, 4.2, 6), matAncientBark);
    root.position.set(Math.cos(a) * 4.5, 1.0, Math.sin(a) * 4.5);
    root.rotation.z = -Math.cos(a) * 0.85;
    root.rotation.x = Math.sin(a) * 0.85;
    elderTree.add(root);
  }
  const trunkBand = new THREE.Mesh(new THREE.TorusGeometry(4.0, 0.14, 6, 20), matRuneGlow);
  trunkBand.rotation.x = Math.PI / 2;
  trunkBand.position.y = 4.2;
  elderTree.add(trunkBand);

  // Spiraling wooden walkway with railing posts
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 1.75;
    const r = 4.7;
    const step = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.22, 1.45), matWood);
    step.position.set(Math.cos(a) * r, 0.6 + i * 0.52, Math.sin(a) * r);
    step.rotation.y = -a;
    step.receiveShadow = true;
    elderTree.add(step);
    if (i % 2 === 0) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.9, 5), matWoodDark);
      post.position.set(Math.cos(a) * (r + 0.9), 1.05 + i * 0.52, Math.sin(a) * (r + 0.9));
      elderTree.add(post);
    }
  }
  const canopyDeck = new THREE.Mesh(new THREE.CylinderGeometry(6.9, 6.3, 0.36, 14), matWood);
  canopyDeck.position.y = 6.9;
  canopyDeck.receiveShadow = true;
  const deckRuneRing = new THREE.Mesh(new THREE.TorusGeometry(6.5, 0.09, 5, 22), matGold);
  deckRuneRing.rotation.x = Math.PI / 2;
  deckRuneRing.position.y = 7.12;
  elderTree.add(canopyDeck, deckRuneRing);

  const crownSpecs = [
    { x: 0, y: 14.5, z: 0, sx: 11.8, sy: 4.8, sz: 11.8, mat: matCanopyTeal },
    { x: -5.6, y: 12.8, z: 4.2, sx: 6.4, sy: 3.5, sz: 6.4, mat: matCanopyEmerald },
    { x: 5.9, y: 13.0, z: -3.8, sx: 6.6, sy: 3.5, sz: 6.6, mat: matCanopyViolet },
    { x: 0, y: 17.6, z: 0, sx: 7.4, sy: 3.6, sz: 7.4, mat: matCanopyViolet }
  ];
  for (const c of crownSpecs) {
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0, 1), c.mat);
    puff.scale.set(c.sx, c.sy, c.sz);
    puff.position.set(c.x, c.y, c.z);
    puff.castShadow = shadows;
    elderTree.add(puff);
  }

  const canopyLanterns = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const pivot = new THREE.Group();
    pivot.position.set(Math.cos(a) * 8.4, 11.8, Math.sin(a) * 8.4);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 4), matGold);
    cord.position.y = -1.1;
    const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), matLantern);
    lamp.position.y = -2.35;
    pivot.add(cord, lamp);
    elderTree.add(pivot);
    canopyLanterns.push({ pivot, phase: i * 1.05 });
  }

  islandGroup.add(elderTree);
  addLocalCollider(0, -2, 3.8);

  // =========================================================================
  // 4. ANCIENT SILVER-BARKED FOREST TREES
  // =========================================================================
  const sTrunkGeo = new THREE.CylinderGeometry(0.42, 0.74, 5.4, 7);
  const sCrownGeo = new THREE.IcosahedronGeometry(1.0, 1);
  disposables.push(sTrunkGeo, sCrownGeo);

  const treeCoords = [
    [-38, -28], [-46, -12], [-48, 10], [-40, 28], [-22, 44],
    [0, 48], [24, 42], [42, 26], [48, 4], [44, -18], [32, -36],
    [16, -44], [-18, -44], [22, -14], [-12, 26], [14, 28]
  ];
  const treeMats = [matCanopyTeal, matCanopyEmerald, matCanopyViolet];
  treeCoords.forEach(([tx, tz], idx) => {
    const tg = new THREE.Group();
    tg.position.set(tx, 0, tz);
    const tr = new THREE.Mesh(sTrunkGeo, matSilverBark);
    tr.position.y = 2.7;
    tr.castShadow = shadows;
    const cr = new THREE.Mesh(sCrownGeo, treeMats[idx % 3]);
    cr.scale.set(3.3, 2.35, 3.3);
    cr.position.y = 6.3;
    cr.castShadow = shadows;
    const crTop = new THREE.Mesh(sCrownGeo, treeMats[(idx + 1) % 3]);
    crTop.scale.set(2.1, 1.5, 2.1);
    crTop.position.set(0.9, 7.6, -0.6);
    tg.add(tr, cr, crTop);
    islandGroup.add(tg);
    addLocalCollider(tx, tz, 0.9);
  });

  // =========================================================================
  // 5. SUB-ZONE 3: FAIRY RING FAST-TRAVEL (FOREST <-> HOME VILLAGE)
  // =========================================================================
  function buildFairyRing(parent, x, y, z) {
    const fg = new THREE.Group();
    fg.position.set(x, y, z);
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.0, 2.65, 22), matWispHalo);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.18;
    fg.add(ring);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.85, 6), matSilverBark);
      stem.position.set(Math.cos(a) * 2.45, 0.42, Math.sin(a) * 2.45);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.46, 7), matFairyCap);
      cap.position.set(Math.cos(a) * 2.45, 0.96, Math.sin(a) * 2.45);
      fg.add(stem, cap);
    }
    parent.add(fg);
    return { group: fg, ring };
  }

  const forestRing = buildFairyRing(islandGroup, -24, 0.04, -6);
  interactables.push({
    id: 'interact_fairy_ring_forest',
    type: 'fairy_ring',
    destination: 'home',
    label: 'Step into Fairy Ring (Fast-Travel to Home Village)',
    pos: new THREE.Vector3(FOREST_FAIRY_RING_WORLD.x, 3.2, FOREST_FAIRY_RING_WORLD.z),
    range: 3.8,
    mesh: forestRing.group,
    available: true
  });

  const homeRingY = getTerrainHeight(HOME_FAIRY_RING_WORLD.x, HOME_FAIRY_RING_WORLD.z);
  const homeRing = buildFairyRing(group, HOME_FAIRY_RING_WORLD.x, homeRingY + 0.04, HOME_FAIRY_RING_WORLD.z);
  interactables.push({
    id: 'interact_fairy_ring_home',
    type: 'fairy_ring',
    destination: 'forest',
    label: 'Step into Fairy Ring (Fast-Travel to Magical Forest)',
    pos: new THREE.Vector3(HOME_FAIRY_RING_WORLD.x, homeRingY + 0.8, HOME_FAIRY_RING_WORLD.z),
    range: 3.8,
    mesh: homeRing.group,
    available: true
  });

  // =========================================================================
  // 6. SUB-ZONE 4: SUNKEN RUNE RUINS, COLONNADE & ENCHANTMENT ALTAR
  // =========================================================================
  const ruinsGroup = new THREE.Group();
  ruinsGroup.position.set(24, 0, 12);

  const altarBase = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 5.0, 0.45, 12), matStoneDark);
  altarBase.position.y = 0.22;
  const altarTop = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 3.2, 0.4, 12), matStone);
  altarTop.position.y = 0.64;
  const altarRing = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.12, 6, 20), matGold);
  altarRing.rotation.x = Math.PI / 2;
  altarRing.position.y = 0.88;
  const altarCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.98, 0), matRuneGlow);
  altarCrystal.scale.set(0.85, 1.48, 0.85);
  altarCrystal.position.y = 2.45;
  const altarHalo = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.07, 6, 20), matGold);
  altarHalo.position.y = 2.45;
  const altarHalo2 = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.055, 6, 18), matRuneGlow);
  altarHalo2.position.y = 2.45;
  ruinsGroup.add(altarBase, altarTop, altarRing, altarCrystal, altarHalo, altarHalo2);

  // Broken stone colonnade pillars ringing the Sunken Ruins
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const h = i % 2 === 0 ? 4.4 : 2.6;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, h, 7), matStone);
    col.position.set(Math.cos(a) * 8.2, h * 0.5, Math.sin(a) * 8.2);
    col.castShadow = shadows;
    ruinsGroup.add(col);
  }

  // 4 floating mossy rune boulders slowly orbiting the Sunken Ruins
  const floatingBoulders = [];
  const boulderGeo = new THREE.DodecahedronGeometry(0.95, 0);
  disposables.push(boulderGeo);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const b = new THREE.Mesh(boulderGeo, i % 2 === 0 ? matStone : matMoss);
    b.userData = { angle: a, baseY: 3.5 + (i % 2) * 0.9, phase: i * 1.4 };
    ruinsGroup.add(b);
    floatingBoulders.push(b);
  }

  if (!lowDetail) {
    const altarLight = new THREE.PointLight('#8ef7ff', 1.7, 22, 1.5);
    altarLight.position.y = 3.2;
    ruinsGroup.add(altarLight);
  }

  islandGroup.add(ruinsGroup);
  addLocalCollider(24, 12, 2.8);

  const altarInteract = {
    id: 'interact_enchantment_altar',
    type: 'enchantment_altar',
    label: 'Arcane Enchantment Altar (Activate 3 Rune Stones First)',
    pos: new THREE.Vector3(FOREST_CENTER.x + 24, 3.8, FOREST_CENTER.z + 12),
    range: 4.5,
    mesh: ruinsGroup,
    available: true
  };
  interactables.push(altarInteract);

  // =========================================================================
  // 7. 3 ANCIENT RUNE STONES (CARVED PEDESTALS)
  // =========================================================================
  const runeStoneVisuals = new Map();
  for (const rs of RUNE_STONE_OFFSETS) {
    const rg = new THREE.Group();
    rg.position.set(rs.dx, 0.04, rs.dz);
    const dais = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 0.35, 8), matStone);
    dais.position.y = 0.17;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.85, 3.2, 6), matStoneDark);
    pillar.position.y = 1.75;
    pillar.castShadow = shadows;
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), matRuneDormant);
    crystal.position.y = 3.9;
    rg.add(dais, pillar, crystal);
    islandGroup.add(rg);
    addLocalCollider(rs.dx, rs.dz, 0.95);

    const entry = {
      id: `interact_${rs.id}`,
      type: 'forest_rune',
      runeId: rs.id,
      runeName: rs.name,
      label: `Activate ${rs.name}`,
      pos: new THREE.Vector3(FOREST_CENTER.x + rs.dx, 3.6, FOREST_CENTER.z + rs.dz),
      range: 4.0,
      mesh: rg,
      crystal,
      activated: false,
      available: true
    };
    runeStoneVisuals.set(rs.id, entry);
    interactables.push(entry);
  }

  // =========================================================================
  // 8. 8 DRIFTING ARCANE WISPS & AMBIENT FOREST MOTES (MOBILE-SCALED)
  // =========================================================================
  const wispVisuals = [];
  const wispGeo = new THREE.SphereGeometry(0.32, 8, 6);
  const wispRingGeo = new THREE.TorusGeometry(0.52, 0.04, 5, 14);
  disposables.push(wispGeo, wispRingGeo);

  for (const w of WISP_OFFSETS) {
    const wg = new THREE.Group();
    wg.position.set(w.dx, w.dy, w.dz);
    const core = new THREE.Mesh(wispGeo, matWisp);
    const ring = new THREE.Mesh(wispRingGeo, matWispHalo);
    wg.add(core, ring);
    islandGroup.add(wg);

    const entry = {
      id: `interact_${w.id}`,
      type: 'forest_wisp',
      wispId: w.id,
      label: 'Catch Arcane Wisp (+1 Wisp Essence)',
      pos: new THREE.Vector3(FOREST_CENTER.x + w.dx, 2.6 + w.dy, FOREST_CENTER.z + w.dz),
      range: 3.8,
      mesh: wg,
      ring,
      basePos: new THREE.Vector3(w.dx, w.dy, w.dz),
      phase: wispVisuals.length * 0.9,
      available: true,
      respawnTimer: 0
    };
    wispVisuals.push(entry);
    interactables.push(entry);
  }

  const moteGeo = new THREE.OctahedronGeometry(0.1, 0);
  disposables.push(moteGeo);
  const moteCount = lowDetail ? 10 : 22;
  for (let i = 0; i < moteCount; i++) {
    const m = new THREE.Mesh(moteGeo, matMote);
    m.userData = {
      bx: Math.cos(i * 1.9) * (10 + (i % 5) * 8),
      by: 1.6 + (i % 4) * 1.4,
      bz: Math.sin(i * 1.9) * (10 + (i % 5) * 8),
      phase: i * 0.7
    };
    islandGroup.add(m);
    ambientMotes.push(m);
  }

  function syncForestState(forestState = {}) {
    const lit = forestState.runesActivated || [];
    for (const [id, entry] of runeStoneVisuals.entries()) {
      const active = lit.includes(id);
      entry.activated = active;
      entry.available = !active;
      entry.crystal.material = active ? matRuneGlow : matRuneDormant;
      entry.label = active ? `${entry.runeName} (Awakened)` : `Activate ${entry.runeName}`;
    }
    const allLit = lit.length >= RUNE_STONE_OFFSETS.length;
    altarInteract.label = allLit
      ? 'Open Arcane Enchantment Altar (Dragon Blessings)'
      : `Arcane Enchantment Altar (Awaken ${lit.length}/3 Rune Stones First)`;
  }

  syncForestState(initialForestState);

  function collectWisp(entry) {
    if (!entry.available) return false;
    entry.available = false;
    entry.respawnTimer = 45;
    entry.mesh.visible = false;
    return true;
  }

  function update(elapsed, dt = 0.016) {
    vMarker.position.y = 2.55 + Math.sin(elapsed * 2.4) * 0.1;
    vMarker.rotation.y = elapsed * 1.4;
    vOrb.rotation.y = elapsed * 1.1;

    forestRing.ring.rotation.z = elapsed * 0.45;
    homeRing.ring.rotation.z = -elapsed * 0.45;
    gladeSigil.rotation.z = -elapsed * 0.25;

    altarCrystal.rotation.y = elapsed * 0.65;
    altarCrystal.position.y = 2.45 + Math.sin(elapsed * 1.5) * 0.18;
    altarHalo.rotation.x = Math.PI * 0.35 + elapsed * 0.4;
    altarHalo.rotation.y = elapsed * 0.55;
    altarHalo2.rotation.x = -Math.PI * 0.35 - elapsed * 0.5;
    altarHalo2.rotation.z = elapsed * 0.45;

    for (const b of floatingBoulders) {
      const d = b.userData;
      const a = d.angle + elapsed * 0.18;
      b.position.set(Math.cos(a) * 6.8, d.baseY + Math.sin(elapsed * 1.1 + d.phase) * 0.35, Math.sin(a) * 6.8);
      b.rotation.y = elapsed * 0.35 + d.phase;
    }

    for (const l of canopyLanterns) {
      l.pivot.rotation.z = Math.sin(elapsed * 1.1 + l.phase) * 0.07;
      l.pivot.rotation.x = Math.cos(elapsed * 0.9 + l.phase) * 0.05;
    }

    for (const entry of runeStoneVisuals.values()) {
      entry.crystal.rotation.y = elapsed * (entry.activated ? 1.2 : 0.3);
      entry.crystal.position.y = 3.9 + Math.sin(elapsed * 1.8) * (entry.activated ? 0.14 : 0.04);
    }

    for (const w of wispVisuals) {
      if (!w.available) {
        w.respawnTimer -= dt;
        if (w.respawnTimer <= 0) {
          w.available = true;
          w.mesh.visible = true;
        }
        continue;
      }
      const ox = Math.sin(elapsed * 0.8 + w.phase) * 1.2;
      const oy = Math.sin(elapsed * 1.4 + w.phase) * 0.35;
      const oz = Math.cos(elapsed * 0.7 + w.phase) * 1.2;
      w.mesh.position.set(w.basePos.x + ox, w.basePos.y + oy, w.basePos.z + oz);
      w.ring.rotation.x = elapsed * 1.2 + w.phase;
      w.ring.rotation.y = elapsed * 0.9;
      w.pos.set(FOREST_CENTER.x + w.mesh.position.x, 2.6 + w.mesh.position.y, FOREST_CENTER.z + w.mesh.position.z);
    }

    for (const m of ambientMotes) {
      const d = m.userData;
      m.position.set(
        d.bx + Math.sin(elapsed * 0.6 + d.phase) * 1.1,
        d.by + Math.sin(elapsed * 0.9 + d.phase) * 0.5,
        d.bz + Math.cos(elapsed * 0.5 + d.phase) * 1.1
      );
    }
  }

  function dispose() {
    for (const d of disposables) d.dispose();
  }

  return { group, colliders, interactables, syncForestState, collectWisp, update, dispose };
}
