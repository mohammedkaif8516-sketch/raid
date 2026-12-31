import * as THREE from 'three';
import { WORLD } from '../config.js';

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Distance from a point to a 2D line segment (used for cozy dirt paths)
function distToSegment(px, pz, ax, az, bx, bz) {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const lenSq = vx * vx + vz * vz;
  const t = lenSq > 0 ? Math.max(0, Math.min(1, (wx * vx + wz * vz) / lenSq)) : 0;
  const cx = ax + vx * t;
  const cz = az + vz * t;
  return Math.hypot(px - cx, pz - cz);
}

export function getPathFactor(x, z) {
  // Path 1: Cottage yard -> Hearth Nest
  const d1 = distToSegment(x, z, 0, 2.5, WORLD.nestPosition.x, WORLD.nestPosition.z);
  // Path 2: Village center -> Pond dock
  const d2 = distToSegment(x, z, -1.5, 4.5, -6.5, 8.2);
  // Path 3: Village center -> Northwest sunlit egg meadow
  const d3 = distToSegment(x, z, -1.5, -2.0, WORLD.eggSpawnPosition.x, WORLD.eggSpawnPosition.z);
  const d = Math.min(d1, d2, d3);
  return 1 - smoothstep(1.15, 2.55, d);
}

export function getTerrainHeight(x, z) {
  const distFromCenter = Math.hypot(x, z);

  // Rolling organic meadow undulation
  const hills =
    Math.sin(x * 0.085 + 0.5) * Math.cos(z * 0.078 - 0.3) * 1.45 +
    Math.sin(x * 0.16 - z * 0.12) * 0.45 +
    Math.cos((x + z) * 0.055) * 0.65;

  // Base island plateau with gentle coastal slope into the sea
  const islandMask = 1 - smoothstep(WORLD.islandRadius * 0.62, WORLD.islandRadius * 1.04, distFromCenter);
  let h = -2.2 + islandMask * (3.75 + hills * 0.72);

  // Gentle scenic ridge toward the northeast edge
  const ridgeDist = Math.hypot(x - 24, z + 22);
  const ridge = (1 - smoothstep(6, 26, ridgeDist)) * 3.1;
  h += ridge * islandMask;

  // Flatten home village green smoothly around (0, 0)
  const villageFlat = 1 - smoothstep(7.5, 16.5, distFromCenter);
  h = THREE.MathUtils.lerp(h, 1.32, villageFlat * 0.92);

  // Slight sunny knoll for the meadow egg glade
  const eggDist = Math.hypot(x - WORLD.eggSpawnPosition.x, z - WORLD.eggSpawnPosition.z);
  const eggGlade = 1 - smoothstep(3.2, 8.5, eggDist);
  h = THREE.MathUtils.lerp(h, 2.05, eggGlade * 0.85);

  // Carve sparkling meadow pond
  const pondDist = Math.hypot(x - WORLD.pondCenter.x, z - WORLD.pondCenter.z);
  const pondMask = 1 - smoothstep(WORLD.pondRadius * 0.45, WORLD.pondRadius * 1.15, pondDist);
  h = THREE.MathUtils.lerp(h, -1.25, pondMask);

  return h;
}

export function getTerrainNormal(x, z, out = new THREE.Vector3()) {
  const eps = 0.35;
  const hL = getTerrainHeight(x - eps, z);
  const hR = getTerrainHeight(x + eps, z);
  const hD = getTerrainHeight(x, z - eps);
  const hU = getTerrainHeight(x, z + eps);
  return out.set(hL - hR, 2 * eps, hD - hU).normalize();
}

export function isInPond(x, z) {
  return Math.hypot(x - WORLD.pondCenter.x, z - WORLD.pondCenter.z) < WORLD.pondRadius * 0.86;
}

