// @broodisle-phase5b
import * as THREE from 'three';
import { WORLD } from '../config.js';
import { FLOATING_PLATFORMS } from '../data/landmarks.js';

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function distToSegment(px, pz, ax, az, bx, bz) {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const lenSq = vx * vx + vz * vz;
  const t = lenSq > 0 ? Math.max(0, Math.min(1, (wx * vx + wz * vz) / lenSq)) : 0;
  return Math.hypot(px - (ax + vx * t), pz - (az + vz * t));
}

export function getPathFactor(x, z) {
  const d1 = distToSegment(x, z, 0, 2.5, WORLD.nestPosition.x, WORLD.nestPosition.z);
  const d2 = distToSegment(x, z, -1.5, 4.5, -5.8, 8.6);
  const d3 = distToSegment(x, z, -1.5, -2.0, WORLD.eggSpawnPosition.x, WORLD.eggSpawnPosition.z);
  const d4 = distToSegment(x, z, WORLD.nestPosition.x, WORLD.nestPosition.z, WORLD.sanctuaryPosition.x, WORLD.sanctuaryPosition.z);
  const d5 = distToSegment(x, z, 0, 6.0, 4, 86);
  const d6 = distToSegment(x, z, -12.5, -15.5, -48, -36);
  // Trail leading cleanly to the Starlight Cave entrance
  const d7 = distToSegment(x, z, WORLD.nestPosition.x, WORLD.nestPosition.z, 52, 52);
  const d = Math.min(d1, d2, d3, d4, d5 * 1.15, d6 * 1.15, d7 * 1.15);
  return 1 - smoothstep(1.1, 2.7, d);
}

