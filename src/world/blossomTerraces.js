// @fix-zfight-blossom
// @broodisle-phase12-overhaul
import * as THREE from 'three';

export const BLOSSOM_CENTER = { x: 24, z: -148, radius: 40 };

export const TEA_RECIPES = [
  {
    id: 'sunbloom_tea',
    name: 'Sunbloom Tea',
    icon: '🍵',
    cost: [
      { itemId: 'honey_apple', qty: 1 },
      { itemId: 'sunberry', qty: 2 }
    ],
    desc: 'Restores 100% HP & Hunger and grants +25 Bond to your active dragon.'
  },
  {
    id: 'frostwind_brew',
    name: 'Frostwind Brew',
    icon: '🫖',
    cost: [
      { itemId: 'frostberry', qty: 2 },
      { itemId: 'moonshroom', qty: 1 }
    ],
    desc: 'Refills 100% Stamina & Mood and grants +55 XP to your active dragon.'
  },
  {
    id: 'starlight_elixir',
    name: 'Starlight Elixir',
    icon: '✨',
    cost: [
      { itemId: 'star_fruit', qty: 1 },
      { itemId: 'moonshroom', qty: 2 }
    ],
    desc: 'Grants +130 XP and restores 100% HP, Stamina, Hunger & Mood!'
  }
];

