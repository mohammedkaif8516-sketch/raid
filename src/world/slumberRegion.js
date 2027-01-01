// @fix-zfight-slumber
// @broodisle-phase10-overhaul
import * as THREE from 'three';
import { ELEMENTS } from '../data/dragons.js';

export const SLUMBER_ISLAND_CENTER = { x: 148, z: 42, radius: 42 };
export const SLUMBER_CAVE_ORIGIN = { x: 138, y: 4.2, z: 42, yaw: Math.PI * 0.5 };

const COS_Y = Math.cos(SLUMBER_CAVE_ORIGIN.yaw);
const SIN_Y = Math.sin(SLUMBER_CAVE_ORIGIN.yaw);

export function slumberLocalToWorld(lx, ly, lz, out = new THREE.Vector3()) {
  const wx = SLUMBER_CAVE_ORIGIN.x + lx * COS_Y + lz * SIN_Y;
  const wz = SLUMBER_CAVE_ORIGIN.z - lx * SIN_Y + lz * COS_Y;
  return out.set(wx, SLUMBER_CAVE_ORIGIN.y + ly, wz);
}

export function worldToSlumberLocal(wx, wz) {
  const dx = wx - SLUMBER_CAVE_ORIGIN.x;
  const dz = wz - SLUMBER_CAVE_ORIGIN.z;
  return {
    lx: dx * COS_Y - dz * SIN_Y,
    lz: dx * SIN_Y + dz * COS_Y
  };
}

export function getSlumberCaveCameraBounds(wx, wy, wz) {
  if (wy > SLUMBER_CAVE_ORIGIN.y + 11.5) return null;
  const { lx, lz } = worldToSlumberLocal(wx, wz);
  if (lz < -2.5 || lz > 51.5) return null;
  const halfWidth = lz > 6 && lz < 47 ? 10.5 : 7.0;
  if (Math.abs(lx) > halfWidth) return null;

  const ceilingRel = lz > 6 && lz < 47 ? 10.8 : 8.0;
  return {
    inside: true,
    maxDistance: 6.4,
    maxPitch: 0.38,
    maxCamY: SLUMBER_CAVE_ORIGIN.y + ceilingRel - 0.75
  };
}

const NEST_LAYOUT = [
  { id: 'hib_fire_1', element: 'fire', name: 'Ember Slumber Nest I', lx: -6.2, lz: 10.5 },
  { id: 'hib_fire_2', element: 'fire', name: 'Ember Slumber Nest II', lx: 6.2, lz: 10.5 },
  { id: 'hib_water_1', element: 'water', name: 'Tide Slumber Nest I', lx: -6.2, lz: 17.0 },
  { id: 'hib_water_2', element: 'water', name: 'Tide Slumber Nest II', lx: 6.2, lz: 17.0 },
  { id: 'hib_earth_1', element: 'earth', name: 'Moss Slumber Nest I', lx: -6.2, lz: 23.5 },
  { id: 'hib_earth_2', element: 'earth', name: 'Moss Slumber Nest II', lx: 6.2, lz: 23.5 },
  { id: 'hib_air_1', element: 'air', name: 'Zephyr Slumber Nest I', lx: -6.2, lz: 30.0 },
  { id: 'hib_air_2', element: 'air', name: 'Zephyr Slumber Nest II', lx: 6.2, lz: 30.0 },
  { id: 'hib_frost_1', element: 'frost', name: 'Glacier Slumber Nest I', lx: -6.2, lz: 36.5 },
  { id: 'hib_frost_2', element: 'frost', name: 'Glacier Slumber Nest II', lx: 6.2, lz: 36.5 },
  { id: 'hib_light_1', element: 'light', name: 'Sunbeam Slumber Nest', lx: -6.2, lz: 43.0 },
  { id: 'hib_shadow_1', element: 'shadow', name: 'Starlight Slumber Nest', lx: 6.2, lz: 43.0 }
];

export const HIBERNATION_NESTS = NEST_LAYOUT.map((n) => {
  const wp = slumberLocalToWorld(n.lx, 0.28, n.lz);
  return {
    ...n,
    worldPos: { x: Number(wp.x.toFixed(2)), y: Number(wp.y.toFixed(2)), z: Number(wp.z.toFixed(2)) }
  };
});