export function getTerrainHeight(x, z) {
  const distFromCenter = Math.hypot(x, z);

  const angle = Math.atan2(z, x);
  const coastWobble =
    Math.sin(angle * 3 + 0.6) * 10.5 +
    Math.cos(angle * 5 - 1.1) * 5.2;
  const effRadius = WORLD.islandRadius + coastWobble;

  const hills =
    Math.sin(x * 0.055 + 0.5) * Math.cos(z * 0.052 - 0.3) * 2.4 +
    Math.sin(x * 0.12 - z * 0.095) * 0.72 +
    Math.cos((x + z) * 0.038) * 1.15;

  const islandMask = 1 - smoothstep(effRadius * 0.66, effRadius * 1.02, distFromCenter);
  let h = -3.4 + islandMask * (5.2 + hills * 0.75);

  // 1. Frostcrown Snowy Peak (North: -8, -94)
  const peakDist = Math.hypot(x + 8, z + 94);
  h += Math.pow(1 - smoothstep(4, 48, peakDist), 1.45) * 21.5;

  // 2. Ember Volcano with sunken summit caldera (Northeast: 68, -74)
  const volcDist = Math.hypot(x - 68, z + 74);
  const volcCone = 1 - smoothstep(9, 44, volcDist);
  const volcCrater = 1 - smoothstep(2.5, 11.5, volcDist);
  h += Math.pow(volcCone, 1.35) * 24.5 - volcCrater * 6.8;

  // 3. Windswept Terraced Cliffs (East: 90, -6)
  const cliffDist = Math.hypot(x - 90, z + 6);
  const rawCliff = (1 - smoothstep(10, 34, cliffDist)) * 11.2;
  const terraced = Math.floor(rawCliff / 3.4) * 3.4 + smoothstep(0, 3.4, rawCliff % 3.4) * 3.4;
  h += terraced * 0.88;

  // 4. Whispering Forest rolling hills (Northwest: -54, -40)
  const forestDist = Math.hypot(x + 54, z + 40);
  h += (1 - smoothstep(8, 36, forestDist)) * 3.6;

  // 5. Cascade Waterfalls upper bluff & plunge pool (West: -70, 24)
  const upperFallDist = Math.hypot(x + 84, z - 18);
  h += (1 - smoothstep(6, 24, upperFallDist)) * 11.4;
  const plungeDist = Math.hypot(x + 68, z - 26);
  h = THREE.MathUtils.lerp(h, -1.85, 1 - smoothstep(4.5, 14.5, plungeDist));

  // 6. Deep Starlight Caves hillside ridge + recessed 30m flat cavern floor (52,52 -> 75,75)
  const caveHillDist = Math.hypot(x - 68, z - 68);
  h += (1 - smoothstep(14, 34, caveHillDist)) * 5.6;
  const caveCorridorDist = distToSegment(x, z, 51, 51, 75, 75);
  const caveCarve = 1 - smoothstep(6.2, 12.2, caveCorridorDist);
  h = THREE.MathUtils.lerp(h, 3.1, caveCarve * 0.98);

  // 7. Sunbeam Beach gentle golden bay slope (South: 4, 96)
  const beachDist = Math.hypot((x - 4) * 0.72, z - 98);
  const beachMask = 1 - smoothstep(14, 42, beachDist);
  const beachTarget = THREE.MathUtils.lerp(1.45, -1.7, smoothstep(82, 128, z));
  h = THREE.MathUtils.lerp(h, beachTarget, beachMask * 0.92);

  // Preserve central Home Village green (r < 34)
  const villageFlat = 1 - smoothstep(8.5, 20.0, distFromCenter);
  h = THREE.MathUtils.lerp(h, 1.32, villageFlat * 0.95);

  const eggDist = Math.hypot(x - WORLD.eggSpawnPosition.x, z - WORLD.eggSpawnPosition.z);
  h = THREE.MathUtils.lerp(h, 2.05, (1 - smoothstep(3.2, 8.8, eggDist)) * 0.88);

  const sancDist = Math.hypot(x - WORLD.sanctuaryPosition.x, z - WORLD.sanctuaryPosition.z);
  h = THREE.MathUtils.lerp(h, 1.72, (1 - smoothstep(3.6, 8.8, sancDist)) * 0.9);

  const pondDist = Math.hypot(x - WORLD.pondCenter.x, z - WORLD.pondCenter.z);
  h = THREE.MathUtils.lerp(h, -1.35, 1 - smoothstep(WORLD.pondRadius * 0.45, WORLD.pondRadius * 1.15, pondDist));

  // Raise Magical Forest 68m plateau (x: -10, z: 158, r: 68)
  const fdx = x - (-10);
  const fdz = z - 158;
  const fDist = Math.hypot(fdx, fdz);
  if (fDist < 72) {
    const t = Math.max(0, Math.min(1, (72 - fDist) / 14));
    const smooth = t * t * (3 - 2 * t);
    h = Math.max(h, -1.5 + (2.6 + 1.5) * smooth);
  }

  // Raise Sporeglow Marsh plateau (x: -132, z: -24, r: 38)
  const mdx = x - (-132);
  const mdz = z - (-24);
  const mDist = Math.hypot(mdx, mdz);
  if (mDist < 42) {
    const t = Math.max(0, Math.min(1, (42 - mDist) / 10));
    const smooth = t * t * (3 - 2 * t);
    h = Math.max(h, -1.5 + (2.2 + 1.5) * smooth);
  }

  // Raise Blossom Terraces 3-tier sakura ridge (x: 24, z: -148, r: 40)
  const bdx = x - 24;
  const bdz = z - (-148);
  const bDist = Math.hypot(bdx, bdz);
  if (bDist < 44) {
    const t = Math.max(0, Math.min(1, (44 - bDist) / 10));
    const smooth = t * t * (3 - 2 * t);
    let terraceH = 3.2;
    const d2 = Math.hypot(bdx, bdz + 3.5);
    const d3 = Math.hypot(bdx, bdz + 8.5);
    if (d2 < 24.5) terraceH = 4.7;
    if (d3 < 13.5) terraceH = 6.2;
    h = Math.max(h, -1.5 + (terraceH + 1.5) * smooth);
  }

  // Raise Slumbering Sanctuary island plateau (x: 148, z: 42, r: 42) & flat 52m cavern floor
  const sdx = x - 148;
  const sdz = z - 42;
  const sDist = Math.hypot(sdx, sdz);
  if (sDist < 46) {
    const t = Math.max(0, Math.min(1, (46 - sDist) / 14));
    const smooth = t * t * (3 - 2 * t);
    const islandH = 4.2 + Math.sin(x * 0.08) * Math.cos(z * 0.08) * 0.45;
    h = Math.max(h, -1.5 + (islandH + 1.5) * smooth);
  }
  if (x >= 134 && x <= 194 && z >= 28 && z <= 56) {
    const blend = Math.min(1, Math.max(0, (x - 134) / 3.0));
    h = h * (1 - blend) + 4.22 * blend;
  }

  // Carve flat floor for Cascade Grotto / Tidewater Village floor behind Cascade Waterfalls
  if (x <= -73.0 && x >= -99.5 && z >= 14.0 && z <= 34.0) {
    const blendX = Math.min(1, Math.max(0, (-73.0 - x) / 2.2));
    const targetH = 0.88;
    h = h * (1 - blendX) + targetH * blendX;
  }

  return h;
}

