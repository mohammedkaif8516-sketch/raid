// @broodisle-overhaul-p8p9
import * as THREE from 'three';
import { ELEMENTS } from '../data/dragons.js';
import {
  ELEMENTAL_BARRIERS,
  ELEMENTAL_BEACONS,
  ISLAND_HEART_POS,
  VILLAGE_NPCS,
  VILLAGE_UPGRADES
} from '../data/quests.js';
import { getTerrainHeight } from './terrain.js';

export function createStoryWorld(preset, initialStory, initialUpgrades = []) {
  const group = new THREE.Group();
  const colliders = [];
  const interactables = [];
  const disposables = [];
  const shadows = preset.shadowsEnabled;

  // Shared storybook materials
  const matStone = new THREE.MeshStandardMaterial({ color: '#949aa1', roughness: 0.9, flatShading: true });
  const matStoneLight = new THREE.MeshStandardMaterial({ color: '#dce2eb', roughness: 0.82, flatShading: true });
  const matStoneDark = new THREE.MeshStandardMaterial({ color: '#6b7078', roughness: 0.92, flatShading: true });
  const matWood = new THREE.MeshStandardMaterial({ color: '#825736', roughness: 0.9, flatShading: true });
  const matWoodLight = new THREE.MeshStandardMaterial({ color: '#b8885c', roughness: 0.88, flatShading: true });
  const matGold = new THREE.MeshStandardMaterial({ color: '#f2c663', roughness: 0.42, metalness: 0.28, flatShading: true });
  const matSkin = new THREE.MeshStandardMaterial({ color: '#f7c9a6', roughness: 0.78, flatShading: true });
  const matLeaf = new THREE.MeshStandardMaterial({ color: '#5ca856', roughness: 0.86, flatShading: true });
  const matGlass = new THREE.MeshStandardMaterial({
    color: '#c9f2ff',
    emissive: '#5db8cf',
    emissiveIntensity: 0.25,
    roughness: 0.16,
    transparent: true,
    opacity: 0.56
  });
  const matSail = new THREE.MeshStandardMaterial({ color: '#f7eedc', roughness: 0.85, side: THREE.DoubleSide });
  const matStripe = new THREE.MeshStandardMaterial({ color: '#e06d53', roughness: 0.8, side: THREE.DoubleSide });
  const matDark = new THREE.MeshStandardMaterial({ color: '#2b2d36', roughness: 0.65, flatShading: true });
  const matWarmGlow = new THREE.MeshStandardMaterial({
    color: '#ffe8a3',
    emissive: '#f5a942',
    emissiveIntensity: 0.95,
    roughness: 0.3
  });

  disposables.push(
    matStone, matStoneLight, matStoneDark, matWood, matWoodLight, matGold,
    matSkin, matLeaf, matGlass, matSail, matStripe, matDark, matWarmGlow
  );

  // =========================================================================
  // 1. THE ISLAND HEART LIGHTHOUSE — Buttressed Spire, Astrolabe Rings & Crown
  // =========================================================================
  const heartY = getTerrainHeight(ISLAND_HEART_POS.x, ISLAND_HEART_POS.z);
  const heartGroup = new THREE.Group();
  heartGroup.position.set(ISLAND_HEART_POS.x, heartY, ISLAND_HEART_POS.z);

  const hBase1 = new THREE.Mesh(new THREE.CylinderGeometry(3.7, 4.4, 0.75, 10), matStoneDark);
  hBase1.position.y = 0.37;
  hBase1.receiveShadow = true;
  const hBase2 = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.2, 0.75, 10), matStoneLight);
  hBase2.position.y = 1.12;
  const hTower = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.95, 6.4, 8), matStoneLight);
  hTower.position.y = 4.6;
  hTower.castShadow = shadows;
  hTower.receiveShadow = true;

  // 4 sculpted stone buttresses + golden arch trim
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const buttress = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.6, 1.15), matStone);
    buttress.position.set(Math.cos(a) * 1.95, 2.8, Math.sin(a) * 1.95);
    buttress.rotation.y = -a + Math.PI / 2;
    buttress.castShadow = shadows;
    heartGroup.add(buttress);
  }

  const hBalcony = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 1.45, 0.45, 8), matStone);
  hBalcony.position.y = 7.7;
  const hCrownRing = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.14, 6, 18), matGold);
  hCrownRing.rotation.x = Math.PI / 2;
  hCrownRing.position.y = 7.95;

  // Twin orbiting golden astrolabe rings around the Heart Crystal
  const hAstro1 = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.075, 6, 22), matGold);
  hAstro1.position.y = 9.5;
  const hAstro2 = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.065, 6, 18), matGold);
  hAstro2.position.y = 9.5;

  const heartCrystalMat = new THREE.MeshStandardMaterial({
    color: '#ffe699',
    emissive: '#f5a638',
    emissiveIntensity: 0.25,
    roughness: 0.22,
    flatShading: true
  });
  disposables.push(heartCrystalMat);

  const heartCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.38, 0), heartCrystalMat);
  heartCrystal.scale.set(0.85, 1.5, 0.85);
  heartCrystal.position.y = 9.5;

  const heartLight = new THREE.PointLight('#ffd275', 1.2, 28, 1.6);
  heartLight.position.y = 9.6;

  const victoryHalo = new THREE.Mesh(
    new THREE.TorusGeometry(2.55, 0.14, 6, 24),
    new THREE.MeshBasicMaterial({ color: '#ffe580' })
  );
  victoryHalo.rotation.x = Math.PI / 2;
  victoryHalo.position.y = 11.7;
  victoryHalo.visible = Boolean(initialStory?.dreadnoughtDefeated);

  heartGroup.add(hBase1, hBase2, hTower, hBalcony, hCrownRing, hAstro1, hAstro2, heartCrystal, heartLight, victoryHalo);
  group.add(heartGroup);
  colliders.push({ x: ISLAND_HEART_POS.x, z: ISLAND_HEART_POS.z, r: 3.2 });

  const heartFocusWorld = new THREE.Vector3(ISLAND_HEART_POS.x, heartY + 9.5, ISLAND_HEART_POS.z);

  // =========================================================================
  // 2. 3 ARTICULATED VILLAGE NPCs (Elder Rowan, Bram, Mira)
  // =========================================================================
  const npcMeshes = [];
  const geoHead = new THREE.IcosahedronGeometry(0.32, 1);
  const geoTorso = new THREE.CylinderGeometry(0.28, 0.44, 0.98, 8);
  const geoArm = new THREE.CapsuleGeometry(0.085, 0.32, 4, 5);
  const geoEye = new THREE.SphereGeometry(0.042, 5, 4);
  const geoMarker = new THREE.OctahedronGeometry(0.18, 0);
  disposables.push(geoHead, geoTorso, geoArm, geoEye, geoMarker);

  for (const npc of VILLAGE_NPCS) {
    const ny = getTerrainHeight(npc.x, npc.z);
    const ng = new THREE.Group();
    ng.position.set(npc.x, ny, npc.z);

    const robeMat = new THREE.MeshStandardMaterial({ color: npc.robeColor, roughness: 0.85, flatShading: true });
    const accMat = new THREE.MeshStandardMaterial({ color: npc.accentColor, roughness: 0.65, flatShading: true });
    const markerMat = new THREE.MeshBasicMaterial({ color: '#ffe066' });
    disposables.push(robeMat, accMat, markerMat);

    const body = new THREE.Mesh(geoTorso, robeMat);
    body.position.y = 0.72;
    body.castShadow = shadows;
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.4, 0.12, 8), matDark);
    belt.position.y = 0.62;
    const shawl = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.46, 0.28, 8), accMat);
    shawl.position.y = 1.1;
    const head = new THREE.Mesh(geoHead, matSkin);
    head.position.y = 1.5;
    head.castShadow = shadows;

    const eyeL = new THREE.Mesh(geoEye, matDark);
    eyeL.position.set(-0.11, 1.53, 0.28);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.11;

    const armL = new THREE.Mesh(geoArm, robeMat);
    armL.position.set(-0.42, 0.92, 0.06);
    armL.rotation.z = 0.2;
    const armR = new THREE.Mesh(geoArm, robeMat);
    armR.position.set(0.42, 0.92, 0.06);
    armR.rotation.z = -0.2;

    if (npc.id === 'elder_rowan') {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.58, 0.08, 10), robeMat);
      brim.position.y = 1.72;
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.62, 8), robeMat);
      hat.position.y = 2.04;
      const beard = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.38, 6), matSail);
      beard.rotation.x = Math.PI;
      beard.position.set(0, 1.24, 0.24);
      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 2.05, 5), matWood);
      staff.position.set(0.48, 1.02, 0.16);
      const orb = new THREE.Mesh(geoMarker, matWarmGlow);
      orb.position.set(0.48, 2.1, 0.16);
      ng.add(brim, hat, beard, staff, orb);
    } else if (npc.id === 'bram_builder') {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.38, 0.24, 8), accMat);
      cap.position.y = 1.78;
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.24), matWood);
      visor.position.set(0, 1.68, 0.26);
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.72, 5), matWood);
      handle.position.set(-0.46, 0.96, 0.24);
      handle.rotation.x = 0.4;
      const hammer = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.2), matStoneDark);
      hammer.position.set(-0.46, 1.24, 0.38);
      ng.add(cap, visor, handle, hammer);
    } else {
      const beret = new THREE.Mesh(new THREE.SphereGeometry(0.37, 9, 5, 0, Math.PI * 2, 0, Math.PI * 0.55), accMat);
      beret.position.y = 1.58;
      const glasses = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 5, 10), matGold);
      glasses.position.set(-0.11, 1.53, 0.31);
      const glassesR = glasses.clone();
      glassesR.position.x = 0.11;
      const book = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.09, 0.44), matGold);
      book.position.set(0.38, 0.92, 0.3);
      book.rotation.x = -0.35;
      ng.add(beret, glasses, glassesR, book);
    }

    const questMarker = new THREE.Mesh(geoMarker, markerMat);
    questMarker.position.y = 2.6;
    ng.add(body, belt, shawl, head, eyeL, eyeR, armL, armR, questMarker);

    group.add(ng);
    colliders.push({ x: npc.x, z: npc.z, r: 0.65 });
    npcMeshes.push({ group: ng, marker: questMarker, armR, baseY: ny, phase: npcMeshes.length * 1.4 });

    interactables.push({
      id: `npc_${npc.id}`,
      type: 'npc',
      npcId: npc.id,
      label: `Talk to ${npc.name} (${npc.role})`,
      pos: new THREE.Vector3(npc.x, ny + 1.0, npc.z),
      range: 3.8,
      mesh: ng,
      available: true
    });
  }

  // =========================================================================
  // 3. 7 ELEMENTAL BEACONS (Stepped Plinths, Rune Rings & Beams)
  // =========================================================================
  const beaconVisuals = new Map();
  const geoPedBase = new THREE.CylinderGeometry(1.45, 1.75, 0.45, 8);
  const geoPedestal = new THREE.CylinderGeometry(0.9, 1.28, 1.75, 8);
  const geoOrb = new THREE.OctahedronGeometry(0.65, 0);
  disposables.push(geoPedBase, geoPedestal, geoOrb);

  for (const b of ELEMENTAL_BEACONS) {
    const by = typeof b.y === 'number' ? b.y : getTerrainHeight(b.x, b.z);
    const elem = ELEMENTS[b.element] || ELEMENTS.fire;
    const isLit = Boolean(initialStory?.beaconsLit?.includes(b.id));

    const bg = new THREE.Group();
    bg.position.set(b.x, by, b.z);

    const pBase = new THREE.Mesh(geoPedBase, matStoneDark);
    pBase.position.y = 0.22;
    pBase.receiveShadow = true;
    const ped = new THREE.Mesh(geoPedestal, matStoneLight);
    ped.position.y = 1.15;
    ped.castShadow = shadows;
    ped.receiveShadow = true;

    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.1, 6, 16), matGold);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 2.08;

    const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.055, 6, 16), matGold);
    haloRing.position.y = 2.95;

    const orbMat = new THREE.MeshStandardMaterial({
      color: isLit ? elem.accent : '#7b7d85',
      emissive: isLit ? elem.emissive : '#1d1e24',
      emissiveIntensity: isLit ? 1.15 : 0.15,
      roughness: 0.26,
      flatShading: true
    });
    disposables.push(orbMat);
    const orb = new THREE.Mesh(geoOrb, orbMat);
    orb.scale.set(0.88, 1.25, 0.88);
    orb.position.y = 2.95;

    bg.add(pBase, ped, ring, haloRing, orb);
    group.add(bg);
    colliders.push({ x: b.x, z: b.z, r: 1.35 });

    const startVec = new THREE.Vector3(b.x, by + 2.95, b.z);
    const dist = startVec.distanceTo(heartFocusWorld);
    const beamGeo = new THREE.CylinderGeometry(0.15, 0.24, dist, 6, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: elem.accent,
      transparent: true,
      opacity: 0.42,
      depthWrite: false
    });
    disposables.push(beamGeo, beamMat);

    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.copy(startVec).lerp(heartFocusWorld, 0.5);
    beam.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      heartFocusWorld.clone().sub(startVec).normalize()
    );
    beam.visible = isLit;
    group.add(beam);

    const entry = {
      id: b.id,
      type: 'beacon',
      beacon: b,
      label: isLit ? `${b.name} (Awakened)` : `Awaken ${b.name} (${elem.name} Dragon)`,
      pos: new THREE.Vector3(b.x, by + 1.4, b.z),
      range: 4.5,
      mesh: bg,
      orb,
      haloRing,
      orbMat,
      beam,
      elem,
      lit: isLit,
      available: !isLit
    };
    beaconVisuals.set(b.id, entry);
    interactables.push(entry);
  }

  // =========================================================================
  // 4. 5 SCULPTED ELEMENTAL EXPLORATION BARRIERS
  // =========================================================================
  const barrierVisuals = new Map();
  for (const br of ELEMENTAL_BARRIERS) {
    const by = typeof br.y === 'number' ? br.y : getTerrainHeight(br.x, br.z);
    const isOpened = Boolean(initialStory?.barriersOpened?.includes(br.id));

    const bg = new THREE.Group();
    bg.position.set(br.x, by, br.z);

    const bMat = new THREE.MeshStandardMaterial({
      color: br.color,
      emissive: br.color,
      emissiveIntensity: 0.34,
      roughness: 0.38,
      transparent: true,
      opacity: 0.88,
      flatShading: true
    });
    disposables.push(bMat);

    for (let i = -2; i <= 2; i++) {
      const hScale = 2.0 - Math.abs(i) * 0.32;
      const shard = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.85, 5), bMat);
      shard.scale.set(1.0, hScale, 0.85);
      shard.position.set(i * 0.72, hScale * 0.82, Math.abs(i) * 0.14);
      shard.rotation.z = -i * 0.12;
      shard.castShadow = shadows;
      bg.add(shard);
    }

    const sealRing = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.08, 6, 16), matGold);
    sealRing.position.set(0, 1.45, 0.52);
    bg.add(sealRing);

    // Ornate treasure chest nestled behind the barrier
    const chestBase = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.58, 0.7), matWood);
    chestBase.position.set(0, 0.3, -0.5);
    const chestLid = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.22, 0.74), matGold);
    chestLid.position.set(0, 0.66, -0.5);
    bg.add(chestBase, chestLid);

    bg.visible = !isOpened;
    group.add(bg);

    const reqText = br.requiredElements.map((e) => ELEMENTS[e]?.name || e).join(' / ');
    const entry = {
      id: br.id,
      type: 'barrier',
      barrier: br,
      label: `Unseal ${br.name} (${reqText} Dragon)`,
      pos: new THREE.Vector3(br.x, by + 1.0, br.z),
      range: 4.4,
      mesh: bg,
      sealRing,
      opened: isOpened,
      available: !isOpened
    };
    barrierVisuals.set(br.id, entry);
    interactables.push(entry);
  }

  // =========================================================================
  // 5. 4 DETAILED VILLAGE UPGRADES (Greenhouse, Lighthouse, Ring, Trading Post)
  // =========================================================================
  const upgradeMeshes = new Map();
  let lighthouseBeam = null;

  function buildUpgradeVisual(upId) {
    if (upgradeMeshes.has(upId)) return;
    const spec = VILLAGE_UPGRADES.find((u) => u.id === upId);
    if (!spec) return;
    const uy = getTerrainHeight(spec.pos.x, spec.pos.z);
    const ug = new THREE.Group();
    ug.position.set(spec.pos.x, uy, spec.pos.z);

    if (upId === 'greenhouse') {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.7, 0.75, 10), matStone);
      base.position.y = 0.37;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(2.4, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), matGlass);
      dome.position.y = 0.7;
      // Timber ribs & lush interior greenery
      for (let i = 0; i < 4; i++) {
        const rib = new THREE.Mesh(new THREE.TorusGeometry(2.42, 0.06, 5, 16, Math.PI), matWoodLight);
        rib.position.y = 0.7;
        rib.rotation.y = (i / 4) * Math.PI;
        ug.add(rib);
      }
      for (const [px, pz] of [[-0.8, 0.4], [0.8, -0.3], [0, -0.9]]) {
        const plant = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 0), matLeaf);
        plant.position.set(px, 1.05, pz);
        ug.add(plant);
      }
      const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), matGold);
      finial.position.y = 3.25;
      ug.add(base, dome, finial);
      colliders.push({ x: spec.pos.x, z: spec.pos.z, r: 2.5 });
    } else if (upId === 'lighthouse') {
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.95, 0.6, 8), matStoneDark);
      plinth.position.y = 0.3;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.55, 6.2, 8), matStoneLight);
      shaft.position.y = 3.4;
      shaft.castShadow = shadows;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(1.26, 1.38, 1.1, 8), matStripe);
      band.position.y = 3.5;
      const gallery = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.25, 0.35, 8), matWood);
      gallery.position.y = 6.5;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(1.5, 1.35, 8), matStripe);
      cap.position.y = 7.95;
      const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.52, 0), matWarmGlow);
      lamp.position.y = 6.95;
      const beamCone = new THREE.Mesh(
        new THREE.ConeGeometry(1.4, 9.5, 10, 1, true),
        new THREE.MeshBasicMaterial({ color: '#fff3a8', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
      );
      beamCone.rotation.z = Math.PI / 2;
      beamCone.position.set(4.8, 6.95, 0);
      lighthouseBeam = new THREE.Group();
      lighthouseBeam.position.y = 6.95;
      beamCone.position.y = 0;
      lighthouseBeam.add(beamCone);
      ug.add(plinth, shaft, band, gallery, cap, lamp, lighthouseBeam);
      colliders.push({ x: spec.pos.x, z: spec.pos.z, r: 1.65 });
    } else if (upId === 'training_ring') {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.16, 6, 18), matWoodLight);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.5;
      ug.add(ring);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.25, 5), matWood);
        post.position.set(Math.cos(a) * 3.25, 0.62, Math.sin(a) * 3.25);
        ug.add(post);
      }
      const dummyPost = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 2.0, 6), matWood);
      dummyPost.position.y = 1.0;
      const crossBar = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.14, 0.14), matWood);
      crossBar.position.y = 1.5;
      const target = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.18, 10), matStripe);
      target.rotation.x = Math.PI / 2;
      target.position.set(0, 1.45, 0.2);
      const bullseye = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.2, 10), matSail);
      bullseye.rotation.x = Math.PI / 2;
      bullseye.position.set(0, 1.45, 0.22);
      ug.add(dummyPost, crossBar, target, bullseye);
    } else if (upId === 'trading_post') {
      const counter = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.05, 1.35), matWoodLight);
      counter.position.y = 0.52;
      for (const px of [-1.62, 1.62]) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 2.7, 5), matWood);
        p.position.set(px, 1.35, -0.5);
        ug.add(p);
      }
      const awning = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.14, 1.95), matSail);
      awning.position.set(0, 2.65, 0.12);
      awning.rotation.x = 0.18;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(4.02, 0.16, 0.65), matStripe);
      stripe.position.set(0, 2.66, 0.12);
      stripe.rotation.x = 0.18;
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.65, 0.7), matWood);
      crate.position.set(2.15, 0.34, 0.15);
      const stallLantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), matWarmGlow);
      stallLantern.position.set(-1.55, 2.25, 0.65);
      ug.add(counter, awning, stripe, crate, stallLantern);
      colliders.push({ x: spec.pos.x, z: spec.pos.z, r: 1.9 });
    }

    group.add(ug);
    upgradeMeshes.set(upId, ug);
  }

  for (const upId of initialUpgrades || []) buildUpgradeVisual(upId);

  // =========================================================================
  // 6. ADMIRAL IRONCLAW'S DREADNOUGHT BOSS AIRSHIP
  // =========================================================================
  const bossGroup = new THREE.Group();
  bossGroup.visible = false;

  const hull = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.4, 10.6), matWood);
  hull.castShadow = shadows;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.2, 10.0), matWoodLight);
  deck.position.y = 1.25;
  const prow = new THREE.Mesh(new THREE.ConeGeometry(2.6, 3.8, 4), matWood);
  prow.rotation.x = Math.PI / 2;
  prow.rotation.y = Math.PI / 4;
  prow.position.z = 7.1;
  const bowsprit = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 3.8, 6), matGold);
  bowsprit.rotation.x = Math.PI / 2 - 0.25;
  bowsprit.position.set(0, 1.35, 9.2);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(5.55, 0.45, 10.85), matGold);
  trim.position.y = 0.92;

  const balloon = new THREE.Mesh(new THREE.SphereGeometry(4.4, 16, 12), matStripe);
  balloon.scale.set(0.86, 0.72, 1.78);
  balloon.position.y = 6.4;
  const balloonBand = new THREE.Mesh(new THREE.TorusGeometry(3.7, 0.25, 6, 18), matGold);
  balloonBand.position.y = 6.4;
  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.8, 2.6), matSail);
  tailFin.position.set(0, 6.6, -7.4);

  // Rigging ropes & brass net-cannons
  for (const side of [-1, 1]) {
    for (const rz of [-3.2, 3.2]) {
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.4, 4), matWoodLight);
      rope.position.set(side * 2.2, 3.4, rz);
      rope.rotation.z = side * -0.18;
      bossGroup.add(rope);
    }
    const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 1.6, 8), matDark);
    cannon.rotation.z = Math.PI / 2;
    cannon.position.set(side * 2.95, 1.4, 1.6);
    bossGroup.add(cannon);
  }

  const bossProps = [];
  for (const side of [-1, 1]) {
    const prop = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.8, 0.48), matWoodLight);
    prop.position.set(side * 3.3, 0.4, -2.6);
    bossGroup.add(prop);
    bossProps.push(prop);
  }

  const bossBarBg = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 0.45),
    new THREE.MeshBasicMaterial({ color: '#3b2b20', side: THREE.DoubleSide })
  );
  bossBarBg.position.y = 10.7;
  const bossHpFill = new THREE.Mesh(
    new THREE.PlaneGeometry(5.36, 0.3),
    new THREE.MeshBasicMaterial({ color: '#ff8a5b', side: THREE.DoubleSide })
  );
  bossHpFill.position.z = 0.02;
  bossBarBg.add(bossHpFill);

  bossGroup.add(hull, deck, prow, bowsprit, trim, balloon, balloonBand, tailFin, bossBarBg);
  group.add(bossGroup);

  const bossEntity = {
    isBoss: true,
    name: "Admiral Ironclaw's Dreadnought",
    pos: new THREE.Vector3(0, 17, -34),
    maxHp: 320,
    hp: 320,
    state: 'inactive',
    orbitAngle: 0,
    hitFlash: 0,
    retreatTimer: 0,
    takeCartoonHit(amount) {
      if (this.state !== 'active') return false;
      this.hp = Math.max(0, this.hp - amount);
      this.hitFlash = 0.25;
      const ratio = Math.max(0.001, this.hp / this.maxHp);
      bossHpFill.scale.x = ratio;
      bossHpFill.position.x = -(1 - ratio) * 2.68;
      if (this.hp <= 0) {
        this.state = 'retreat_puff';
        this.retreatTimer = 1.4;
        bossBarBg.visible = false;
        return true;
      }
      return false;
    }
  };

  function summonDreadnought() {
    if (bossEntity.state === 'active') return false;
    bossEntity.hp = bossEntity.maxHp;
    bossEntity.state = 'active';
    bossEntity.orbitAngle = 0;
    bossHpFill.scale.x = 1;
    bossHpFill.position.x = 0;
    bossBarBg.visible = true;
    bossGroup.scale.setScalar(1);
    bossGroup.visible = true;
    return true;
  }

  function syncStoryVisuals(storyState, upgradesList = []) {
    const litList = storyState?.beaconsLit || [];
    for (const [id, entry] of beaconVisuals.entries()) {
      const lit = litList.includes(id);
      entry.lit = lit;
      entry.available = !lit;
      entry.beam.visible = lit;
      entry.orbMat.color.set(lit ? entry.elem.accent : '#7b7d85');
      entry.orbMat.emissive.set(lit ? entry.elem.emissive : '#1d1e24');
      entry.orbMat.emissiveIntensity = lit ? 1.15 : 0.15;
      entry.label = lit ? `${entry.beacon.name} (Awakened)` : `Awaken ${entry.beacon.name} (${entry.elem.name} Dragon)`;
    }

    const openedList = storyState?.barriersOpened || [];
    for (const [id, entry] of barrierVisuals.entries()) {
      const opened = openedList.includes(id);
      entry.opened = opened;
      entry.available = !opened;
      entry.mesh.visible = !opened;
    }

    for (const upId of upgradesList) buildUpgradeVisual(upId);

    const litRatio = litList.length / ELEMENTAL_BEACONS.length;
    heartCrystalMat.emissiveIntensity = 0.25 + litRatio * 1.15;
    heartLight.intensity = 1.1 + litRatio * 2.5;
    victoryHalo.visible = Boolean(storyState?.dreadnoughtDefeated);
  }

  syncStoryVisuals(initialStory, initialUpgrades);

  function update(elapsed, dt, camera, playerPos) {
    heartCrystal.rotation.y = elapsed * 0.55;
    heartCrystal.position.y = 9.5 + Math.sin(elapsed * 1.6) * 0.24;
    hAstro1.rotation.x = Math.PI * 0.35 + elapsed * 0.45;
    hAstro1.rotation.y = elapsed * 0.7;
    hAstro2.rotation.x = -Math.PI * 0.4 + elapsed * 0.6;
    hAstro2.rotation.z = elapsed * 0.55;
    if (victoryHalo.visible) victoryHalo.rotation.z = elapsed * 0.5;
    if (lighthouseBeam) lighthouseBeam.rotation.y = elapsed * 0.85;

    for (const n of npcMeshes) {
      n.marker.position.y = 2.6 + Math.sin(elapsed * 3.0 + n.phase) * 0.12;
      n.marker.rotation.y = elapsed * 1.8;
      n.armR.rotation.x = Math.sin(elapsed * 2.0 + n.phase) * 0.12;
      if (playerPos) {
        const dx = playerPos.x - n.group.position.x;
        const dz = playerPos.z - n.group.position.z;
        if (Math.hypot(dx, dz) < 9) {
          n.group.rotation.y = Math.atan2(dx, dz);
        }
      }
    }

    for (const entry of beaconVisuals.values()) {
      entry.orb.rotation.y = elapsed * (entry.lit ? 1.45 : 0.35);
      entry.orb.position.y = 2.95 + Math.sin(elapsed * 2.2) * (entry.lit ? 0.18 : 0.05);
      entry.haloRing.rotation.x = Math.PI * 0.3 + elapsed * (entry.lit ? 1.2 : 0.25);
      entry.haloRing.rotation.y = elapsed * (entry.lit ? 0.9 : 0.2);
    }

    for (const entry of barrierVisuals.values()) {
      if (!entry.opened) entry.sealRing.rotation.z = elapsed * 0.8;
    }

    if (bossEntity.state === 'active') {
      bossEntity.orbitAngle += dt * 0.24;
      const bx = Math.cos(bossEntity.orbitAngle) * 28;
      const bz = -10 + Math.sin(bossEntity.orbitAngle) * 24;
      const by = 16.5 + Math.sin(elapsed * 1.2) * 1.4;
      bossEntity.pos.set(bx, by, bz);
      bossGroup.position.copy(bossEntity.pos);
      bossGroup.rotation.y = -bossEntity.orbitAngle;
      for (const p of bossProps) p.rotation.x = elapsed * 16;
      if (camera) bossBarBg.lookAt(camera.position);

      if (bossEntity.hitFlash > 0) {
        bossEntity.hitFlash = Math.max(0, bossEntity.hitFlash - dt);
        const s = 1 + Math.sin((bossEntity.hitFlash / 0.25) * Math.PI) * 0.08;
        bossGroup.scale.setScalar(s);
      } else {
        bossGroup.scale.setScalar(1);
      }
    } else if (bossEntity.state === 'retreat_puff') {
      bossEntity.retreatTimer -= dt;
      bossGroup.rotation.y += dt * 4.5;
      bossGroup.position.y += dt * 6.5;
      const sc = Math.max(0.01, bossEntity.retreatTimer / 1.4);
      bossGroup.scale.setScalar(sc);
      if (bossEntity.retreatTimer <= 0) {
        bossEntity.state = 'done';
        bossGroup.visible = false;
      }
    }
  }

  function dispose() {
    for (const d of disposables) d.dispose();
  }

  return {
    group,
    colliders,
    interactables,
    bossEntity,
    summonDreadnought,
    syncStoryVisuals,
    update,
    dispose
  };
}
