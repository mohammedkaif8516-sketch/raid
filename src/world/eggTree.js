// @broodisle-phase11-overhaul
import * as THREE from 'three';
import { ELEMENTS } from '../data/dragons.js';
import { getTerrainHeight } from './terrain.js';

export const BREEDING_NEST_POS = { x: 9.8, z: -6.8 };
export const EGG_TREE_POS = { x: -6.8, z: 6.2 };
export const MAX_TREE_EGGS = 8;

// 8 sculpted branch cradle positions arranged in two graceful tiers around the canopy
const BRANCH_SLOTS = [
  { x: -2.05, y: 2.45, z: 1.15 },
  { x: 2.05, y: 2.55, z: 1.15 },
  { x: -2.15, y: 2.75, z: -0.95 },
  { x: 2.15, y: 2.65, z: -0.95 },
  { x: -1.35, y: 3.55, z: 1.65 },
  { x: 1.35, y: 3.6, z: 1.65 },
  { x: -1.4, y: 3.65, z: -1.55 },
  { x: 1.4, y: 3.7, z: -1.55 }
];

function createQuestionMarkTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.beginPath();
    ctx.arc(32, 32, 26, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(64, 24, 112, 0.92)';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#e8c4ff';
    ctx.stroke();

    ctx.font = 'bold 38px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('?', 32, 34);
  }
  return new THREE.CanvasTexture(canvas);
}