export function getSupportHeight(x, z, currentY = 0) {
  let support = getTerrainHeight(x, z);
  // Raider Cove Raft deck support (-82, 76) so players & dragons can land and fight on it
  if (Math.abs(x + 82) <= 5.2 && Math.abs(z - 76) <= 4.6) {
    support = Math.max(support, WORLD.waterLevel + 0.56);
  }
  for (const plat of FLOATING_PLATFORMS) {
    const d = Math.hypot(x - plat.x, z - plat.z);
    if (d <= plat.radius && currentY >= plat.y - 2.2) {
      const crown = Math.max(0, 1 - (d / plat.radius) * 0.25) * 0.25;
      support = Math.max(support, plat.y + crown);
    }
  }
  return support;
}

export function getTerrainSlope(x, z) {
  const eps = 0.6;
  const h = getTerrainHeight(x, z);
  const dx = Math.abs(getTerrainHeight(x + eps, z) - h) / eps;
  const dz = Math.abs(getTerrainHeight(x, z + eps) - h) / eps;
  return Math.hypot(dx, dz);
}

export function getTerrainNormal(x, z, out = new THREE.Vector3()) {
  const eps = 0.45;
  return out
    .set(
      getTerrainHeight(x - eps, z) - getTerrainHeight(x + eps, z),
      2 * eps,
      getTerrainHeight(x, z - eps) - getTerrainHeight(x, z + eps)
    )
    .normalize();
}

export function isInPond(x, z) {
  return Math.hypot(x - WORLD.pondCenter.x, z - WORLD.pondCenter.z) < WORLD.pondRadius * 0.86;
}

// @fix-region-detection
export function getBiomeAt(x, z, y = 0) {
  // Outer Isles (checked first, altitude-independent for walking, climbing & flying)
  if (Math.hypot(x + 10, z - 158) < 72) return 'magical_forest';
  if (Math.hypot(x - 148, z - 42) < 58) return 'slumber_sanctuary';
  if (Math.hypot(x + 132, z + 24) < 46) return 'sporeglow_marsh';
  if (Math.hypot(x - 24, z + 148) < 48) return 'blossom_terraces';

  // Core Island Regions
  if (y > 22 && Math.hypot(x - 24, z + 48) < 34) return 'sky_isles';
  if (Math.hypot(x + 8, z + 94) < 34 && y > 6) return 'frostcrown_peak';
  if (Math.hypot(x - 68, z + 74) < 34) return 'ember_volcano';
  if (Math.hypot(x - 90, z + 6) < 28) return 'windswept_cliffs';
  if (distToSegment(x, z, 52, 52, 76, 76) < 16) return 'crystal_caves';
  if (Math.hypot(x + 70, z - 24) < 28) return 'cascade_waterfalls';
  if (Math.hypot(x + 54, z + 40) < 32) return 'whispering_forest';
  if (z > 68 && z < 118 && Math.abs(x - 4) < 48) return 'sunbeam_beach';
  if (Math.hypot(x, z) < 15) return 'home_village';
  return 'sunlit_meadow';
}