export function createBlossomTerraces(preset) {
  const group = new THREE.Group();
  group.position.set(BLOSSOM_CENTER.x, 3.2, BLOSSOM_CENTER.z);

  const colliders = [];
  const interactables = [];
  const disposables = [];
  const petals = [];
  const koiFish = [];
  const steamPuffs = [];
  const shadows = preset.shadowsEnabled;

  const addLocalCollider = (dx, dz, r) => {
    colliders.push({ x: BLOSSOM_CENTER.x + dx, z: BLOSSOM_CENTER.z + dz, r });
  };

  // Storybook Sakura & Tea-House Palette
  const matGrass = new THREE.MeshStandardMaterial({ color: '#6ba658', roughness: 0.9, flatShading: true });
  const matCliff = new THREE.MeshStandardMaterial({ color: '#787278', roughness: 0.94, flatShading: true });
  const matStone = new THREE.MeshStandardMaterial({ color: '#b5b2ba', roughness: 0.88, flatShading: true });
  const matStoneDark = new THREE.MeshStandardMaterial({ color: '#8a8791', roughness: 0.9, flatShading: true });
  const matTorii = new THREE.MeshStandardMaterial({ color: '#cc4438', roughness: 0.76, flatShading: true });
  const matDarkWood = new THREE.MeshStandardMaterial({ color: '#4a3228', roughness: 0.9, flatShading: true });
  const matWood = new THREE.MeshStandardMaterial({ color: '#8f6545', roughness: 0.88, flatShading: true });
  const matBamboo = new THREE.MeshStandardMaterial({ color: '#709e52', roughness: 0.8, flatShading: true });
  const matShoji = new THREE.MeshStandardMaterial({
    color: '#fff4df',
    emissive: '#f0c27a',
    emissiveIntensity: 0.25,
    roughness: 0.8
  });
  const matSakuraLight = new THREE.MeshStandardMaterial({ color: '#ffc4d6', roughness: 0.82, flatShading: true });
  const matSakuraDeep = new THREE.MeshStandardMaterial({ color: '#f08cad', roughness: 0.84, flatShading: true });
  const matSakuraFallen = new THREE.MeshStandardMaterial({ color: '#ffd9e6', roughness: 0.92, flatShading: true });
  const matRoof = new THREE.MeshStandardMaterial({ color: '#3f4e61', roughness: 0.76, flatShading: true });
  const matPond = new THREE.MeshStandardMaterial({
    color: '#46b3c2',
    emissive: '#195a69',
    emissiveIntensity: 0.26,
    roughness: 0.16,
    transparent: true,
    opacity: 0.88
  , polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const matLantern = new THREE.MeshStandardMaterial({
    color: '#ffeaa8',
    emissive: '#f5a942',
    emissiveIntensity: 0.92,
    roughness: 0.28
  });
  const matKoi = new THREE.MeshStandardMaterial({ color: '#f58442', roughness: 0.58, flatShading: true });
  const matCushion = new THREE.MeshStandardMaterial({ color: '#d45b5b', roughness: 0.88, flatShading: true });
  const matGold = new THREE.MeshStandardMaterial({ color: '#f0c25b', roughness: 0.42, metalness: 0.28, flatShading: true });
  const matPetal = new THREE.MeshBasicMaterial({ color: '#ffd4e3', side: THREE.DoubleSide });
  const matSteam = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5 });

  disposables.push(
    matGrass, matCliff, matStone, matStoneDark, matTorii, matDarkWood, matWood, matBamboo,
    matShoji, matSakuraLight, matSakuraDeep, matSakuraFallen, matRoof, matPond,
    matLantern, matKoi, matCushion, matGold, matPetal, matSteam
  );

  // =========================================================================
  // 1. 3 STONE-WALLED SAKURA TERRACES, STAIRWAYS & STONE TORO LANTERNS
  // =========================================================================
  const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(34, 41, 6.4, 20), matGrass);
  tier1.position.y = -3.45;
  tier1.receiveShadow = true;

  const tier1Rim = new THREE.Mesh(new THREE.CylinderGeometry(37, 43, 3.2, 18), matCliff);
  tier1Rim.position.y = -4.8;

  const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(23, 25, 1.5, 18), matGrass);
  tier2.position.set(0, 0.75, -3.5);
  tier2.receiveShadow = true;
  const tier2Wall = new THREE.Mesh(new THREE.TorusGeometry(23.5, 0.42, 6, 24), matStoneDark);
  tier2Wall.rotation.x = Math.PI / 2;
  tier2Wall.position.set(0, 1.48, -3.5);

  const tier3 = new THREE.Mesh(new THREE.CylinderGeometry(12.5, 14, 1.5, 16), matGrass);
  tier3.position.set(0, 2.25, -8.5);
  tier3.receiveShadow = true;
  const tier3Wall = new THREE.Mesh(new THREE.TorusGeometry(12.8, 0.36, 6, 20), matStoneDark);
  tier3Wall.rotation.x = Math.PI / 2;
  tier3Wall.position.set(0, 2.98, -8.5);

  group.add(tier1, tier1Rim, tier2, tier2Wall, tier3, tier3Wall);

  // Stone stairway steps + side curbs ascending to the Tea Pavilion
  for (let i = 0; i < 10; i++) {
    const sy = 0.16 + i * 0.3;
    const sz = 18.5 - i * 1.65;
    const step = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.32, 1.35), matStone);
    step.position.set(0, sy, sz);
    step.receiveShadow = true;
    group.add(step);
  }

  // Carved stone Toro lanterns lining the stairway
  function buildToroLantern(dx, dy, dz) {
    const lg = new THREE.Group();
    lg.position.set(dx, dy, dz);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.3, 6), matStoneDark);
    base.position.y = 0.15;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.9, 6), matStone);
    post.position.y = 0.72;
    const chamber = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.38), matLantern);
    chamber.position.y = 1.34;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.36, 6), matStoneDark);
    roof.position.y = 1.7;
    lg.add(base, post, chamber, roof);
    group.add(lg);
  }

  buildToroLantern(-3.0, 0.0, 17.5);
  buildToroLantern(3.0, 0.0, 17.5);
  buildToroLantern(-3.0, 1.5, 7.6);
  buildToroLantern(3.0, 1.5, 7.6);
  buildToroLantern(-3.0, 3.0, 0.2);
  buildToroLantern(3.0, 3.0, 0.2);

  // =========================================================================
  // 2. RED TORII ARCHES, KOI POND, CURVED FOOTBRIDGE & BAMBOO SPOUT
  // =========================================================================
  function buildTorii(dx, dy, dz) {
    const tg = new THREE.Group();
    tg.position.set(dx, dy, dz);
    for (const side of [-1, 1]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 4.7, 8), matTorii);
      col.position.set(side * 2.15, 2.35, 0);
      col.castShadow = shadows;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.6, 8), matDarkWood);
      base.position.set(side * 2.15, 0.3, 0);
      tg.add(col, base);
    }
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.42, 0.48), matTorii);
    topBar.position.y = 4.72;
    const capBar = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.22, 0.56), matDarkWood);
    capBar.position.y = 5.0;
    const subBar = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.28, 0.34), matTorii);
    subBar.position.y = 3.92;
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.68, 0.14), matDarkWood);
    plaque.position.set(0, 4.3, 0.08);
    const plaqueTrim = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.45, 0.16), matGold);
    plaqueTrim.position.set(0, 4.3, 0.09);
    tg.add(topBar, capBar, subBar, plaque, plaqueTrim);
    group.add(tg);
  }

  buildTorii(0, 0, 20.5);
  buildTorii(0, 1.5, 9.2);

  // Koi Pond on Terrace 2 (East side) with curved red footbridge & bamboo water-spout
  const pondRing = new THREE.Mesh(new THREE.TorusGeometry(4.65, 0.4, 6, 20), matStone);
  pondRing.rotation.x = Math.PI / 2;
  pondRing.position.set(11.5, 1.56, -2.5);
  const pondWater = new THREE.Mesh(new THREE.CircleGeometry(4.55, 20), matPond);
  pondWater.rotation.x = -Math.PI / 2;
  pondWater.position.set(11.5, 1.62, -2.5);
  group.add(pondRing, pondWater);

  // Curved red wooden footbridge arching over the koi pond
  const bridge = new THREE.Group();
  bridge.position.set(11.5, 1.68, -2.5);
  bridge.rotation.y = 0.4;
  for (let i = -3; i <= 3; i++) {
    const bx = i * 0.85;
    const archY = Math.cos((i / 3) * (Math.PI * 0.42)) * 0.55;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.12, 1.65), matWood);
    plank.position.set(bx, archY, 0);
    plank.rotation.z = -i * 0.09;
    bridge.add(plank);
    if (Math.abs(i) === 3 || i === 0) {
      for (const side of [-0.78, 0.78]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.85, 5), matTorii);
        post.position.set(bx, archY + 0.42, side);
        bridge.add(post);
      }
    }
  }
  group.add(bridge);

  // Bamboo shishi-odoshi water-spout on the pond edge
  const spoutPost = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.1, 6), matBamboo);
  spoutPost.position.set(15.2, 2.1, -4.4);
  const spoutPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.15, 6), matBamboo);
  spoutPipe.rotation.z = Math.PI * 0.36;
  spoutPipe.position.set(14.8, 2.42, -4.4);
  group.add(spoutPost, spoutPipe);

  for (let i = 0; i < 5; i++) {
    const fish = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.65, 5), matKoi);
    fish.rotation.x = Math.PI / 2;
    fish.userData = { cx: 11.5, cz: -2.5, r: 1.5 + (i % 3) * 0.9, speed: 0.42 + i * 0.09, phase: i * 1.3 };
    group.add(fish);
    koiFish.push(fish);
  }

  // =========================================================================
  // 3. MULTI-BRANCH SAKURA TREES, FALLEN PETAL RINGS & DRIFTING PETALS
  // =========================================================================
  const trunkGeo = new THREE.CylinderGeometry(0.32, 0.56, 3.4, 7);
  const crownGeo = new THREE.IcosahedronGeometry(1.0, 1);
  disposables.push(trunkGeo, crownGeo);

  const sakuraSpots = [
    [-16, 0, 10], [16, 0, 10], [-20, 0, -4], [21, 0, -6],
    [-12, 1.5, 4], [-14, 1.5, -10], [14, 1.5, -12],
    [-8, 3.0, -14], [8, 3.0, -14], [0, 3.0, -18]
  ];

  sakuraSpots.forEach(([sx, sy, sz], idx) => {
    const sg = new THREE.Group();
    sg.position.set(sx, sy, sz);
    const trunk = new THREE.Mesh(trunkGeo, matDarkWood);
    trunk.position.y = 1.65;
    trunk.rotation.z = idx % 2 === 0 ? 0.08 : -0.08;
    trunk.castShadow = shadows;

    const c1 = new THREE.Mesh(crownGeo, idx % 2 === 0 ? matSakuraLight : matSakuraDeep);
    c1.scale.set(2.55, 1.45, 2.55);
    c1.position.y = 3.85;
    c1.castShadow = shadows;
    const c2 = new THREE.Mesh(crownGeo, idx % 2 === 0 ? matSakuraDeep : matSakuraLight);
    c2.scale.set(1.75, 1.15, 1.75);
    c2.position.set(0.95, 4.55, -0.55);
    const c3 = new THREE.Mesh(crownGeo, matSakuraLight);
    c3.scale.set(1.5, 1.0, 1.5);
    c3.position.set(-1.1, 4.2, 0.7);

    // Fallen sakura petal ring around the tree base
    const fallen = new THREE.Mesh(new THREE.CircleGeometry(2.35, 10), matSakuraFallen);
    fallen.rotation.x = -Math.PI / 2;
    fallen.position.y = 0.18;

    sg.add(trunk, c1, c2, c3, fallen);
    group.add(sg);
    addLocalCollider(sx, sz, 0.85);
  });

  const petalGeo = new THREE.PlaneGeometry(0.22, 0.14);
  disposables.push(petalGeo);
  const isMobileBlossom = typeof window !== 'undefined' && (window.innerWidth <= 1024 || window.innerHeight <= 540);
  const petalCount = !shadows || isMobileBlossom ? 12 : 28;
  for (let i = 0; i < petalCount; i++) {
    const p = new THREE.Mesh(petalGeo, matPetal);
    p.userData = {
      bx: Math.sin(i * 2.3) * 19,
      bz: Math.cos(i * 1.9) * 19 - 4,
      phase: i * 0.42
    };
    group.add(p);
    petals.push(p);
  }

  // =========================================================================
  // 4. HILLTOP VERANDA TEA PAVILION (Shoji Screens, Cushions & Steaming Kettle)
  // =========================================================================
  const pav = new THREE.Group();
  pav.position.set(0, 3.0, -8.8);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.48, 6.8), matWood);
  deck.position.y = 0.24;
  deck.receiveShadow = true;

  // Veranda wooden railings on left & right sides
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 6.2), matDarkWood);
    rail.position.set(side * 3.7, 1.08, 0);
    pav.add(rail);
  }

  for (const [px, pz] of [[-3.3, -2.8], [3.3, -2.8], [-3.3, 2.8], [3.3, 2.8]]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 3.3, 6), matDarkWood);
    col.position.set(px, 1.9, pz);
    col.castShadow = shadows;
    pav.add(col);
  }

  // Back shoji screen wall with dark timber lattice bars
  const backScreen = new THREE.Mesh(new THREE.BoxGeometry(6.4, 2.85, 0.18), matShoji);
  backScreen.position.set(0, 1.9, -2.8);
  pav.add(backScreen);
  for (const lx of [-2.1, 0, 2.1]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.9, 0.24), matDarkWood);
    bar.position.set(lx, 1.9, -2.8);
    pav.add(bar);
  }

  const roofLow = new THREE.Mesh(new THREE.ConeGeometry(6.1, 1.75, 4), matRoof);
  roofLow.rotation.y = Math.PI / 4;
  roofLow.position.y = 4.35;
  roofLow.castShadow = shadows;

  const roofTop = new THREE.Mesh(new THREE.ConeGeometry(3.6, 1.35, 4), matRoof);
  roofTop.rotation.y = Math.PI / 4;
  roofTop.position.y = 5.45;

  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), matGold);
  finial.position.y = 6.3;

  // Low tea table, red floor cushions, teacups & steaming brass kettle
  const table = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.56, 1.3), matDarkWood);
  table.position.set(0, 0.76, 0.35);
  const kettle = new THREE.Mesh(new THREE.SphereGeometry(0.28, 9, 7), matGold);
  kettle.position.set(0, 1.24, 0.35);

  for (const side of [-1, 1]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.14, 7), matShoji);
    cup.position.set(side * 0.72, 1.12, 0.42);
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.14, 0.9), matCushion);
    cushion.position.set(side * 1.1, 0.55, 1.45);
    const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.25, 0), matLantern);
    lamp.position.set(side * 3.0, 2.95, 2.8);
    pav.add(cup, cushion, lamp);
  }

  // Rising steam puffs above the brass kettle
  const steamGeo = new THREE.SphereGeometry(0.12, 6, 5);
  disposables.push(steamGeo);
  for (let i = 0; i < 4; i++) {
    const puff = new THREE.Mesh(steamGeo, matSteam);
    puff.userData = { phase: i / 4 };
    pav.add(puff);
    steamPuffs.push(puff);
  }

  const pavLight = new THREE.PointLight('#ffdca3', 1.85, 18, 1.6);
  pavLight.position.set(0, 2.9, 0.8);

  pav.add(deck, roofLow, roofTop, finial, table, kettle, pavLight);
  group.add(pav);
  addLocalCollider(0, -10.8, 2.2);

  interactables.push({
    id: 'interact_tea_pavilion',
    type: 'tea_pavilion',
    label: 'Brew Dragon Tea & Elixirs at Blossom Tea Pavilion',
    pos: new THREE.Vector3(BLOSSOM_CENTER.x, 3.2 + 3.8, BLOSSOM_CENTER.z - 6.8),
    range: 4.5,
    mesh: pav,
    available: true
  });

  function update(elapsed) {
    for (const p of petals) {
      const d = p.userData;
      const t = (elapsed * 0.14 + d.phase) % 1;
      p.position.set(
        d.bx + Math.sin(elapsed * 0.9 + d.phase * 5) * 1.6,
        7.5 - t * 6.8,
        d.bz + Math.cos(elapsed * 0.7 + d.phase * 4) * 1.4
      );
      p.rotation.set(elapsed * 1.4 + d.phase, elapsed * 1.1, elapsed * 0.8);
    }

    for (const f of koiFish) {
      const d = f.userData;
      const a = elapsed * d.speed + d.phase;
      f.position.set(d.cx + Math.cos(a) * d.r, 1.68, d.cz + Math.sin(a) * d.r);
      f.rotation.z = a;
    }

    for (const s of steamPuffs) {
      const t = (elapsed * 0.55 + s.userData.phase) % 1;
      s.position.set(Math.sin(t * 5 + s.userData.phase * 6) * 0.14, 1.5 + t * 1.1, 0.35);
      const sc = 0.6 + t * 1.3;
      s.scale.setScalar(sc);
      s.visible = t < 0.92;
    }
  }

  function dispose() {
    for (const d of disposables) d.dispose();
  }

  return { group, colliders, interactables, update, dispose };
}
