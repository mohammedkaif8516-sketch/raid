// @broodisle-phase8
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
  const matStone = new THREE.MeshStandardMaterial({ color: '#9ca1a6', roughness: 0.9, flatShading: true });
  const matStoneLight = new THREE.MeshStandardMaterial({ color: '#d8dee8', roughness: 0.82, flatShading: true });
  const matWood = new THREE.MeshStandardMaterial({ color: '#875b39', roughness: 0.9, flatShading: true });
  const matWoodLight = new THREE.MeshStandardMaterial({ color: '#b58457', roughness: 0.88, flatShading: true });
  const matGold = new THREE.MeshStandardMaterial({ color: '#f0c25b', roughness: 0.45, metalness: 0.25, flatShading: true });
  const matSkin = new THREE.MeshStandardMaterial({ color: '#f7c9a6', roughness: 0.78, flatShading: true });
  const matGlass = new THREE.MeshStandardMaterial({
    color: '#c9f2ff',
    emissive: '#5db8cf',
    emissiveIntensity: 0.22,
    roughness: 0.18,
    transparent: true,
    opacity: 0.62
  });
  const matSail = new THREE.MeshStandardMaterial({ color: '#f7eedc', roughness: 0.85, side: THREE.DoubleSide });
  const matStripe = new THREE.MeshStandardMaterial({ color: '#e06d53', roughness: 0.8, side: THREE.DoubleSide });
  const matDark = new THREE.MeshStandardMaterial({ color: '#333642', roughness: 0.75, flatShading: true });

  disposables.push(
    matStone, matStoneLight, matWood, matWoodLight, matGold,
    matSkin, matGlass, matSail, matStripe, matDark
  );

  // =========================================================================
  // 1. THE ISLAND HEART LIGHTHOUSE (0, -15.2) + 7 PERMANENT LIGHT BEAMS
  // =========================================================================
  const heartY = getTerrainHeight(ISLAND_HEART_POS.x, ISLAND_HEART_POS.z);
  const heartGroup = new THREE.Group();
  heartGroup.position.set(ISLAND_HEART_POS.x, heartY, ISLAND_HEART_POS.z);

  const hBase1 = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.1, 0.7, 10), matStone);
  hBase1.position.y = 0.35;
  hBase1.receiveShadow = true;
  const hBase2 = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.8, 0.7, 10), matStoneLight);
  hBase2.position.y = 1.05;
  const hTower = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.85, 6.2, 8), matStoneLight);
  hTower.position.y = 4.4;
  hTower.castShadow = shadows;
  hTower.receiveShadow = true;

  const hCrownRing = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.16, 6, 16), matGold);
  hCrownRing.rotation.x = Math.PI / 2;
  hCrownRing.position.y = 7.6;

  const heartCrystalMat = new THREE.MeshStandardMaterial({
    color: '#ffe699',
    emissive: '#f5a638',
    emissiveIntensity: 0.25,
    roughness: 0.25,
    flatShading: true
  });
  disposables.push(heartCrystalMat);

  const heartCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.35, 0), heartCrystalMat);
  heartCrystal.scale.set(0.85, 1.45, 0.85);
  heartCrystal.position.y = 9.2;

  const heartLight = new THREE.PointLight('#ffd275', 1.2, 26, 1.6);
  heartLight.position.y = 9.4;

  // Victory Golden Crown above the Island Heart (visible after defeating Dreadnought)
  const victoryHalo = new THREE.Mesh(
    new THREE.TorusGeometry(2.4, 0.14, 6, 20),
    new THREE.MeshBasicMaterial({ color: '#ffe580' })
  );
  victoryHalo.rotation.x = Math.PI / 2;
  victoryHalo.position.y = 11.2;
  victoryHalo.visible = Boolean(initialStory?.dreadnoughtDefeated);

  heartGroup.add(hBase1, hBase2, hTower, hCrownRing, heartCrystal, heartLight, victoryHalo);
  group.add(heartGroup);
  colliders.push({ x: ISLAND_HEART_POS.x, z: ISLAND_HEART_POS.z, r: 3.1 });

  const heartFocusWorld = new THREE.Vector3(ISLAND_HEART_POS.x, heartY + 9.2, ISLAND_HEART_POS.z);

  // =========================================================================
  // 2. 3 ANIMATED VILLAGE NPCs (Elder Rowan, Bram the Builder, Mira the Keeper)
  // =========================================================================
  const npcMeshes = [];
  const geoHead = new THREE.IcosahedronGeometry(0.32, 1);
  const geoTorso = new THREE.CylinderGeometry(0.28, 0.42, 0.96, 8);
  const geoMarker = new THREE.OctahedronGeometry(0.18, 0);
  disposables.push(geoHead, geoTorso, geoMarker);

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
    const shawl = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.44, 0.28, 8), accMat);
    shawl.position.y = 1.08;
    const head = new THREE.Mesh(geoHead, matSkin);
    head.position.y = 1.48;
    head.castShadow = shadows;

    // Distinct NPC silhouette props
    if (npc.id === 'elder_rowan') {
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.58, 7), robeMat);
      hat.position.y = 1.92;
      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.95, 5), matWood);
      staff.position.set(0.46, 0.98, 0.12);
      const orb = new THREE.Mesh(geoMarker, markerMat);
      orb.position.set(0.46, 2.02, 0.12);
      ng.add(hat, staff, orb);
    } else if (npc.id === 'bram_builder') {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.24, 8), accMat);
      cap.position.y = 1.76;
      const hammer = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.2), matStone);
      hammer.position.set(-0.46, 1.12, 0.22);
      ng.add(cap, hammer);
    } else {
      const beret = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.55), accMat);
      beret.position.y = 1.56;
      const book = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.42), matGold);
      book.position.set(0.38, 0.92, 0.26);
      ng.add(beret, book);
    }

    const questMarker = new THREE.Mesh(geoMarker, markerMat);
    questMarker.position.y = 2.48;
    ng.add(body, shawl, head, questMarker);

    group.add(ng);
    colliders.push({ x: npc.x, z: npc.z, r: 0.65 });
    npcMeshes.push({ group: ng, marker: questMarker, baseY: ny, phase: npcMeshes.length * 1.4 });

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
  // 3. 7 ELEMENTAL BEACONS (with permanent light beams to the Island Heart)
  // =========================================================================
  const beaconVisuals = new Map();
  const geoPedestal = new THREE.CylinderGeometry(0.95, 1.35, 1.8, 7);
  const geoOrb = new THREE.OctahedronGeometry(0.62, 0);
  disposables.push(geoPedestal, geoOrb);

  for (const b of ELEMENTAL_BEACONS) {
    const by = typeof b.y === 'number' ? b.y : getTerrainHeight(b.x, b.z);
    const elem = ELEMENTS[b.element] || ELEMENTS.fire;
    const isLit = Boolean(initialStory?.beaconsLit?.includes(b.id));

    const bg = new THREE.Group();
    bg.position.set(b.x, by, b.z);

    const ped = new THREE.Mesh(geoPedestal, matStoneLight);
    ped.position.y = 0.9;
    ped.castShadow = shadows;
    ped.receiveShadow = true;

    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.1, 6, 14), matGold);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.85;

    const orbMat = new THREE.MeshStandardMaterial({
      color: isLit ? elem.accent : '#7b7d85',
      emissive: isLit ? elem.emissive : '#1d1e24',
      emissiveIntensity: isLit ? 1.1 : 0.15,
      roughness: 0.3,
      flatShading: true
    });
    disposables.push(orbMat);
    const orb = new THREE.Mesh(geoOrb, orbMat);
    orb.position.y = 2.65;

    bg.add(ped, ring, orb);
    group.add(bg);
    colliders.push({ x: b.x, z: b.z, r: 1.2 });

    // Light beam connecting this beacon directly to the Island Heart crystal
    const startVec = new THREE.Vector3(b.x, by + 2.65, b.z);
    const dist = startVec.distanceTo(heartFocusWorld);
    const beamGeo = new THREE.CylinderGeometry(0.14, 0.22, dist, 6, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: elem.accent,
      transparent: true,
      opacity: 0.38,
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
  // 4. 5 ELEMENTAL EXPLORATION BARRIERS (Metroidvania-lite world locks)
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
      emissiveIntensity: 0.28,
      roughness: 0.45,
      transparent: true,
      opacity: 0.86,
      flatShading: true
    });
    disposables.push(bMat);

    // Sculpted elemental barrier cluster
    for (let i = -1; i <= 1; i++) {
      const pillar = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15 - Math.abs(i) * 0.15, 0), bMat);
      pillar.scale.set(1.0, 1.85 - Math.abs(i) * 0.25, 0.85);
      pillar.position.set(i * 1.15, 1.4, 0);
      pillar.castShadow = shadows;
      bg.add(pillar);
    }

    // Glowing reward chest visible right behind the seal
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.65, 0.7), matGold);
    chest.position.set(0, 0.38, -0.45);
    bg.add(chest);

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
      opened: isOpened,
      available: !isOpened
    };
    barrierVisuals.set(br.id, entry);
    interactables.push(entry);
  }

  // =========================================================================
  // 5. 4 FUNCTIONAL VILLAGE UPGRADES (built dynamically as player upgrades)
  // =========================================================================
  const upgradeMeshes = new Map();

  function buildUpgradeVisual(upId) {
    if (upgradeMeshes.has(upId)) return;
    const spec = VILLAGE_UPGRADES.find((u) => u.id === upId);
    if (!spec) return;
    const uy = getTerrainHeight(spec.pos.x, spec.pos.z);
    const ug = new THREE.Group();
    ug.position.set(spec.pos.x, uy, spec.pos.z);

    if (upId === 'greenhouse') {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.65, 8), matStone);
      base.position.y = 0.32;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(2.35, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), matGlass);
      dome.position.y = 0.6;
      const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), matGold);
      finial.position.y = 3.05;
      ug.add(base, dome, finial);
      colliders.push({ x: spec.pos.x, z: spec.pos.z, r: 2.45 });
    } else if (upId === 'lighthouse') {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.5, 6.2, 8), matStoneLight);
      shaft.position.y = 3.1;
      shaft.castShadow = shadows;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(1.45, 1.3, 8), matStripe);
      cap.position.y = 7.4;
      const lamp = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.55, 0),
        new THREE.MeshBasicMaterial({ color: '#fff3a8' })
      );
      lamp.position.y = 6.45;
      ug.add(shaft, cap, lamp);
      colliders.push({ x: spec.pos.x, z: spec.pos.z, r: 1.5 });
    } else if (upId === 'training_ring') {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.16, 6, 16), matWoodLight);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.48;
      ug.add(ring);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.1, 5), matWood);
        post.position.set(Math.cos(a) * 3.2, 0.55, Math.sin(a) * 3.2);
        ug.add(post);
      }
      const dummyPost = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.8, 6), matWood);
      dummyPost.position.y = 0.9;
      const target = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.16, 10), matStripe);
      target.rotation.x = Math.PI / 2;
      target.position.set(0, 1.35, 0.18);
      ug.add(dummyPost, target);
    } else if (upId === 'trading_post') {
      const counter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.0, 1.3), matWoodLight);
      counter.position.y = 0.5;
      for (const px of [-1.55, 1.55]) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 2.6, 5), matWood);
        p.position.set(px, 1.3, -0.5);
        ug.add(p);
      }
      const awning = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 1.85), matSail);
      awning.position.set(0, 2.55, 0.1);
      awning.rotation.x = 0.18;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.82, 0.16, 0.6), matStripe);
      stripe.position.set(0, 2.56, 0.1);
      stripe.rotation.x = 0.18;
      ug.add(counter, awning, stripe);
      colliders.push({ x: spec.pos.x, z: spec.pos.z, r: 1.85 });
    }

    group.add(ug);
    upgradeMeshes.set(upId, ug);
  }

  for (const upId of initialUpgrades || []) buildUpgradeVisual(upId);

  // =========================================================================
  // 6. ADMIRAL IRONCLAW'S DREADNOUGHT BOSS AIRSHIP (Finale when 7 Beacons Lit)
  // =========================================================================
  const bossGroup = new THREE.Group();
  bossGroup.visible = false;

  const hull = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.4, 10.6), matWood);
  hull.castShadow = shadows;
  const prow = new THREE.Mesh(new THREE.ConeGeometry(2.6, 3.6, 4), matWood);
  prow.rotation.x = Math.PI / 2;
  prow.rotation.y = Math.PI / 4;
  prow.position.z = 7.0;
  const trim = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.45, 10.8), matGold);
  trim.position.y = 0.9;

  // Giant striped cartoon zeppelin balloon overhead
  const balloon = new THREE.Mesh(new THREE.SphereGeometry(4.4, 14, 10), matStripe);
  balloon.scale.set(0.85, 0.72, 1.75);
  balloon.position.y = 6.2;
  const balloonBand = new THREE.Mesh(new THREE.TorusGeometry(3.65, 0.25, 6, 16), matGold);
  balloonBand.position.y = 6.2;

  // Twin spinning side propellers
  const bossProps = [];
  for (const side of [-1, 1]) {
    const prop = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.6, 0.45), matWoodLight);
    prop.position.set(side * 3.2, 0.4, -2.5);
    bossGroup.add(prop);
    bossProps.push(prop);
  }

  // Boss HP bar
  const bossBarBg = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 0.45),
    new THREE.MeshBasicMaterial({ color: '#3b2b20', side: THREE.DoubleSide })
  );
  bossBarBg.position.y = 10.4;
  const bossHpFill = new THREE.Mesh(
    new THREE.PlaneGeometry(5.36, 0.3),
    new THREE.MeshBasicMaterial({ color: '#ff8a5b', side: THREE.DoubleSide })
  );
  bossHpFill.position.z = 0.02;
  bossBarBg.add(bossHpFill);

  bossGroup.add(hull, prow, trim, balloon, balloonBand, bossBarBg);
  group.add(bossGroup);

  const bossEntity = {
    isBoss: true,
    name: "Admiral Ironclaw's Dreadnought",
    pos: new THREE.Vector3(0, 17, -34),
    maxHp: 320,
    hp: 320,
    state: 'inactive', // 'inactive' | 'active' | 'retreat_puff' | 'done'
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
      entry.orbMat.emissiveIntensity = lit ? 1.1 : 0.15;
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
    heartCrystalMat.emissiveIntensity = 0.22 + litRatio * 1.15;
    heartLight.intensity = 1.0 + litRatio * 2.4;
    victoryHalo.visible = Boolean(storyState?.dreadnoughtDefeated);
  }

  syncStoryVisuals(initialStory, initialUpgrades);

  function update(elapsed, dt, camera, playerPos) {
    // Island Heart crystal hover & rotation
    heartCrystal.rotation.y = elapsed * 0.55;
    heartCrystal.position.y = 9.2 + Math.sin(elapsed * 1.6) * 0.25;
    if (victoryHalo.visible) victoryHalo.rotation.z = elapsed * 0.5;

    // Gentle NPC idle motion & look toward player when close
    for (const n of npcMeshes) {
      n.marker.position.y = 2.48 + Math.sin(elapsed * 3.0 + n.phase) * 0.12;
      n.marker.rotation.y = elapsed * 1.8;
      if (playerPos) {
        const dx = playerPos.x - n.group.position.x;
        const dz = playerPos.z - n.group.position.z;
        if (Math.hypot(dx, dz) < 9) {
          n.group.rotation.y = Math.atan2(dx, dz);
        }
      }
    }

    // Beacon orbs gentle bob
    for (const entry of beaconVisuals.values()) {
      entry.orb.rotation.y = elapsed * (entry.lit ? 1.4 : 0.35);
      entry.orb.position.y = 2.65 + Math.sin(elapsed * 2.2) * (entry.lit ? 0.18 : 0.05);
    }

    // Dreadnought Boss Airship orbit & cartoon retreat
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