export function getHibernationNestById(id) {
  return HIBERNATION_NESTS.find((n) => n.id === id) || null;
}

export function createSlumberRegion(preset) {
  const group = new THREE.Group();
  const caveGroup = new THREE.Group();
  caveGroup.position.set(SLUMBER_CAVE_ORIGIN.x, SLUMBER_CAVE_ORIGIN.y, SLUMBER_CAVE_ORIGIN.z);
  caveGroup.rotation.y = SLUMBER_CAVE_ORIGIN.yaw;
  group.add(caveGroup);

  const colliders = [];
  const interactables = [];
  const disposables = [];
  const animatedCrests = [];
  const floatingMotes = [];
  const shadows = preset.shadowsEnabled;

  const addLocalCollider = (lx, lz, r) => {
    const wp = slumberLocalToWorld(lx, 0, lz);
    colliders.push({ x: wp.x, z: wp.z, r });
  };

  // Rich Golden-Autumn & Amber-Basalt Sanctuary Materials
  const matBasalt = new THREE.MeshStandardMaterial({ color: '#4a434a', roughness: 0.94, flatShading: true });
  const matCaveWall = new THREE.MeshStandardMaterial({ color: '#38323b', roughness: 0.94, flatShading: true });
  const matSlate = new THREE.MeshStandardMaterial({ color: '#5f5968', roughness: 0.9, flatShading: true });
  const matMoss = new THREE.MeshStandardMaterial({ color: '#5d8c52', roughness: 0.9, flatShading: true });
  const matAutumnGold = new THREE.MeshStandardMaterial({ color: '#e8a246', roughness: 0.84, flatShading: true });
  const matAutumnRed = new THREE.MeshStandardMaterial({ color: '#cf5c40', roughness: 0.85, flatShading: true });
  const matAutumnAmber = new THREE.MeshStandardMaterial({ color: '#f2c15c', roughness: 0.82, flatShading: true });
  const matWood = new THREE.MeshStandardMaterial({ color: '#754b30', roughness: 0.9, flatShading: true });
  const matBronze = new THREE.MeshStandardMaterial({ color: '#9c7848', roughness: 0.55, metalness: 0.35, flatShading: true });
  const matGold = new THREE.MeshStandardMaterial({ color: '#f2c663', roughness: 0.42, metalness: 0.28, flatShading: true });
  const matAmberGlow = new THREE.MeshStandardMaterial({
    color: '#ffe5a3',
    emissive: '#f29b38',
    emissiveIntensity: 0.95,
    roughness: 0.26
  });
  const matCushion = new THREE.MeshStandardMaterial({ color: '#e3cda8', roughness: 0.94, flatShading: true });
  const matCarpet = new THREE.MeshStandardMaterial({ color: '#8f523a', roughness: 0.92, flatShading: true , polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });

  disposables.push(
    matBasalt, matCaveWall, matSlate, matMoss, matAutumnGold, matAutumnRed,
    matAutumnAmber, matWood, matBronze, matGold, matAmberGlow, matCushion, matCarpet
  );

  const geoRock = new THREE.DodecahedronGeometry(1.0, 1);
  const geoBox = new THREE.BoxGeometry(1, 1, 1);
  const geoCyl = new THREE.CylinderGeometry(0.3, 0.36, 1, 6);
  const geoOct = new THREE.OctahedronGeometry(0.45, 0);
  const geoNestRim = new THREE.TorusGeometry(2.08, 0.44, 7, 18);
  const geoNestBed = new THREE.CylinderGeometry(1.92, 2.08, 0.32, 16);
  disposables.push(geoRock, geoBox, geoCyl, geoOct, geoNestRim, geoNestBed);

  // =========================================================================
  // 1. EXTERIOR GOLDEN-AUTUMN LANDING PLAZA, RUNE OBELISKS & LAYERED CYPRESSES
  // =========================================================================
  const gateArch = new THREE.Mesh(new THREE.TorusGeometry(6.3, 1.65, 7, 18, Math.PI), matBasalt);
  gateArch.position.set(0, 0.5, -0.5);
  gateArch.castShadow = shadows;
  const gateTrim = new THREE.Mesh(new THREE.TorusGeometry(5.1, 0.18, 6, 18, Math.PI), matGold);
  gateTrim.position.set(0, 0.5, -0.8);
  caveGroup.add(gateArch, gateTrim);

  // Twin carved amber rune obelisks + lanterns flanking the entrance
  for (const side of [-1, 1]) {
    const plinth = new THREE.Mesh(geoBox, matBasalt);
    plinth.scale.set(2.0, 0.7, 2.0);
    plinth.position.set(side * 6.5, 0.35, -4.4);
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.9, 5.2, 6), matSlate);
    pillar.position.set(side * 6.5, 3.2, -4.4);
    pillar.castShadow = shadows;
    const runeBand = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.08, 5, 12), matGold);
    runeBand.rotation.x = Math.PI / 2;
    runeBand.position.set(side * 6.5, 3.8, -4.4);
    const brazier = new THREE.Mesh(geoOct, matAmberGlow);
    brazier.scale.setScalar(1.25);
    brazier.position.set(side * 6.5, 6.25, -4.4);
    caveGroup.add(plinth, pillar, runeBand, brazier);
    addLocalCollider(side * 6.5, -4.4, 1.15);
  }

  // Carved stone landing plaza & bordered path into the cavern
  for (let i = 0; i < 6; i++) {
    const slab = new THREE.Mesh(geoBox, matSlate);
    slab.scale.set(5.6, 0.16, 2.3);
    slab.position.set(0, 0.04, -15.5 + i * 2.8);
    slab.receiveShadow = true;
    caveGroup.add(slab);
    if (i % 2 === 0) {
      for (const side of [-1, 1]) {
        const lanternPost = new THREE.Mesh(geoCyl, matWood);
        lanternPost.scale.set(0.28, 1.7, 0.28);
        lanternPost.position.set(side * 3.4, 0.85, -15.5 + i * 2.8);
        const lanternOrb = new THREE.Mesh(geoOct, matAmberGlow);
        lanternOrb.scale.setScalar(0.55);
        lanternOrb.position.set(side * 3.4, 1.9, -15.5 + i * 2.8);
        caveGroup.add(lanternPost, lanternOrb);
      }
    }
  }

  // Layered multi-tier golden & crimson autumn trees with fallen leaf rings
  const treeSpots = [
    [-16, -12], [16, -12], [-22, -4], [22, -4],
    [-14, -22], [14, -22], [-24, -18], [24, -18],
    [-10, -28], [10, -28]
  ];
  const crownMats = [matAutumnGold, matAutumnRed, matAutumnAmber];
  treeSpots.forEach(([lx, lz], idx) => {
    const tg = new THREE.Group();
    tg.position.set(lx, 0, lz);
    const trunk = new THREE.Mesh(geoCyl, matWood);
    trunk.scale.set(0.9, 2.8, 0.9);
    trunk.position.y = 1.4;
    const cMat = crownMats[idx % 3];
    const tier1 = new THREE.Mesh(new THREE.ConeGeometry(2.2, 3.6, 7), cMat);
    tier1.position.y = 3.8;
    tier1.castShadow = shadows;
    const tier2 = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3.0, 7), crownMats[(idx + 1) % 3]);
    tier2.position.y = 5.6;
    tier2.castShadow = shadows;
    const leaves = new THREE.Mesh(new THREE.CircleGeometry(2.4, 10), cMat);
    leaves.rotation.x = -Math.PI / 2;
    leaves.position.y = 0.05;
    tg.add(trunk, tier1, tier2, leaves);
    caveGroup.add(tg);
    addLocalCollider(lx, lz, 0.95);
  });

  // =========================================================================
  // 2. COLOSSAL 52-METER GREAT HIBERNATION CAVERN SHELL & ARCHED RIBS
  // =========================================================================
  const caveFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(21, 54),
    new THREE.MeshStandardMaterial({ color: '#45404b', roughness: 0.94, flatShading: true , polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })
  );
  caveFloor.rotation.x = -Math.PI / 2;
  caveFloor.position.set(0, 0.16, 24.5);
  caveFloor.receiveShadow = true;
  caveGroup.add(caveFloor);

  // Ornate central woven runner carpet with golden border strips
  const runner = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 46), matCarpet);
  runner.rotation.x = -Math.PI / 2;
  runner.position.set(0, 0.22, 24.0);
  caveGroup.add(runner);
  for (const side of [-1, 1]) {
    const border = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 46), matGold);
    border.rotation.x = -Math.PI / 2;
    border.position.set(side * 1.9, 0.045, 24.0);
    caveGroup.add(border);
  }

  for (let i = 0; i < 10; i++) {
    const z = 2.0 + i * 5.2;
    const halfW = i === 0 ? 6.8 : 9.8;
    const roofY = i === 0 ? 8.0 : 10.8;

    for (const side of [-1, 1]) {
      const wallLow = new THREE.Mesh(geoRock, i % 2 === 0 ? matCaveWall : matBasalt);
      wallLow.position.set(side * (halfW + 1.6), 3.2, z);
      wallLow.scale.set(2.8, 4.4, 3.6);
      caveGroup.add(wallLow);

      const wallHigh = new THREE.Mesh(geoRock, matCaveWall);
      wallHigh.position.set(side * (halfW * 0.86 + 1.0), roofY - 1.5, z);
      wallHigh.scale.set(3.2, 3.4, 3.8);
      wallHigh.rotation.z = side * 0.3;
      caveGroup.add(wallHigh);

      addLocalCollider(side * (halfW + 0.3), z, 1.8);
    }

    // Carved stone vault arch rib every second bay
    if (i > 0 && i % 2 === 0) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(halfW - 0.3, 0.35, 6, 18, Math.PI), matSlate);
      rib.position.set(0, 1.4, z);
      caveGroup.add(rib);
    }

    const ceiling = new THREE.Mesh(geoRock, matCaveWall);
    ceiling.position.set(0, roofY + 1.6, z);
    ceiling.scale.set(halfW + 3.2, 2.6, 4.0);
    caveGroup.add(ceiling);

    const outerPeak = new THREE.Mesh(geoRock, i % 2 === 0 ? matBasalt : matAutumnGold);
    outerPeak.position.set(0, roofY + 3.8, z);
    outerPeak.scale.set(halfW + 4.8, 2.6, 4.5);
    caveGroup.add(outerPeak);
  }

  // Back sanctuary wall + Central Golden Slumber Monument at z = 48.5
  for (const bx of [-5.5, 0, 5.5]) {
    const back = new THREE.Mesh(geoRock, matCaveWall);
    back.position.set(bx, 4.8, 51.5);
    back.scale.set(4.2, 6.2, 3.2);
    caveGroup.add(back);
    addLocalCollider(bx, 50.6, 2.2);
  }

  const monument = new THREE.Group();
  monument.position.set(0, 0.04, 48.2);
  const mBase = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.9, 0.8, 8), matSlate);
  mBase.position.y = 0.4;
  const mPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.35, 4.4, 8), matBasalt);
  mPillar.position.y = 2.6;
  const mCrescent = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.16, 6, 20, Math.PI * 1.4), matGold);
  mCrescent.position.y = 5.9;
  mCrescent.rotation.z = 0.6;
  const mOrb = new THREE.Mesh(geoOct, matAmberGlow);
  mOrb.scale.setScalar(1.5);
  mOrb.position.y = 5.9;
  monument.add(mBase, mPillar, mCrescent, mOrb);
  caveGroup.add(monument);
  addLocalCollider(0, 48.2, 2.5);

  // =========================================================================
  // 3. 12 ELEMENTAL HIBERNATION NESTS WITH CUSTOM ELEMENTAL ALCOVE PROPS
  // =========================================================================
  for (const nest of HIBERNATION_NESTS) {
    const elem = ELEMENTS[nest.element] || ELEMENTS.fire;
    const ng = new THREE.Group();
    ng.position.set(nest.lx, 0.04, nest.lz);

    const elemRimMat = new THREE.MeshStandardMaterial({
      color: elem.color,
      emissive: elem.emissive,
      emissiveIntensity: 0.42,
      roughness: 0.56,
      flatShading: true
    });
    const crestMat = new THREE.MeshStandardMaterial({
      color: elem.accent,
      emissive: elem.emissive,
      emissiveIntensity: 0.9,
      roughness: 0.24,
      flatShading: true
    });
    disposables.push(elemRimMat, crestMat);

    const dais = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.65, 0.16, 12), matSlate);
    dais.position.y = 0.08;
    const bed = new THREE.Mesh(geoNestBed, matCushion);
    bed.position.y = 0.22;
    bed.receiveShadow = true;
    const rim = new THREE.Mesh(geoNestRim, elemRimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.42;
    rim.castShadow = shadows;

    // Elemental backdrop crystals/pillars behind each nest toward the cavern wall
    const wallDir = nest.lx < 0 ? -1 : 1;
    for (const dz of [-1.2, 0, 1.2]) {
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.6 + (dz === 0 ? 0.8 : 0), 5), crestMat);
      spire.position.set(wallDir * 2.25, 0.95, dz);
      spire.rotation.z = -wallDir * 0.18;
      ng.add(spire);
    }

    const crest = new THREE.Mesh(geoOct, crestMat);
    crest.position.set(0, 3.2, 0);
    const crestRing = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.065, 5, 16), matGold);
    crestRing.position.set(0, 3.2, 0);

    ng.add(dais, bed, rim, crest, crestRing);
    caveGroup.add(ng);
    animatedCrests.push({ crest, crestRing, phase: animatedCrests.length * 0.7 });

    interactables.push({
      id: `interact_${nest.id}`,
      type: 'hibernation_nest',
      nestId: nest.id,
      element: nest.element,
      nestName: nest.name,
      label: `${nest.name} (${elem.name} Only)`,
      pos: new THREE.Vector3(nest.worldPos.x, nest.worldPos.y + 0.8, nest.worldPos.z),
      range: 4.4,
      mesh: ng,
      available: true
    });
  }

  // Hanging bronze chain chandeliers down the 52m cavern (fewer lights on mobile/low)
  const isMobileSlumber = typeof window !== 'undefined' && (window.innerWidth <= 1024 || window.innerHeight <= 540);
  const chandelierZ = !shadows || isMobileSlumber ? [14, 34] : [8, 19, 30, 42];
  for (const lz of chandelierZ) {
    const ch = new THREE.Group();
    ch.position.set(0, 8.2, lz);
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 5), matBronze);
    chain.position.y = 1.3;
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.1, 6, 14), matBronze);
    wheel.rotation.x = Math.PI / 2;
    ch.add(chain, wheel);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      const bulb = new THREE.Mesh(geoOct, matAmberGlow);
      bulb.scale.setScalar(0.55);
      bulb.position.set(Math.cos(a) * 1.45, 0.25, Math.sin(a) * 1.45);
      ch.add(bulb);
    }
    const l = new THREE.PointLight('#ffd18c', 2.2, 25, 1.5);
    l.position.y = -0.4;
    ch.add(l);
    caveGroup.add(ch);
  }

  // Gentle drifting golden sleep-motes inside the cavern
  const moteGeo = new THREE.OctahedronGeometry(0.09, 0);
  disposables.push(moteGeo);
  const moteCount = !shadows || isMobileSlumber ? 8 : 18;
  for (let i = 0; i < moteCount; i++) {
    const m = new THREE.Mesh(moteGeo, matAmberGlow);
    m.userData = {
      bx: (Math.sin(i * 2.7) * 6.5),
      by: 1.5 + (i % 5) * 1.1,
      bz: 6 + i * 2.3,
      phase: i * 0.8
    };
    caveGroup.add(m);
    floatingMotes.push(m);
  }

  function update(elapsed) {
    mOrb.rotation.y = elapsed * 0.7;
    mOrb.position.y = 5.9 + Math.sin(elapsed * 1.5) * 0.15;

    for (const item of animatedCrests) {
      item.crest.rotation.y = elapsed * 1.1 + item.phase;
      item.crest.position.y = 3.2 + Math.sin(elapsed * 2.0 + item.phase) * 0.16;
      item.crestRing.rotation.x = Math.PI * 0.35 + elapsed * 0.6;
      item.crestRing.rotation.y = elapsed * 0.8;
    }

    for (const m of floatingMotes) {
      const d = m.userData;
      m.position.set(
        d.bx + Math.sin(elapsed * 0.7 + d.phase) * 0.5,
        d.by + Math.sin(elapsed * 0.9 + d.phase) * 0.45,
        d.bz
      );
      m.rotation.y = elapsed * 1.2 + d.phase;
    }
  }

  function dispose() {
    for (const d of disposables) d.dispose();
  }

  return { group, colliders, interactables, update, dispose };
}
