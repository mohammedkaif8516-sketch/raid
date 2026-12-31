// @broodisle-phase3
import * as THREE from 'three';
import { WORLD } from '../config.js';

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
  const d = Math.min(d1, d2, d3, d4);
  return 1 - smoothstep(1.1, 2.55, d);
}

export function getTerrainHeight(x, z) {
  const distFromCenter = Math.hypot(x, z);

  const hills =
    Math.sin(x * 0.085 + 0.5) * Math.cos(z * 0.078 - 0.3) * 1.45 +
    Math.sin(x * 0.16 - z * 0.12) * 0.45 +
    Math.cos((x + z) * 0.055) * 0.65;

  const islandMask = 1 - smoothstep(WORLD.islandRadius * 0.62, WORLD.islandRadius * 1.04, distFromCenter);
  let h = -2.2 + islandMask * (3.75 + hills * 0.72);

  const ridgeDist = Math.hypot(x - 24, z + 22);
  h += (1 - smoothstep(6, 26, ridgeDist)) * 3.1 * islandMask;

  // Home village green
  const villageFlat = 1 - smoothstep(7.5, 16.5, distFromCenter);
  h = THREE.MathUtils.lerp(h, 1.32, villageFlat * 0.92);

  // Sunlit egg glade knoll
  const eggDist = Math.hypot(x - WORLD.eggSpawnPosition.x, z - WORLD.eggSpawnPosition.z);
  h = THREE.MathUtils.lerp(h, 2.05, (1 - smoothstep(3.2, 8.5, eggDist)) * 0.85);

  // Moonlit Sanctuary terrace
  const sancDist = Math.hypot(x - WORLD.sanctuaryPosition.x, z - WORLD.sanctuaryPosition.z);
  h = THREE.MathUtils.lerp(h, 1.72, (1 - smoothstep(3.6, 8.5, sancDist)) * 0.88);

  // Sparkling meadow pond
  const pondDist = Math.hypot(x - WORLD.pondCenter.x, z - WORLD.pondCenter.z);
  const pondMask = 1 - smoothstep(WORLD.pondRadius * 0.45, WORLD.pondRadius * 1.15, pondDist);
  h = THREE.MathUtils.lerp(h, -1.25, pondMask);

  return h;
}