export function createTerrain(preset) {
  const group = new THREE.Group();
  const disposables = [];
  const size = WORLD.islandRadius * 2.5;
  const segs = preset.terrainSegments;

  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cWetSand = new THREE.Color('#c2a572');
  const cBeach = new THREE.Color('#f4dfa8');
  const cClover = new THREE.Color('#78bd62');
  const cMeadowLight = new THREE.Color('#95cf69');
  const cMeadowLush = new THREE.Color('#5da151');
  const cForestFloor = new THREE.Color('#447d47');
  const cHillGold = new THREE.Color('#b6d66b');
  const cPathWarm = new THREE.Color('#d9bc91');
  const cCliff = new THREE.Color('#8e8b82');
  const cCaveSlate = new THREE.Color('#4c4a5e');
  const cVolcano = new THREE.Color('#574a49');
  const cVolcanoRim = new THREE.Color('#b85d3c');
  const cSnow = new THREE.Color('#f2f8ff');
  const cIceTint = new THREE.Color('#d2e8fa');
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getTerrainHeight(x, z);
    pos.setY(i, y);

    const pathFactor = getPathFactor(x, z);
    const dapple = 0.5 + 0.5 * Math.sin(x * 0.14 + Math.cos(z * 0.13) * 1.4);
    const fineNoise = 0.5 + 0.5 * Math.sin(x * 0.45 - z * 0.42);

    if (y < WORLD.waterLevel + 0.22) {
      tmp.copy(cWetSand);
    } else if (y < WORLD.waterLevel + 1.05 || (z > 80 && y < 2.2)) {
      const t = smoothstep(WORLD.waterLevel + 0.22, WORLD.waterLevel + 1.1, y);
      tmp.copy(cBeach).lerp(z > 82 ? cBeach : cClover, t);
    } else {
      tmp.copy(cMeadowLush).lerp(cMeadowLight, dapple * 0.78 + fineNoise * 0.22);
      if (y > 2.4 && y < 9) tmp.lerp(cHillGold, smoothstep(2.4, 5.2, y) * 0.45);
    }

    const forestMask = 1 - smoothstep(14, 42, Math.hypot(x + 54, z + 40));
    if (forestMask > 0.02 && y > 0.8) tmp.lerp(cForestFloor, forestMask * 0.72);

    const slope = getTerrainSlope(x, z);
    if (slope > 0.42 && y > 0.6) tmp.lerp(cCliff, smoothstep(0.42, 0.9, slope) * 0.78);

    // Slate floor tint inside Starlight Cave corridor
    const caveFloorDist = distToSegment(x, z, 52, 52, 75, 75);
    if (caveFloorDist < 11) {
      tmp.lerp(cCaveSlate, (1 - smoothstep(5.5, 11, caveFloorDist)) * 0.88);
    }

    const volcDist = Math.hypot(x - 68, z + 74);
    if (volcDist < 42 && y > 2.5) {
      tmp.lerp(cVolcano, (1 - smoothstep(14, 42, volcDist)) * 0.9);
      if (volcDist < 14) tmp.lerp(cVolcanoRim, (1 - smoothstep(4, 14, volcDist)) * 0.78);
    }

    const peakDist = Math.hypot(x + 8, z + 94);
    if (peakDist < 46 && y > 8.5) {
      const snowBlend = smoothstep(8.5, 14.5, y) * (1 - smoothstep(24, 46, peakDist));
      tmp.lerp(fineNoise > 0.5 ? cSnow : cIceTint, snowBlend);
    }

    if (pathFactor > 0.02 && y > WORLD.waterLevel + 0.35 && volcDist > 36 && peakDist > 40 && caveFloorDist > 8) {
      tmp.lerp(cPathWarm, pathFactor * 0.78);
    }

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.91,
    metalness: 0.0,
    flatShading: true
  });
  const terrainMesh = new THREE.Mesh(geo, terrainMat);
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);
  disposables.push(geo, terrainMat);

  // GPU-animated stylized water (zero per-frame CPU vertex buffer uploads on mobile)
  const waterUniforms = { uTime: { value: 0 } };
  const waterGeo = new THREE.PlaneGeometry(size * 2.6, size * 2.6, preset.waterSegments, preset.waterSegments);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshStandardMaterial({
    color: '#42bcd1',
    emissive: '#14556e',
    emissiveIntensity: 0.16,
    roughness: 0.18,
    metalness: 0.12,
    transparent: true,
    opacity: 0.86,
    flatShading: true
  });
  waterMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = waterUniforms.uTime;
    shader.vertexShader =
      'uniform float uTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        transformed.y += sin(transformed.x * 0.12 + uTime * 1.3) * 0.08 + cos(transformed.z * 0.11 + uTime * 1.0) * 0.07;
        `
      );
  };
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = WORLD.waterLevel;
  waterMesh.receiveShadow = true;
  group.add(waterMesh);
  disposables.push(waterGeo, waterMat);

  const foamGeo = new THREE.RingGeometry(WORLD.pondRadius * 0.66, WORLD.pondRadius * 0.77, 28);
  foamGeo.rotateX(-Math.PI / 2);
  const foamMat = new THREE.MeshBasicMaterial({ color: '#e6f9fc', transparent: true, opacity: 0.42, depthWrite: false });
  const pondFoam = new THREE.Mesh(foamGeo, foamMat);
  pondFoam.position.set(WORLD.pondCenter.x, WORLD.waterLevel + 0.035, WORLD.pondCenter.z);
  group.add(pondFoam);
  disposables.push(foamGeo, foamMat);

  // Lily pads & lotus blossoms
  const padGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.05, 9, 1, false, 0, Math.PI * 1.82);
  const padMat = new THREE.MeshStandardMaterial({ color: '#4f9c54', roughness: 0.82, flatShading: true });
  const lotusMat = new THREE.MeshStandardMaterial({
    color: '#ffb7c5',
    emissive: '#c45b78',
    emissiveIntensity: 0.16,
    roughness: 0.55,
    flatShading: true
  });
  const lotusGeo = new THREE.DodecahedronGeometry(0.18, 0);
  disposables.push(padGeo, padMat, lotusGeo, lotusMat);

  const lilyPads = [];
  for (const [idx, [ox, oz, sc, hasFlower]] of [
    [-2.4, -1.8, 1.0, true], [-1.1, -2.9, 0.78, false],
    [2.6, 1.4, 0.92, true], [-3.1, 2.2, 0.85, false], [0.8, 3.1, 1.05, true]
  ].entries()) {
    const padGroup = new THREE.Group();
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.scale.setScalar(sc);
    padGroup.add(pad);
    if (hasFlower) {
      const fl = new THREE.Mesh(lotusGeo, lotusMat);
      fl.position.y = 0.14;
      fl.scale.set(1.1, 0.7, 1.1);
      padGroup.add(fl);
    }
    padGroup.position.set(WORLD.pondCenter.x + ox, WORLD.waterLevel + 0.04, WORLD.pondCenter.z + oz);
    padGroup.rotation.y = idx * 1.4;
    padGroup.userData = { phase: idx * 1.15 };
    group.add(padGroup);
    lilyPads.push(padGroup);
  }

  // Pond cattail reeds
  const reedStemGeo = new THREE.CylinderGeometry(0.03, 0.045, 1.25, 5);
  const reedHeadGeo = new THREE.CapsuleGeometry(0.065, 0.22, 4, 5);
  const reedStemMat = new THREE.MeshStandardMaterial({ color: '#4c8c4a', roughness: 0.9 });
  const reedHeadMat = new THREE.MeshStandardMaterial({ color: '#6b4428', roughness: 0.9 });
  disposables.push(reedStemGeo, reedHeadGeo, reedStemMat, reedHeadMat);

  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.35;
    if (a > 5.4 || a < 0.7) continue;
    const rx = WORLD.pondCenter.x + Math.cos(a) * (WORLD.pondRadius * 0.84);
    const rz = WORLD.pondCenter.z + Math.sin(a) * (WORLD.pondRadius * 0.84);
    const ry = Math.max(WORLD.waterLevel - 0.1, getTerrainHeight(rx, rz));
    const reed = new THREE.Group();
    const stem = new THREE.Mesh(reedStemGeo, reedStemMat);
    stem.position.y = 0.58;
    const head = new THREE.Mesh(reedHeadGeo, reedHeadMat);
    head.position.y = 1.14;
    reed.add(stem, head);
    reed.position.set(rx, ry, rz);
    reed.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.09;
    group.add(reed);
  }

  const sparkleCount = 24;
  const sparkleGeo = new THREE.OctahedronGeometry(0.1, 0);
  const sparkleMat = new THREE.MeshBasicMaterial({ color: '#fff8d6', transparent: true, opacity: 0.72 });
  const sparkles = new THREE.InstancedMesh(sparkleGeo, sparkleMat, sparkleCount);
  const sparkleData = [];
  const dummy = new THREE.Object3D();
  for (let i = 0; i < sparkleCount; i++) {
    const a = (i / sparkleCount) * Math.PI * 2 + (i % 3) * 0.4;
    const r = 1.0 + ((i * 37) % 100) / 100 * (WORLD.pondRadius * 0.65);
    sparkleData.push({ x: WORLD.pondCenter.x + Math.cos(a) * r, z: WORLD.pondCenter.z + Math.sin(a) * r, phase: i * 1.13 });
  }
  group.add(sparkles);
  disposables.push(sparkleGeo, sparkleMat);

  function update(elapsed) {
    waterUniforms.uTime.value = elapsed;

    pondFoam.scale.setScalar(1 + Math.sin(elapsed * 1.8) * 0.025);
    foamMat.opacity = 0.34 + Math.sin(elapsed * 1.8) * 0.09;

    for (const lp of lilyPads) {
      lp.position.y = WORLD.waterLevel + 0.04 + Math.sin(elapsed * 1.6 + lp.userData.phase) * 0.025;
      lp.rotation.z = Math.sin(elapsed * 1.1 + lp.userData.phase) * 0.04;
    }

    for (let i = 0; i < sparkleCount; i++) {
      const s = sparkleData[i];
      const sc = 0.15 + Math.max(0, Math.sin(elapsed * 2.5 + s.phase)) * 0.8;
      dummy.position.set(s.x, WORLD.waterLevel + 0.08, s.z);
      dummy.rotation.set(0, elapsed + s.phase, 0);
      dummy.scale.set(sc, sc * 0.3, sc);
      dummy.updateMatrix();
      sparkles.setMatrixAt(i, dummy.matrix);
    }
    sparkles.instanceMatrix.needsUpdate = true;
  }

  function dispose() {
    for (const d of disposables) d.dispose();
  }

  return { group, update, dispose, getHeight: getTerrainHeight, getNormal: getTerrainNormal };
}