export function createTerrain(preset) {
  const group = new THREE.Group();
  const size = WORLD.islandRadius * 2.55;
  const segs = preset.terrainSegments;

  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cDeepSand = new THREE.Color('#d8c18e');
  const cBeach = new THREE.Color('#eed8a4');
  const cMeadowLight = new THREE.Color('#8ec969');
  const cMeadowLush = new THREE.Color('#6db158');
  const cHillGold = new THREE.Color('#a6cf68');
  const cPath = new THREE.Color('#d7b98c');
  const cCliff = new THREE.Color('#9c9689');
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getTerrainHeight(x, z);
    pos.setY(i, y);

    const pathFactor = getPathFactor(x, z);
    const grassNoise = 0.5 + 0.5 * Math.sin(x * 0.22 + Math.cos(z * 0.19));

    if (y < WORLD.waterLevel + 0.15) {
      tmp.copy(cDeepSand);
    } else if (y < WORLD.waterLevel + 0.72) {
      const t = smoothstep(WORLD.waterLevel + 0.15, WORLD.waterLevel + 0.72, y);
      tmp.copy(cBeach).lerp(cMeadowLight, t);
    } else {
      tmp.copy(cMeadowLush).lerp(cMeadowLight, grassNoise);
      if (y > 2.3) {
        tmp.lerp(cHillGold, smoothstep(2.3, 4.4, y) * 0.65);
      }
    }

    // Subtle rock tint on steeper slopes
    const slope = Math.abs(getTerrainHeight(x + 0.6, z) - y) + Math.abs(getTerrainHeight(x, z + 0.6) - y);
    if (slope > 0.36 && y > 0.4) {
      tmp.lerp(cCliff, smoothstep(0.36, 0.75, slope) * 0.65);
    }

    // Warm storybook path tint
    if (pathFactor > 0.02 && y > WORLD.waterLevel + 0.35) {
      tmp.lerp(cPath, pathFactor * 0.78);
    }

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.0,
    flatShading: true
  });

  const terrainMesh = new THREE.Mesh(geo, terrainMat);
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // Sparkling stylized water (covers surrounding sea and meadow pond cleanly at waterLevel)
  const waterGeo = new THREE.PlaneGeometry(size * 2.2, size * 2.2, preset.waterSegments, preset.waterSegments);
  waterGeo.rotateX(-Math.PI / 2);
  const waterBaseY = new Float32Array(waterGeo.attributes.position.count);

  const waterMat = new THREE.MeshStandardMaterial({
    color: '#4fc3d4',
    emissive: '#1e6e85',
    emissiveIntensity: 0.16,
    roughness: 0.22,
    metalness: 0.08,
    transparent: true,
    opacity: 0.86,
    flatShading: true
  });

  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = WORLD.waterLevel;
  waterMesh.receiveShadow = true;
  group.add(waterMesh);

  // Pond sparkle motes
  const sparkleCount = 22;
  const sparkleGeo = new THREE.OctahedronGeometry(0.11, 0);
  const sparkleMat = new THREE.MeshBasicMaterial({
    color: '#fff8d6',
    transparent: true,
    opacity: 0.75
  });
  const sparkles = new THREE.InstancedMesh(sparkleGeo, sparkleMat, sparkleCount);
  const sparkleData = [];
  const dummy = new THREE.Object3D();

  for (let i = 0; i < sparkleCount; i++) {
    const a = (i / sparkleCount) * Math.PI * 2 + (i % 3) * 0.4;
    const r = 1.2 + ((i * 37) % 100) / 100 * (WORLD.pondRadius * 0.65);
    sparkleData.push({
      x: WORLD.pondCenter.x + Math.cos(a) * r,
      z: WORLD.pondCenter.z + Math.sin(a) * r,
      phase: i * 1.13
    });
  }
  group.add(sparkles);

  function update(elapsed) {
    const wPos = waterGeo.attributes.position;
    for (let i = 0; i < wPos.count; i++) {
      const wx = wPos.getX(i);
      const wz = wPos.getZ(i);
      const wave = Math.sin(wx * 0.24 + elapsed * 1.45) * 0.055 + Math.cos(wz * 0.21 + elapsed * 1.15) * 0.045;
      wPos.setY(i, waterBaseY[i] + wave);
    }
    wPos.needsUpdate = true;

    for (let i = 0; i < sparkleCount; i++) {
      const s = sparkleData[i];
      const pulse = Math.max(0, Math.sin(elapsed * 2.6 + s.phase));
      const sc = 0.2 + pulse * 0.85;
      dummy.position.set(s.x, WORLD.waterLevel + 0.09, s.z);
      dummy.rotation.set(0, elapsed + s.phase, 0);
      dummy.scale.set(sc, sc * 0.35, sc);
      dummy.updateMatrix();
      sparkles.setMatrixAt(i, dummy.matrix);
    }
    sparkles.instanceMatrix.needsUpdate = true;
  }

  function dispose() {
    geo.dispose();
    terrainMat.dispose();
    waterGeo.dispose();
    waterMat.dispose();
    sparkleGeo.dispose();
    sparkleMat.dispose();
  }

  return {
    group,
    update,
    dispose,
    getHeight: getTerrainHeight,
    getNormal: getTerrainNormal
  };
}