export function getTerrainNormal(x, z, out = new THREE.Vector3()) {
  const eps = 0.35;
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

export function createTerrain(preset) {
  const group = new THREE.Group();
  const disposables = [];
  const size = WORLD.islandRadius * 2.55;
  const segs = preset.terrainSegments;

  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cWetSand = new THREE.Color('#c2a572');
  const cBeach = new THREE.Color('#f0dab0');
  const cClover = new THREE.Color('#78bd62');
  const cMeadowLight = new THREE.Color('#95cf69');
  const cMeadowLush = new THREE.Color('#5ea352');
  const cHillGold = new THREE.Color('#b6d66b');
  const cPathWarm = new THREE.Color('#d9bc91');
  const cPathStone = new THREE.Color('#c7af8b');
  const cCliff = new THREE.Color('#979184');
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getTerrainHeight(x, z);
    pos.setY(i, y);

    const pathFactor = getPathFactor(x, z);
    const dapple = 0.5 + 0.5 * Math.sin(x * 0.19 + Math.cos(z * 0.17) * 1.4);
    const fineNoise = 0.5 + 0.5 * Math.sin(x * 0.65 - z * 0.52);

    if (y < WORLD.waterLevel + 0.18) {
      tmp.copy(cWetSand);
    } else if (y < WORLD.waterLevel + 0.78) {
      const t = smoothstep(WORLD.waterLevel + 0.18, WORLD.waterLevel + 0.78, y);
      tmp.copy(cBeach).lerp(cClover, t);
    } else {
      tmp.copy(cMeadowLush).lerp(cMeadowLight, dapple * 0.8 + fineNoise * 0.2);
      if (y > 2.2) {
        tmp.lerp(cHillGold, smoothstep(2.2, 4.3, y) * 0.62);
      }
    }

    const slope = Math.abs(getTerrainHeight(x + 0.6, z) - y) + Math.abs(getTerrainHeight(x, z + 0.6) - y);
    if (slope > 0.36 && y > 0.4) {
      tmp.lerp(cCliff, smoothstep(0.36, 0.76, slope) * 0.65);
    }

    if (pathFactor > 0.02 && y > WORLD.waterLevel + 0.35) {
      tmp.lerp(fineNoise > 0.55 ? cPathStone : cPathWarm, pathFactor * 0.82);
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

  // Stylized shimmering water
  const waterGeo = new THREE.PlaneGeometry(size * 2.2, size * 2.2, preset.waterSegments, preset.waterSegments);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshStandardMaterial({
    color: '#46bdd1',
    emissive: '#165a73',
    emissiveIntensity: 0.18,
    roughness: 0.18,
    metalness: 0.12,
    transparent: true,
    opacity: 0.86,
    flatShading: true
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = WORLD.waterLevel;
  waterMesh.receiveShadow = true;
  group.add(waterMesh);
  disposables.push(waterGeo, waterMat);

  // Soft shoreline foam ring around the meadow pond
  const foamGeo = new THREE.RingGeometry(WORLD.pondRadius * 0.66, WORLD.pondRadius * 0.77, 28);
  foamGeo.rotateX(-Math.PI / 2);
  const foamMat = new THREE.MeshBasicMaterial({
    color: '#e6f9fc',
    transparent: true,
    opacity: 0.42,
    depthWrite: false
  });
  const pondFoam = new THREE.Mesh(foamGeo, foamMat);
  pondFoam.position.set(WORLD.pondCenter.x, WORLD.waterLevel + 0.035, WORLD.pondCenter.z);
  group.add(pondFoam);
  disposables.push(foamGeo, foamMat);

  // Floating lily pads & lotus blossoms on the pond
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
  const padOffsets = [
    [-2.4, -1.8, 1.0, true],
    [-1.1, -2.9, 0.78, false],
    [2.6, 1.4, 0.92, true],
    [-3.1, 2.2, 0.85, false],
    [0.8, 3.1, 1.05, true],
    [3.1, -1.6, 0.74, false]
  ];
  for (let i = 0; i < padOffsets.length; i++) {
    const [ox, oz, sc, hasFlower] = padOffsets[i];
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
    padGroup.rotation.y = i * 1.4;
    padGroup.userData = { phase: i * 1.15 };
    group.add(padGroup);
    lilyPads.push(padGroup);
  }

  // Shoreline cattail reeds
  const reedStemGeo = new THREE.CylinderGeometry(0.03, 0.045, 1.25, 5);
  const reedHeadGeo = new THREE.CapsuleGeometry(0.065, 0.22, 4, 5);
  const reedStemMat = new THREE.MeshStandardMaterial({ color: '#4c8c4a', roughness: 0.9 });
  const reedHeadMat = new THREE.MeshStandardMaterial({ color: '#6b4428', roughness: 0.9 });
  disposables.push(reedStemGeo, reedHeadGeo, reedStemMat, reedHeadMat);

  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.35;
    if (a > 5.4 || a < 0.7) continue; // Keep dock clear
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

  // Gentle water sun-glint sparkles
  const sparkleCount = 24;
  const sparkleGeo = new THREE.OctahedronGeometry(0.1, 0);
  const sparkleMat = new THREE.MeshBasicMaterial({ color: '#fff8d6', transparent: true, opacity: 0.72 });
  const sparkles = new THREE.InstancedMesh(sparkleGeo, sparkleMat, sparkleCount);
  const sparkleData = [];
  const dummy = new THREE.Object3D();
  for (let i = 0; i < sparkleCount; i++) {
    const a = (i / sparkleCount) * Math.PI * 2 + (i % 3) * 0.4;
    const r = 1.0 + ((i * 37) % 100) / 100 * (WORLD.pondRadius * 0.65);
    sparkleData.push({
      x: WORLD.pondCenter.x + Math.cos(a) * r,
      z: WORLD.pondCenter.z + Math.sin(a) * r,
      phase: i * 1.13
    });
  }
  group.add(sparkles);
  disposables.push(sparkleGeo, sparkleMat);

  function update(elapsed) {
    const wPos = waterGeo.attributes.position;
    for (let i = 0; i < wPos.count; i++) {
      const wx = wPos.getX(i);
      const wz = wPos.getZ(i);
      const wave =
        Math.sin(wx * 0.22 + elapsed * 1.35) * 0.05 +
        Math.cos(wz * 0.19 + elapsed * 1.05) * 0.04;
      wPos.setY(i, wave);
    }
    wPos.needsUpdate = true;

    pondFoam.scale.setScalar(1 + Math.sin(elapsed * 1.8) * 0.025);
    foamMat.opacity = 0.34 + Math.sin(elapsed * 1.8) * 0.09;

    for (const lp of lilyPads) {
      lp.position.y = WORLD.waterLevel + 0.04 + Math.sin(elapsed * 1.6 + lp.userData.phase) * 0.025;
      lp.rotation.z = Math.sin(elapsed * 1.1 + lp.userData.phase) * 0.04;
    }

    for (let i = 0; i < sparkleCount; i++) {
      const s = sparkleData[i];
      const pulse = Math.max(0, Math.sin(elapsed * 2.5 + s.phase));
      const sc = 0.15 + pulse * 0.8;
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