export function createEggTreeWorld(preset) {
  const group = new THREE.Group();
  const colliders = [];
  const interactables = [];
  const disposables = [];
  const shadows = preset.shadowsEnabled;

  // Shared materials
  const matObsidian = new THREE.MeshStandardMaterial({ color: '#332b42', roughness: 0.88, flatShading: true });
  const matStone = new THREE.MeshStandardMaterial({ color: '#7b8088', roughness: 0.92, flatShading: true });
  const matMoss = new THREE.MeshStandardMaterial({ color: '#589c54', roughness: 0.9, flatShading: true });
  const matPurpleRim = new THREE.MeshStandardMaterial({
    color: '#9b5de5',
    emissive: '#6c2bd9',
    emissiveIntensity: 0.6,
    roughness: 0.32,
    flatShading: true
  });
  const matPurpleCrystal = new THREE.MeshStandardMaterial({
    color: '#d8b4fe',
    emissive: '#9333ea',
    emissiveIntensity: 0.85,
    roughness: 0.22,
    flatShading: true
  });
  const matPurpleAura = new THREE.MeshBasicMaterial({
    color: '#c77dff',
    transparent: true,
    opacity: 0.5,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const matPurpleAuraInner = new THREE.MeshBasicMaterial({
    color: '#f3d9ff',
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false
  });

  const matBark = new THREE.MeshStandardMaterial({ color: '#613e28', roughness: 0.92, flatShading: true });
  const matBarkLight = new THREE.MeshStandardMaterial({ color: '#875a3c', roughness: 0.88, flatShading: true });
  const matTwig = new THREE.MeshStandardMaterial({ color: '#9c744c', roughness: 0.92, flatShading: true });
  const matLeafDark = new THREE.MeshStandardMaterial({ color: '#3d824b', roughness: 0.88, flatShading: true });
  const matLeafMid = new THREE.MeshStandardMaterial({ color: '#54a35d', roughness: 0.85, flatShading: true });
  const matLeafGlow = new THREE.MeshStandardMaterial({
    color: '#82d179',
    emissive: '#2c6b36',
    emissiveIntensity: 0.24,
    roughness: 0.8,
    flatShading: true
  });
  const matBlossom = new THREE.MeshStandardMaterial({
    color: '#ffd1dc',
    emissive: '#d67696',
    emissiveIntensity: 0.22,
    roughness: 0.72,
    flatShading: true
  });
  const matGold = new THREE.MeshStandardMaterial({ color: '#f2c663', roughness: 0.4, metalness: 0.28, flatShading: true });
  const matLanternGlow = new THREE.MeshStandardMaterial({
    color: '#fff0b3',
    emissive: '#f5a942',
    emissiveIntensity: 1.0,
    roughness: 0.25
  });

  disposables.push(
    matObsidian, matStone, matMoss, matPurpleRim, matPurpleCrystal, matPurpleAura, matPurpleAuraInner,
    matBark, matBarkLight, matTwig, matLeafDark, matLeafMid, matLeafGlow, matBlossom, matGold, matLanternGlow
  );

  const eggGeo = new THREE.SphereGeometry(0.46, 14, 12);
  const octGeo = new THREE.OctahedronGeometry(0.18, 0);
  disposables.push(eggGeo, octGeo);

  // =========================================================================
  // 1. OVERHAULED PURPLE BREEDING NEST (Ritual Dais, Orbiting Crystals & Aura)
  // =========================================================================
  const bnY = getTerrainHeight(BREEDING_NEST_POS.x, BREEDING_NEST_POS.z);
  const nestGroup = new THREE.Group();
  nestGroup.position.set(BREEDING_NEST_POS.x, bnY, BREEDING_NEST_POS.z);

  const daisBase = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.05, 0.28, 10), matObsidian);
  daisBase.position.y = 0.14;
  daisBase.receiveShadow = true;

  const daisTop = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.62, 0.24, 10), matObsidian);
  daisTop.position.y = 0.38;
  daisTop.receiveShadow = true;

  const goldInlay = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.055, 6, 20), matGold);
  goldInlay.rotation.x = Math.PI / 2;
  goldInlay.position.y = 0.48;

  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.14, 0.26, 7, 18), matPurpleRim);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.56;
  rim.castShadow = shadows;

  const cushion = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.08, 0.18, 14), matObsidian);
  cushion.position.y = 0.48;

  // 4 carved amethyst corner pillars around the dais
  const nestRunes = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.95, 6), matObsidian);
    post.position.set(Math.cos(a) * 1.62, 0.48, Math.sin(a) * 1.62);
    const crystal = new THREE.Mesh(octGeo, matPurpleCrystal);
    crystal.scale.set(0.95, 1.5, 0.95);
    crystal.position.set(Math.cos(a) * 1.62, 1.18, Math.sin(a) * 1.62);
    crystal.userData = { baseY: 1.18, phase: i * 1.57 };
    nestGroup.add(post, crystal);
    nestRunes.push(crystal);
  }

  // Dual pulsing purple aura rings & point light (active when a bred egg is inside)
  const auraRing = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.85, 24), matPurpleAura);
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.66;
  auraRing.visible = false;

  const auraInner = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.92, 20), matPurpleAuraInner);
  auraInner.rotation.x = -Math.PI / 2;
  auraInner.position.y = 0.68;
  auraInner.visible = false;

  const auraLight = new THREE.PointLight('#c77dff', 1.8, 12, 1.6);
  auraLight.position.y = 1.55;
  auraLight.visible = false;

  // Rising purple sparkle motes around the mystery egg
  const nestMotes = [];
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(octGeo, matPurpleCrystal);
    m.scale.setScalar(0.35);
    m.visible = false;
    m.userData = { angle: (i / 6) * Math.PI * 2, phase: i / 6 };
    nestGroup.add(m);
    nestMotes.push(m);
  }

  // Mystery bred egg mesh
  const mysteryEggMat = new THREE.MeshStandardMaterial({
    color: '#d8b4fe',
    emissive: '#7e22ce',
    emissiveIntensity: 0.5,
    roughness: 0.28,
    flatShading: true
  });
  disposables.push(mysteryEggMat);

  const nestEggMesh = new THREE.Mesh(eggGeo, mysteryEggMat);
  nestEggMesh.scale.set(0.9, 1.26, 0.9);
  nestEggMesh.position.y = 0.98;
  nestEggMesh.castShadow = shadows;
  nestEggMesh.visible = false;

  // Floating small Question Mark (?) symbol
  const qTex = createQuestionMarkTexture();
  const qMat = new THREE.SpriteMaterial({ map: qTex, transparent: true, depthWrite: false });
  disposables.push(qTex, qMat);
  const qSprite = new THREE.Sprite(qMat);
  qSprite.scale.set(0.66, 0.66, 1);
  qSprite.position.set(0, 2.08, 0);
  qSprite.visible = false;

  nestGroup.add(daisBase, daisTop, goldInlay, rim, cushion, auraRing, auraInner, auraLight, nestEggMesh, qSprite);
  group.add(nestGroup);
  colliders.push({ x: BREEDING_NEST_POS.x, z: BREEDING_NEST_POS.z, r: 1.55 });

  const breedingNestInteract = {
    id: 'interact_breeding_nest',
    type: 'breeding_nest',
    label: 'Breeding Nest (Empty — Breed at Sanctuary)',
    pos: new THREE.Vector3(BREEDING_NEST_POS.x, bnY + 0.95, BREEDING_NEST_POS.z),
    range: 3.8,
    mesh: nestGroup,
    available: true
  };
  interactables.push(breedingNestInteract);

  // =========================================================================
  // 2. OVERHAULED 8-BRANCH EGG CRADLE TREE (Storybook Sanctuary Tree)
  // =========================================================================
  const treeY = getTerrainHeight(EGG_TREE_POS.x, EGG_TREE_POS.z);
  const treeGroup = new THREE.Group();
  treeGroup.position.set(EGG_TREE_POS.x, treeY, EGG_TREE_POS.z);

  // Mossy stone ring & sculpted roots around the trunk base
  const stoneRing = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.9, 0.24, 12), matStone);
  stoneRing.position.y = 0.12;
  stoneRing.receiveShadow = true;
  const mossPad = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.62, 0.14, 12), matMoss);
  mossPad.position.y = 0.26;
  treeGroup.add(stoneRing, mossPad);

  // Tapered multi-segment storybook trunk
  const trunkLow = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 1.05, 1.9, 9), matBark);
  trunkLow.position.y = 1.05;
  trunkLow.castShadow = shadows;
  trunkLow.receiveShadow = true;
  const trunkMid = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.72, 2.0, 9), matBark);
  trunkMid.position.y = 2.85;
  trunkMid.rotation.z = 0.04;
  trunkMid.castShadow = shadows;
  const trunkTop = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.54, 1.4, 8), matBarkLight);
  trunkTop.position.y = 4.3;
  treeGroup.add(trunkLow, trunkMid, trunkTop);

  // Glowing golden rune ring inlaid into the trunk
  const trunkRune = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.045, 5, 16), matGold);
  trunkRune.rotation.x = Math.PI / 2;
  trunkRune.position.y = 1.65;
  treeGroup.add(trunkRune);

  // 6 sprawling buttress roots gripping the mossy base
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.25;
    const root = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.34, 1.55, 6), matBark);
    root.position.set(Math.cos(a) * 0.92, 0.44, Math.sin(a) * 0.92);
    root.rotation.z = -Math.cos(a) * 0.82;
    root.rotation.x = Math.sin(a) * 0.82;
    root.castShadow = shadows;
    treeGroup.add(root);
  }

  // Lush multi-tiered storybook canopy with blossom clusters
  const canopyClusters = [
    { x: 0, y: 5.15, z: 0, rx: 2.85, ry: 1.55, rz: 2.85, mat: matLeafDark },
    { x: -1.4, y: 4.85, z: 0.9, rx: 1.65, ry: 1.15, rz: 1.65, mat: matLeafMid },
    { x: 1.45, y: 4.9, z: 0.8, rx: 1.6, ry: 1.1, rz: 1.6, mat: matLeafMid },
    { x: -1.25, y: 4.95, z: -1.05, rx: 1.65, ry: 1.15, rz: 1.65, mat: matLeafMid },
    { x: 1.3, y: 4.85, z: -1.0, rx: 1.55, ry: 1.1, rz: 1.55, mat: matLeafMid },
    { x: 0, y: 6.15, z: 0, rx: 1.85, ry: 1.15, rz: 1.85, mat: matLeafGlow }
  ];
  for (const c of canopyClusters) {
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0, 1), c.mat);
    puff.scale.set(c.rx, c.ry, c.rz);
    puff.position.set(c.x, c.y, c.z);
    puff.castShadow = shadows;
    treeGroup.add(puff);
  }

  // Soft pink-cream blossom accents scattered across the canopy
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.3;
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 0), matBlossom);
    b.position.set(Math.cos(a) * 2.1, 4.95 + (i % 2) * 0.55, Math.sin(a) * 2.1);
    treeGroup.add(b);
  }

  // 4 swaying warm fairy lanterns hanging beneath the canopy
  const treeLanterns = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const pivot = new THREE.Group();
    pivot.position.set(Math.cos(a) * 2.35, 4.35, Math.sin(a) * 2.35);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.65, 4), matGold);
    cord.position.y = -0.32;
    const lamp = new THREE.Mesh(octGeo, matLanternGlow);
    lamp.scale.set(0.85, 1.15, 0.85);
    lamp.position.y = -0.72;
    pivot.add(cord, lamp);
    treeGroup.add(pivot);
    treeLanterns.push({ pivot, phase: i * 1.4 });
  }

  const treeLight = new THREE.PointLight('#ffe09c', 1.35, 14, 1.6);
  treeLight.position.y = 3.8;
  treeGroup.add(treeLight);

  // 8 sculpted curved branches with woven twig-and-gold cradle nests & elemental halos
  const treeEggSlots = [];
  const twigCupGeo = new THREE.TorusGeometry(0.42, 0.11, 6, 14);
  const goldRimGeo = new THREE.TorusGeometry(0.44, 0.045, 5, 14);
  const haloGeo = new THREE.RingGeometry(0.34, 0.48, 16);
  const leafTuftGeo = new THREE.IcosahedronGeometry(0.28, 0);
  disposables.push(twigCupGeo, goldRimGeo, haloGeo, leafTuftGeo);

  BRANCH_SLOTS.forEach((slot, idx) => {
    const start = new THREE.Vector3(0, slot.y - 0.65, 0);
    const end = new THREE.Vector3(slot.x, slot.y, slot.z);
    const len = start.distanceTo(end);

    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.19, len, 6), matBarkLight);
    branch.position.copy(start).lerp(end, 0.5);
    branch.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.clone().sub(start).normalize());
    branch.castShadow = shadows;

    // Woven twig nest bowl + golden cradle rim + small leaf tuft
    const twigCup = new THREE.Mesh(twigCupGeo, matTwig);
    twigCup.rotation.x = Math.PI / 2;
    twigCup.position.set(slot.x, slot.y + 0.04, slot.z);

    const goldRim = new THREE.Mesh(goldRimGeo, matGold);
    goldRim.rotation.x = Math.PI / 2;
    goldRim.position.set(slot.x, slot.y + 0.12, slot.z);

    const tuft = new THREE.Mesh(leafTuftGeo, idx % 2 === 0 ? matLeafGlow : matBlossom);
    tuft.position.set(slot.x * 0.84, slot.y - 0.06, slot.z * 0.84);

    const slotEggMat = new THREE.MeshStandardMaterial({
      color: '#d8b4fe',
      emissive: '#7e22ce',
      emissiveIntensity: 0.45,
      roughness: 0.28,
      flatShading: true
    });
    const slotHaloMat = new THREE.MeshBasicMaterial({
      color: '#e8c4ff',
      transparent: true,
      opacity: 0.52,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    disposables.push(slotEggMat, slotHaloMat);

    const slotEgg = new THREE.Mesh(eggGeo, slotEggMat);
    slotEgg.scale.set(0.68, 0.94, 0.68);
    slotEgg.position.set(slot.x, slot.y + 0.42, slot.z);
    slotEgg.visible = false;

    const slotHalo = new THREE.Mesh(haloGeo, slotHaloMat);
    slotHalo.rotation.x = -Math.PI / 2;
    slotHalo.position.set(slot.x, slot.y + 0.16, slot.z);
    slotHalo.visible = false;

    treeGroup.add(branch, twigCup, goldRim, tuft, slotEgg, slotHalo);
    treeEggSlots.push({
      mesh: slotEgg,
      mat: slotEggMat,
      halo: slotHalo,
      haloMat: slotHaloMat,
      baseY: slot.y + 0.42,
      phase: idx * 0.85
    });
  });

  // Gentle fireflies orbiting the Egg Cradle Tree
  const treeFireflies = [];
  for (let i = 0; i < 8; i++) {
    const f = new THREE.Mesh(octGeo, matLanternGlow);
    f.scale.setScalar(0.32);
    f.userData = { radius: 2.2 + (i % 3) * 0.65, height: 2.2 + (i % 4) * 0.8, speed: 0.35 + (i % 3) * 0.12, phase: i * 0.9 };
    treeGroup.add(f);
    treeFireflies.push(f);
  }

  group.add(treeGroup);
  colliders.push({ x: EGG_TREE_POS.x, z: EGG_TREE_POS.z, r: 1.4 });

  const eggTreeInteract = {
    id: 'interact_egg_tree',
    type: 'egg_tree',
    label: 'Egg Cradle Tree (0/8 Eggs Stored)',
    pos: new THREE.Vector3(EGG_TREE_POS.x, treeY + 1.15, EGG_TREE_POS.z),
    range: 4.1,
    mesh: treeGroup,
    available: true
  };
  interactables.push(eggTreeInteract);

  let hasBredEgg = false;

  function syncEggs(eggs = []) {
    const bredEgg = eggs.find((e) => !e.hatched && e.location === 'breeding_nest');
    hasBredEgg = Boolean(bredEgg);

    nestEggMesh.visible = hasBredEgg;
    auraRing.visible = hasBredEgg;
    auraInner.visible = hasBredEgg;
    auraLight.visible = hasBredEgg;
    qSprite.visible = hasBredEgg;
    for (const m of nestMotes) m.visible = hasBredEgg;

    breedingNestInteract.label = hasBredEgg
      ? 'Inspect / Hatch Mystery Bred Egg (?)'
      : 'Breeding Nest (Empty — Breed at Sanctuary)';

    const treeEggs = eggs.filter((e) => !e.hatched && e.location === 'egg_tree');
    eggTreeInteract.label = `Egg Cradle Tree (${treeEggs.length}/${MAX_TREE_EGGS} Eggs Stored)`;

    for (let i = 0; i < MAX_TREE_EGGS; i++) {
      const slot = treeEggSlots[i];
      const egg = treeEggs[i];
      if (egg) {
        const elem = ELEMENTS[egg.element] || ELEMENTS.fire;
        slot.mesh.visible = true;
        slot.halo.visible = true;
        slot.mat.color.set(elem.accent || '#d8b4fe');
        slot.mat.emissive.set(elem.emissive || '#7e22ce');
        slot.haloMat.color.set(elem.accent || '#e8c4ff');
      } else {
        slot.mesh.visible = false;
        slot.halo.visible = false;
      }
    }
  }

  function update(elapsed) {
    // Corner amethyst crystals on the Purple Breeding Nest
    for (const c of nestRunes) {
      c.rotation.y = elapsed * 1.1 + c.userData.phase;
      c.position.y = c.userData.baseY + Math.sin(elapsed * 2.1 + c.userData.phase) * 0.08;
    }

    if (hasBredEgg) {
      nestEggMesh.rotation.y = elapsed * 0.85;
      nestEggMesh.position.y = 0.98 + Math.sin(elapsed * 2.4) * 0.07;
      auraRing.rotation.z = elapsed * 0.65;
      auraInner.rotation.z = -elapsed * 0.9;
      const pulse = 1 + Math.sin(elapsed * 3.0) * 0.09;
      auraRing.scale.set(pulse, pulse, 1);
      qSprite.position.y = 2.08 + Math.sin(elapsed * 3.2) * 0.14;

      for (const m of nestMotes) {
        const t = (elapsed * 0.55 + m.userData.phase) % 1;
        const a = m.userData.angle + elapsed * 0.8;
        const r = 0.95 - t * 0.35;
        m.position.set(Math.cos(a) * r, 0.72 + t * 1.45, Math.sin(a) * r);
        m.scale.setScalar(Math.sin(t * Math.PI) * 0.42 + 0.05);
      }
    }

    // Egg Cradle Tree animations: stored eggs, swaying lanterns & orbiting fireflies
    for (let i = 0; i < treeEggSlots.length; i++) {
      const s = treeEggSlots[i];
      if (s.mesh.visible) {
        s.mesh.rotation.y = elapsed * 0.65 + s.phase;
        s.mesh.position.y = s.baseY + Math.sin(elapsed * 2.0 + s.phase) * 0.04;
        s.halo.rotation.z = elapsed * 0.7 + s.phase;
      }
    }
    for (const l of treeLanterns) {
      l.pivot.rotation.z = Math.sin(elapsed * 1.5 + l.phase) * 0.09;
      l.pivot.rotation.x = Math.cos(elapsed * 1.2 + l.phase) * 0.06;
    }
    for (const f of treeFireflies) {
      const d = f.userData;
      const a = elapsed * d.speed + d.phase;
      f.position.set(
        Math.cos(a) * d.radius,
        d.height + Math.sin(elapsed * 1.8 + d.phase) * 0.32,
        Math.sin(a) * d.radius
      );
      f.rotation.y = elapsed * 2.0;
    }
  }

  function dispose() {
    for (const d of disposables) d.dispose();
  }

  return { group, colliders, interactables, syncEggs, update, dispose };
}
