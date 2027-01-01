// @broodisle-phase11
import * as THREE from 'three';
import { ELEMENTS } from '../data/dragons.js';
import { getTerrainHeight } from './terrain.js';

export const BREEDING_NEST_POS = { x: 9.8, z: -6.8 };
export const EGG_TREE_POS = { x: -6.8, z: 6.2 };
export const MAX_TREE_EGGS = 8;

// 8 curved branch cradle offsets around the Egg Cradle Tree canopy
const BRANCH_SLOTS = [
  { x: -1.75, y: 2.35, z: 0.95 },
  { x: 1.75, y: 2.45, z: 0.95 },
  { x: -1.9, y: 2.7, z: -0.75 },
  { x: 1.9, y: 2.6, z: -0.75 },
  { x: -1.1, y: 3.35, z: 1.45 },
  { x: 1.1, y: 3.4, z: 1.45 },
  { x: -1.15, y: 3.45, z: -1.35 },
  { x: 1.15, y: 3.5, z: -1.35 }
];

function createQuestionMarkTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.beginPath();
    ctx.arc(32, 32, 26, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(72, 34, 118, 0.88)';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#e0b3ff';
    ctx.stroke();

    ctx.font = 'bold 38px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff5ff';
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
  const matObsidian = new THREE.MeshStandardMaterial({ color: '#3b334a', roughness: 0.88, flatShading: true });
  const matPurpleRim = new THREE.MeshStandardMaterial({
    color: '#9b5de5',
    emissive: '#6c2bd9',
    emissiveIntensity: 0.55,
    roughness: 0.35,
    flatShading: true
  });
  const matPurpleAura = new THREE.MeshBasicMaterial({
    color: '#c77dff',
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const matBark = new THREE.MeshStandardMaterial({ color: '#6b4730', roughness: 0.92, flatShading: true });
  const matBarkLight = new THREE.MeshStandardMaterial({ color: '#8a5d3f', roughness: 0.9, flatShading: true });
  const matLeaf = new THREE.MeshStandardMaterial({ color: '#4d9658', roughness: 0.86, flatShading: true });
  const matLeafGlow = new THREE.MeshStandardMaterial({
    color: '#7ac774',
    emissive: '#2c6b36',
    emissiveIntensity: 0.22,
    roughness: 0.82,
    flatShading: true
  });
  const matGold = new THREE.MeshStandardMaterial({ color: '#f0c25b', roughness: 0.45, metalness: 0.25, flatShading: true });

  disposables.push(matObsidian, matPurpleRim, matPurpleAura, matBark, matBarkLight, matLeaf, matLeafGlow, matGold);

  // =========================================================================
  // 1. DEDICATED PURPLE BREEDING NEST (with Purple Aura + Floating ? Symbol)
  // =========================================================================
  const bnY = getTerrainHeight(BREEDING_NEST_POS.x, BREEDING_NEST_POS.z);
  const nestGroup = new THREE.Group();
  nestGroup.position.set(BREEDING_NEST_POS.x, bnY, BREEDING_NEST_POS.z);

  const dais = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.85, 0.34, 10), matObsidian);
  dais.position.y = 0.17;
  dais.receiveShadow = true;

  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.26, 7, 16), matPurpleRim);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.42;
  rim.castShadow = shadows;

  const cushion = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.12, 0.18, 12), matObsidian);
  cushion.position.y = 0.34;

  // Purple aura ring & soft point light (active when a bred egg is inside)
  const auraRing = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.75, 22), matPurpleAura);
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.56;
  auraRing.visible = false;

  const auraLight = new THREE.PointLight('#c77dff', 1.6, 10, 1.6);
  auraLight.position.y = 1.4;
  auraLight.visible = false;

  // Bred mystery egg mesh inside the Purple Breeding Nest
  const eggGeo = new THREE.SphereGeometry(0.46, 12, 10);
  disposables.push(eggGeo);
  const mysteryEggMat = new THREE.MeshStandardMaterial({
    color: '#d8b4fe',
    emissive: '#7e22ce',
    emissiveIntensity: 0.45,
    roughness: 0.32,
    flatShading: true
  });
  disposables.push(mysteryEggMat);

  const nestEggMesh = new THREE.Mesh(eggGeo, mysteryEggMat);
  nestEggMesh.scale.set(0.88, 1.24, 0.88);
  nestEggMesh.position.y = 0.88;
  nestEggMesh.castShadow = shadows;
  nestEggMesh.visible = false;

  // Floating small Question Mark (?) symbol above the bred egg
  const qTex = createQuestionMarkTexture();
  const qMat = new THREE.SpriteMaterial({ map: qTex, transparent: true, depthWrite: false });
  disposables.push(qTex, qMat);
  const qSprite = new THREE.Sprite(qMat);
  qSprite.scale.set(0.62, 0.62, 1);
  qSprite.position.set(0, 1.95, 0);
  qSprite.visible = false;

  nestGroup.add(dais, rim, cushion, auraRing, auraLight, nestEggMesh, qSprite);
  group.add(nestGroup);
  colliders.push({ x: BREEDING_NEST_POS.x, z: BREEDING_NEST_POS.z, r: 1.45 });

  const breedingNestInteract = {
    id: 'interact_breeding_nest',
    type: 'breeding_nest',
    label: 'Breeding Nest (Empty — Breed at Sanctuary)',
    pos: new THREE.Vector3(BREEDING_NEST_POS.x, bnY + 0.9, BREEDING_NEST_POS.z),
    range: 3.8,
    mesh: nestGroup,
    available: true
  };
  interactables.push(breedingNestInteract);

  // =========================================================================
  // 2. EGG CRADLE TREE IN HOME VILLAGE (8 Branches, Holds up to 8 Eggs)
  // =========================================================================
  const treeY = getTerrainHeight(EGG_TREE_POS.x, EGG_TREE_POS.z);
  const treeGroup = new THREE.Group();
  treeGroup.position.set(EGG_TREE_POS.x, treeY, EGG_TREE_POS.z);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.85, 3.6, 8), matBark);
  trunk.position.y = 1.8;
  trunk.castShadow = shadows;
  trunk.receiveShadow = true;
  treeGroup.add(trunk);

  // Sculpted roots
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const root = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 1.3, 6), matBark);
    root.position.set(Math.cos(a) * 0.72, 0.32, Math.sin(a) * 0.72);
    root.rotation.z = -Math.cos(a) * 0.75;
    root.rotation.x = Math.sin(a) * 0.75;
    treeGroup.add(root);
  }

  // Lush storybook canopy clusters
  const canopyTop = new THREE.Mesh(new THREE.IcosahedronGeometry(2.15, 1), matLeaf);
  canopyTop.scale.set(1.25, 0.72, 1.25);
  canopyTop.position.y = 4.65;
  canopyTop.castShadow = shadows;
  const canopyCap = new THREE.Mesh(new THREE.IcosahedronGeometry(1.45, 1), matLeafGlow);
  canopyCap.position.y = 5.55;
  treeGroup.add(canopyTop, canopyCap);

  // 8 branches with cradle cups + 8 toggleable egg meshes
  const treeEggSlots = [];
  const cupGeo = new THREE.TorusGeometry(0.36, 0.08, 6, 12);
  disposables.push(cupGeo);

  BRANCH_SLOTS.forEach((slot) => {
    const start = new THREE.Vector3(0, slot.y - 0.55, 0);
    const end = new THREE.Vector3(slot.x, slot.y, slot.z);
    const len = start.distanceTo(end);
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, len, 6), matBarkLight);
    branch.position.copy(start).lerp(end, 0.5);
    branch.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.clone().sub(start).normalize());
    branch.castShadow = shadows;

    const cup = new THREE.Mesh(cupGeo, matGold);
    cup.rotation.x = Math.PI / 2;
    cup.position.set(slot.x, slot.y + 0.04, slot.z);

    const slotEggMat = new THREE.MeshStandardMaterial({
      color: '#d8b4fe',
      emissive: '#7e22ce',
      emissiveIntensity: 0.4,
      roughness: 0.32,
      flatShading: true
    });
    disposables.push(slotEggMat);

    const slotEgg = new THREE.Mesh(eggGeo, slotEggMat);
    slotEgg.scale.set(0.66, 0.92, 0.66);
    slotEgg.position.set(slot.x, slot.y + 0.38, slot.z);
    slotEgg.visible = false;

    treeGroup.add(branch, cup, slotEgg);
    treeEggSlots.push({ mesh: slotEgg, mat: slotEggMat, baseY: slot.y + 0.38 });
  });

  group.add(treeGroup);
  colliders.push({ x: EGG_TREE_POS.x, z: EGG_TREE_POS.z, r: 1.25 });

  const eggTreeInteract = {
    id: 'interact_egg_tree',
    type: 'egg_tree',
    label: 'Egg Cradle Tree (0/8 Eggs Stored)',
    pos: new THREE.Vector3(EGG_TREE_POS.x, treeY + 1.1, EGG_TREE_POS.z),
    range: 4.0,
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
    auraLight.visible = hasBredEgg;
    qSprite.visible = hasBredEgg;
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
        slot.mat.color.set(elem.accent || '#d8b4fe');
        slot.mat.emissive.set(elem.emissive || '#7e22ce');
      } else {
        slot.mesh.visible = false;
      }
    }
  }

  function update(elapsed) {
    if (hasBredEgg) {
      nestEggMesh.rotation.y = elapsed * 0.8;
      nestEggMesh.position.y = 0.88 + Math.sin(elapsed * 2.4) * 0.06;
      auraRing.rotation.z = elapsed * 0.7;
      const pulse = 1 + Math.sin(elapsed * 3.0) * 0.09;
      auraRing.scale.set(pulse, pulse, 1);
      qSprite.position.y = 1.95 + Math.sin(elapsed * 3.2) * 0.14;
    }
    for (let i = 0; i < treeEggSlots.length; i++) {
      const s = treeEggSlots[i];
      if (s.mesh.visible) {
        s.mesh.rotation.y = elapsed * 0.6 + i;
      }
    }
  }

  function dispose() {
    for (const d of disposables) d.dispose();
  }

  return { group, colliders, interactables, syncEggs, update, dispose };
}
