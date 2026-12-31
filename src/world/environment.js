// @broodisle-phase3
import * as THREE from 'three';
import { WORLD } from '../config.js';
import { getTerrainHeight, getPathFactor, isInPond } from './terrain.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Soft organic radial glow texture for realistic night fireflies (gentle warmth, zero harsh glare)
function createFireflyGlowTexture() {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
  g.addColorStop(0.0, 'rgba(255, 250, 198, 1.0)');
  g.addColorStop(0.24, 'rgba(246, 224, 108, 0.72)');
  g.addColorStop(0.55, 'rgba(202, 186, 62, 0.22)');
  g.addColorStop(1.0, 'rgba(180, 170, 50, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Multi-blade crossed grass tuft geometry (replaces single cones for plush storybook meadow)
function createGrassTuftGeometry() {
  const positions = [];
  const normals = [];
  const colors = [];
  const blades = [
    { angle: 0, tilt: 0.14, h: 0.62, w: 0.09 },
    { angle: 2.1, tilt: 0.18, h: 0.52, w: 0.08 },
    { angle: 4.2, tilt: 0.16, h: 0.57, w: 0.085 }
  ];
  const rootCol = new THREE.Color('#4d8f46');
  const tipCol = new THREE.Color('#b6df73');

  for (const b of blades) {
    const ca = Math.cos(b.angle);
    const sa = Math.sin(b.angle);
    const xL = -ca * b.w;
    const zL = -sa * b.w;
    const xR = ca * b.w;
    const zR = sa * b.w;
    const tipX = -sa * b.tilt;
    const tipZ = ca * b.tilt;

    // Front + Back triangle so tuft reads cleanly from any camera angle
    const tris = [
      [[xL, 0, zL, rootCol], [xR, 0, zR, rootCol], [tipX, b.h, tipZ, tipCol]],
      [[xR, 0, zR, rootCol], [xL, 0, zL, rootCol], [tipX, b.h, tipZ, tipCol]]
    ];
    for (const tri of tris) {
      for (const [vx, vy, vz, col] of tri) {
        positions.push(vx, vy, vz);
        normals.push(0, 1, 0);
        colors.push(col.r, col.g, col.b);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geo;
}

// Sculpted two-lobe butterfly wing (replaces rectangular planes)
function createButterflyWingGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(0.06, 0.14, 0.21, 0.17, 0.22, 0.05);
  shape.bezierCurveTo(0.22, -0.02, 0.14, -0.03, 0.11, -0.03);
  shape.bezierCurveTo(0.17, -0.06, 0.16, -0.15, 0.07, -0.15);
  shape.bezierCurveTo(0.02, -0.15, 0.0, -0.08, 0, 0);
  return new THREE.ShapeGeometry(shape, 5);
}

export function createEnvironment(scene, preset) {
  const group = new THREE.Group();
  const disposables = [];
  const colliders = [];
  const rand = mulberry32(133742);

  scene.fog = new THREE.Fog('#f7dfc0', preset.fogNear, preset.fogFar);

  // Gradient storybook sky dome
  const skyUniforms = {
    uTopColor: { value: new THREE.Color('#6db8eb') },
    uHorizonColor: { value: new THREE.Color('#ffe4b5') },
    uBottomColor: { value: new THREE.Color('#d8e8d4') }
  };

  const skyGeo = new THREE.SphereGeometry(225, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uBottomColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = h >= 0.0
          ? mix(uHorizonColor, uTopColor, pow(clamp(h, 0.0, 1.0), 0.56))
          : mix(uHorizonColor, uBottomColor, clamp(-h * 3.0, 0.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  group.add(new THREE.Mesh(skyGeo, skyMat));
  disposables.push(skyGeo, skyMat);

  // Twinkling night starfield dome
  const starCount = 260;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(0.14 + rand() * 0.86);
    const r = 195;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: '#fff5d6',
    size: 1.55,
    transparent: true,
    opacity: 0,
    fog: false,
    depthWrite: false
  });
  const stars = new THREE.Points(starGeo, starMat);
  group.add(stars);
  disposables.push(starGeo, starMat);

  // Warm Sun & Luminous Moon discs
  const sunGeo = new THREE.SphereGeometry(7.2, 16, 12);
  const sunMat = new THREE.MeshBasicMaterial({ color: '#fff3c4', fog: false });
  const sunMesh = new THREE.Mesh(sunGeo, sunMat);
  group.add(sunMesh);

  const moonGeo = new THREE.SphereGeometry(5.6, 16, 12);
  const moonMat = new THREE.MeshBasicMaterial({ color: '#eef4ff', fog: false });
  const moonMesh = new THREE.Mesh(moonGeo, moonMat);
  group.add(moonMesh);
  disposables.push(sunGeo, sunMat, moonGeo, moonMat);

  // Lighting
  const hemiLight = new THREE.HemisphereLight('#fff2d6', '#6b9656', 0.94);
  group.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#ffe4b0', 1.75);
  sunLight.position.set(36, 44, 24);
  sunLight.castShadow = preset.shadowsEnabled;
  if (preset.shadowsEnabled) {
    sunLight.shadow.mapSize.set(preset.shadowMapSize, preset.shadowMapSize);
    sunLight.shadow.camera.near = 6;
    sunLight.shadow.camera.far = 145;
    const d = 48;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.03;
  }
  group.add(sunLight);

  // Soft storybook clouds
  const clouds = [];
  const cloudGeo = new THREE.IcosahedronGeometry(1, 1);
  const cloudMat = new THREE.MeshStandardMaterial({
    color: '#fffaf0',
    roughness: 0.95,
    metalness: 0.0,
    flatShading: true
  });
  disposables.push(cloudGeo, cloudMat);

  for (let i = 0; i < preset.cloudCount; i++) {
    const cloud = new THREE.Group();
    const puffs = 3 + Math.floor(rand() * 3);
    for (let p = 0; p < puffs; p++) {
      const puff = new THREE.Mesh(cloudGeo, cloudMat);
      const s = 1.6 + rand() * 1.9;
      puff.scale.set(s * 1.38, s * 0.7, s);
      puff.position.set((p - puffs * 0.5) * 2.1, (rand() - 0.5) * 0.65, (rand() - 0.5) * 1.2);
      cloud.add(puff);
    }
    const angle = rand() * Math.PI * 2;
    const radius = 18 + rand() * 75;
    cloud.position.set(Math.cos(angle) * radius, 22 + rand() * 13, Math.sin(angle) * radius);
    cloud.userData = { speed: 0.5 + rand() * 0.7, baseY: cloud.position.y, phase: rand() * 6.28 };
    group.add(cloud);
    clouds.push(cloud);
  }

  // Overhauled Trees (layered highlight crowns + root flare + LOD)
  const trunkGeo = new THREE.CylinderGeometry(0.2, 0.39, 2.3, 7);
  const rootGeo = new THREE.ConeGeometry(0.55, 0.65, 6);
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#865938', roughness: 0.94, flatShading: true });
  const canopyGeoHi = new THREE.IcosahedronGeometry(1.52, 1);
  const canopyGeoLo = new THREE.IcosahedronGeometry(1.85, 0);
  const pineGeoHi = new THREE.ConeGeometry(1.45, 2.55, 7);
  const pineGeoLo = new THREE.ConeGeometry(1.55, 3.6, 5);
  const canopyMats = [
    new THREE.MeshStandardMaterial({ color: '#5da655', roughness: 0.86, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: '#78be5e', roughness: 0.86, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: '#4c9152', roughness: 0.86, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: '#eba650', roughness: 0.86, flatShading: true })
  ];
  const crownTopMat = new THREE.MeshStandardMaterial({ color: '#9ed46e', roughness: 0.85, flatShading: true });
  disposables.push(trunkGeo, rootGeo, trunkMat, canopyGeoHi, canopyGeoLo, pineGeoHi, pineGeoLo, crownTopMat, ...canopyMats);

  let placedTrees = 0;
  let attempts = 0;
  while (placedTrees < 48 && attempts < 500) {
    attempts++;
    const angle = rand() * Math.PI * 2;
    const radius = 12.2 + rand() * (WORLD.playableRadius - 11.5);
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;

    if (Math.hypot(x, z) < 12.4) continue;
    if (Math.hypot(x - WORLD.nestPosition.x, z - WORLD.nestPosition.z) < 6.8) continue;
    if (Math.hypot(x - WORLD.eggSpawnPosition.x, z - WORLD.eggSpawnPosition.z) < 6.2) continue;
    if (Math.hypot(x - WORLD.sanctuaryPosition.x, z - WORLD.sanctuaryPosition.z) < 6.6) continue;
    if (Math.hypot(x - WORLD.pondEggSpawnPosition.x, z - WORLD.pondEggSpawnPosition.z) < 4.5) continue;
    if (isInPond(x, z) || Math.hypot(x - WORLD.pondCenter.x, z - WORLD.pondCenter.z) < WORLD.pondRadius + 2.4) continue;
    if (getPathFactor(x, z) > 0.14) continue;

    const y = getTerrainHeight(x, z);
    if (y < WORLD.waterLevel + 0.85) continue;
    if (colliders.some((c) => Math.hypot(x - c.x, z - c.z) < 4.3)) continue;

    const lod = new THREE.LOD();
    const isPine = rand() < 0.35;
    const matIdx = rand() < 0.16 ? 3 : Math.floor(rand() * 3);
    const cMat = canopyMats[matIdx];
    const scale = 0.86 + rand() * 0.56;

    const hi = new THREE.Group();
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 1.1;
    trunk.castShadow = preset.shadowsEnabled;
    trunk.receiveShadow = true;
    const root = new THREE.Mesh(rootGeo, trunkMat);
    root.position.y = 0.3;
    hi.add(trunk, root);

    if (isPine) {
      const c1 = new THREE.Mesh(pineGeoHi, cMat);
      c1.position.y = 2.4;
      c1.castShadow = preset.shadowsEnabled;
      const c2 = new THREE.Mesh(pineGeoHi, cMat);
      c2.position.y = 3.55;
      c2.scale.setScalar(0.76);
      c2.castShadow = preset.shadowsEnabled;
      const c3 = new THREE.Mesh(pineGeoHi, matIdx === 3 ? cMat : crownTopMat);
      c3.position.y = 4.45;
      c3.scale.setScalar(0.48);
      hi.add(c1, c2, c3);
    } else {
      const c1 = new THREE.Mesh(canopyGeoHi, cMat);
      c1.position.set(0, 2.85, 0);
      c1.castShadow = preset.shadowsEnabled;
      const c2 = new THREE.Mesh(canopyGeoHi, cMat);
      c2.position.set(0.88, 2.48, 0.36);
      c2.scale.setScalar(0.7);
      c2.castShadow = preset.shadowsEnabled;
      const c3 = new THREE.Mesh(canopyGeoHi, cMat);
      c3.position.set(-0.78, 2.58, -0.4);
      c3.scale.setScalar(0.66);
      c3.castShadow = preset.shadowsEnabled;
      const cTop = new THREE.Mesh(canopyGeoHi, matIdx === 3 ? cMat : crownTopMat);
      cTop.position.set(0.15, 3.65, 0.1);
      cTop.scale.setScalar(0.55);
      hi.add(c1, c2, c3, cTop);
    }

    const lo = new THREE.Group();
    const trunkLo = new THREE.Mesh(trunkGeo, trunkMat);
    trunkLo.position.y = 1.05;
    const canopyLo = new THREE.Mesh(isPine ? pineGeoLo : canopyGeoLo, cMat);
    canopyLo.position.y = 2.9;
    lo.add(trunkLo, canopyLo);

    lod.addLevel(hi, 0);
    lod.addLevel(lo, preset.treeLodDistance);
    lod.position.set(x, y - 0.15, z);
    lod.rotation.y = rand() * Math.PI * 2;
    lod.scale.setScalar(scale);

    group.add(lod);
    colliders.push({ x, z, r: 0.72 * scale });
    placedTrees++;
  }

  // Decorative mossy boulders
  const rockGeo = new THREE.DodecahedronGeometry(0.9, 1);
  const rockMat = new THREE.MeshStandardMaterial({ color: '#9a9e9b', roughness: 0.94, flatShading: true });
  const mossCapMat = new THREE.MeshStandardMaterial({ color: '#75b55d', roughness: 0.92, flatShading: true });
  disposables.push(rockGeo, rockMat, mossCapMat);

  for (let i = 0; i < 16; i++) {
    const a = rand() * Math.PI * 2;
    const r = 13 + rand() * 32;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = getTerrainHeight(x, z);
    if (y < WORLD.waterLevel + 0.7 || getPathFactor(x, z) > 0.12) continue;
    if (Math.hypot(x - WORLD.sanctuaryPosition.x, z - WORLD.sanctuaryPosition.z) < 6) continue;
    if (colliders.some((c) => Math.hypot(x - c.x, z - c.z) < 3.0)) continue;

    const boulder = new THREE.Group();
    const s = 0.65 + rand() * 0.7;
    const stone = new THREE.Mesh(rockGeo, rockMat);
    stone.scale.set(1.25 * s, 0.75 * s, 1.05 * s);
    stone.castShadow = preset.shadowsEnabled;
    stone.receiveShadow = true;
    const moss = new THREE.Mesh(rockGeo, mossCapMat);
    moss.scale.set(1.0 * s, 0.35 * s, 0.85 * s);
    moss.position.y = 0.42 * s;
    boulder.add(stone, moss);
    boulder.position.set(x, y + 0.15 * s, z);
    boulder.rotation.y = rand() * Math.PI * 2;
    group.add(boulder);
    colliders.push({ x, z, r: 0.88 * s });
  }

  // Tufted instanced grass with GPU wind sway
  const grassUniforms = { uTime: { value: 0 } };
  const tuftGeo = createGrassTuftGeometry();
  const grassMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.0,
    flatShading: true
  });
  grassMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = grassUniforms.uTime;
    shader.vertexShader =
      'uniform float uTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        float sway = position.y * position.y;
        vec4 worldBase = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        transformed.x += sin(uTime * 1.85 + worldBase.x * 0.32 + worldBase.z * 0.24) * 0.22 * sway;
        transformed.z += cos(uTime * 1.45 + worldBase.z * 0.28) * 0.14 * sway;
        `
      );
  };

  const grassMesh = new THREE.InstancedMesh(tuftGeo, grassMat, preset.grassCount);
  const dummy = new THREE.Object3D();
  const gCol = new THREE.Color();
  let gIdx = 0;
  let gTries = 0;

  while (gIdx < preset.grassCount && gTries < preset.grassCount * 4) {
    gTries++;
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * (WORLD.playableRadius + 3);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = getTerrainHeight(x, z);
    if (y < WORLD.waterLevel + 0.65 || getPathFactor(x, z) > 0.34) continue;
    if (Math.hypot(x, z + 3.5) < 5.0) continue;

    dummy.position.set(x, y - 0.04, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    const s = 0.72 + rand() * 0.8;
    dummy.scale.set(s, s * (0.82 + rand() * 0.45), s);
    dummy.updateMatrix();
    grassMesh.setMatrixAt(gIdx, dummy.matrix);

    gCol.setHSL(0.26 + (rand() - 0.5) * 0.04, 0.44, 0.58 + (rand() - 0.5) * 0.1);
    grassMesh.setColorAt(gIdx, gCol);
    gIdx++;
  }
  grassMesh.count = gIdx;
  grassMesh.instanceMatrix.needsUpdate = true;
  if (grassMesh.instanceColor) grassMesh.instanceColor.needsUpdate = true;
  group.add(grassMesh);
  disposables.push(tuftGeo, grassMat);

  // Stemmed wildflowers (instanced stems + petal crowns)
  const stemGeo = new THREE.CylinderGeometry(0.022, 0.03, 0.32, 4);
  stemGeo.translate(0, 0.16, 0);
  const stemMat = new THREE.MeshStandardMaterial({ color: '#589e4e', roughness: 0.9 });
  const petalGeo = new THREE.CylinderGeometry(0.16, 0.06, 0.09, 6);
  petalGeo.translate(0, 0.33, 0);
  const petalMat = new THREE.MeshStandardMaterial({ roughness: 0.65, flatShading: true });

  const stemInst = new THREE.InstancedMesh(stemGeo, stemMat, preset.flowerCount);
  const petalInst = new THREE.InstancedMesh(petalGeo, petalMat, preset.flowerCount);
  const flowerPalette = ['#fff2a6', '#ff9b89', '#ffd166', '#d8b6ff', '#ffffff', '#9be7f2'];
  const fCol = new THREE.Color();
  let fIdx = 0;
  let fTries = 0;

  while (fIdx < preset.flowerCount && fTries < preset.flowerCount * 5) {
    fTries++;
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * (WORLD.playableRadius - 1);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = getTerrainHeight(x, z);
    if (y < WORLD.waterLevel + 0.78 || getPathFactor(x, z) > 0.2) continue;
    if (Math.hypot(x, z + 3.5) < 5.2) continue;

    dummy.position.set(x, y - 0.02, z);
    dummy.rotation.set((rand() - 0.5) * 0.14, rand() * Math.PI * 2, (rand() - 0.5) * 0.14);
    const s = 0.78 + rand() * 0.65;
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    stemInst.setMatrixAt(fIdx, dummy.matrix);
    petalInst.setMatrixAt(fIdx, dummy.matrix);

    fCol.set(flowerPalette[Math.floor(rand() * flowerPalette.length)]);
    petalInst.setColorAt(fIdx, fCol);
    fIdx++;
  }
  stemInst.count = fIdx;
  petalInst.count = fIdx;
  stemInst.instanceMatrix.needsUpdate = true;
  petalInst.instanceMatrix.needsUpdate = true;
  if (petalInst.instanceColor) petalInst.instanceColor.needsUpdate = true;
  group.add(stemInst, petalInst);
  disposables.push(stemGeo, stemMat, petalGeo, petalMat);

  // DAYTIME ONLY: Sculpted two-lobe butterflies (no flat paper planes!)
  const butterflies = [];
  const wingGeo = createButterflyWingGeometry();
  const bodyGeo = new THREE.CapsuleGeometry(0.016, 0.1, 3, 4);
  bodyGeo.rotateX(Math.PI / 2);
  const bodyMat = new THREE.MeshBasicMaterial({ color: '#47362b' });
  const butterflyColors = ['#ffd166', '#ff9aa2', '#a8e6ff', '#fff0a6', '#e0b3ff'];
  disposables.push(wingGeo, bodyGeo, bodyMat);

  for (let i = 0; i < preset.butterflyCount; i++) {
    const bf = new THREE.Group();
    const bMat = new THREE.MeshStandardMaterial({
      color: butterflyColors[i % butterflyColors.length],
      roughness: 0.65,
      side: THREE.DoubleSide
    });
    disposables.push(bMat);

    const torso = new THREE.Mesh(bodyGeo, bodyMat);
    const leftWing = new THREE.Mesh(wingGeo, bMat);
    const rightWing = new THREE.Mesh(wingGeo, bMat);
    rightWing.rotation.y = Math.PI;
    bf.add(torso, leftWing, rightWing);

    const a = rand() * Math.PI * 2;
    const r = 4 + rand() * 26;
    const cx = Math.cos(a) * r;
    const cz = Math.sin(a) * r;
    const baseY = Math.max(WORLD.waterLevel + 1.2, getTerrainHeight(cx, cz) + 1.15 + rand() * 1.4);

    bf.userData = {
      cx, cz, baseY,
      orbitR: 1.4 + rand() * 3.2,
      speed: 0.6 + rand() * 0.65,
      phase: rand() * Math.PI * 2,
      leftWing, rightWing
    };
    group.add(bf);
    butterflies.push(bf);
  }

  // DUSK & NIGHT: Realistic bioluminescent fireflies with organic pulse & drift
  const fireflyCount = preset.fireflyCount || 36;
  const fireflyTex = createFireflyGlowTexture();
  const fireflyCoreGeo = new THREE.SphereGeometry(0.036, 6, 5);
  disposables.push(fireflyTex, fireflyCoreGeo);

  const fireflies = [];
  for (let i = 0; i < fireflyCount; i++) {
    const ffGroup = new THREE.Group();
    const hueShift = i % 3 === 0 ? '#e8f58c' : i % 3 === 1 ? '#ffe98a' : '#d6f07a';

    const coreMat = new THREE.MeshBasicMaterial({
      color: hueShift,
      transparent: true,
      opacity: 0,
      fog: false
    });
    const core = new THREE.Mesh(fireflyCoreGeo, coreMat);

    const haloMat = new THREE.SpriteMaterial({
      map: fireflyTex,
      color: hueShift,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false
    });
    const halo = new THREE.Sprite(haloMat);
    halo.scale.setScalar(0.58);

    ffGroup.add(core, halo);
    ffGroup.visible = false;

    // Concentrate fireflies naturally near meadow grass, pond reeds, village & sanctuary
    let cx, cz;
    if (i < fireflyCount * 0.35) {
      const a = rand() * Math.PI * 2;
      const r = WORLD.pondRadius * (0.55 + rand() * 0.65);
      cx = WORLD.pondCenter.x + Math.cos(a) * r;
      cz = WORLD.pondCenter.z + Math.sin(a) * r;
    } else if (i < fireflyCount * 0.6) {
      const a = rand() * Math.PI * 2;
      const r = 2 + rand() * 8.5;
      cx = WORLD.sanctuaryPosition.x + Math.cos(a) * r;
      cz = WORLD.sanctuaryPosition.z + Math.sin(a) * r;
    } else {
      const a = rand() * Math.PI * 2;
      const r = 4 + rand() * 28;
      cx = Math.cos(a) * r;
      cz = Math.sin(a) * r;
    }

    const groundY = Math.max(WORLD.waterLevel + 0.35, getTerrainHeight(cx, cz));
    ffGroup.userData = {
      cx, cz,
      baseY: groundY + 0.55 + rand() * 2.1,
      driftX: 0.9 + rand() * 2.2,
      driftZ: 0.9 + rand() * 2.2,
      driftY: 0.28 + rand() * 0.45,
      speedX: 0.28 + rand() * 0.36,
      speedZ: 0.24 + rand() * 0.34,
      phase: rand() * Math.PI * 2,
      cycleLen: 3.4 + rand() * 3.0,
      flashDur: 0.95 + rand() * 0.65,
      flashOffset: rand() * 6.0,
      coreMat,
      haloMat,
      halo
    };

    group.add(ffGroup);
    fireflies.push(ffGroup);
  }

  const dayTop = new THREE.Color('#6db8eb');
  const duskTop = new THREE.Color('#5c5c94');
  const nightTop = new THREE.Color('#131b36');
  const dayHoriz = new THREE.Color('#ffe4b5');
  const duskHoriz = new THREE.Color('#f4a071');
  const nightHoriz = new THREE.Color('#232e4f');
  const daySun = new THREE.Color('#ffe5b4');
  const duskSun = new THREE.Color('#ffaa6e');
  const nightMoon = new THREE.Color('#a4c2ff');

  let currentNightFactor = 0;

  function update(elapsed, dt, timeOfDay, camera) {
    grassUniforms.uTime.value = elapsed;

    const sunAngle = (timeOfDay - 0.25) * Math.PI * 2;
    const sunElev = Math.sin(sunAngle);
    const sunCos = Math.cos(sunAngle);

    const daylight = THREE.MathUtils.clamp((sunElev + 0.14) / 0.62, 0, 1);
    const sunsetBand = Math.max(0, 1 - Math.abs(sunElev - 0.06) * 3.5);
    const nightFactor = THREE.MathUtils.clamp((0.28 - daylight) / 0.28, 0, 1);
    currentNightFactor = nightFactor;

    // Position sun during day, gentle moon arc at night
    if (sunElev > -0.18) {
      sunLight.position.set(sunCos * 55, Math.max(12, sunElev * 56 + 12), 26);
    } else {
      sunLight.position.set(-sunCos * 48, Math.max(14, -sunElev * 50 + 12), -22);
    }

    sunMesh.position.set(sunCos * 148, sunElev * 138, 48);
    sunMesh.visible = sunElev > -0.16;

    moonMesh.position.set(-sunCos * 148, -sunElev * 138, -42);
    moonMesh.visible = -sunElev > -0.14;

    skyUniforms.uTopColor.value.copy(nightTop).lerp(dayTop, daylight).lerp(duskTop, sunsetBand * 0.52);
    skyUniforms.uHorizonColor.value.copy(nightHoriz).lerp(dayHoriz, daylight).lerp(duskHoriz, sunsetBand * 0.62);
    scene.fog.color.copy(skyUniforms.uHorizonColor.value);

    // Subtle twinkling stars at night
    starMat.opacity = nightFactor * (0.72 + Math.sin(elapsed * 1.6) * 0.12);
    stars.rotation.y = elapsed * 0.004;

    sunLight.color.copy(nightMoon).lerp(daySun, daylight).lerp(duskSun, sunsetBand * 0.58);
    sunLight.intensity = 0.44 + daylight * 1.34;
    hemiLight.intensity = 0.36 + daylight * 0.6;

    // Drift clouds & warm-tint them softly at sunset/night
    cloudMat.color.copy(nightHoriz).lerp(new THREE.Color('#fffaf0'), 0.35 + daylight * 0.65);
    for (const c of clouds) {
      c.position.x += c.userData.speed * dt;
      if (c.position.x > 108) c.position.x = -108;
      c.position.y = c.userData.baseY + Math.sin(elapsed * 0.35 + c.userData.phase) * 0.4;
    }

    // Update daytime butterflies (completely hidden at dusk/night)
    const butterflyVis = THREE.MathUtils.clamp((daylight - 0.25) / 0.3, 0, 1);
    for (const bf of butterflies) {
      bf.visible = butterflyVis > 0.02;
      if (!bf.visible) continue;
      bf.scale.setScalar(butterflyVis);
      const u = bf.userData;
      const t = elapsed * u.speed + u.phase;
      const nx = u.cx + Math.cos(t) * u.orbitR;
      const nz = u.cz + Math.sin(t * 1.25) * u.orbitR;
      const ny = u.baseY + Math.sin(t * 2.6) * 0.42;
      const dx = nx - bf.position.x;
      const dz = nz - bf.position.z;
      bf.position.set(nx, ny, nz);
      if (Math.hypot(dx, dz) > 0.001) bf.rotation.y = Math.atan2(dx, dz);
      const flap = Math.sin(elapsed * 15 + u.phase) * 0.92;
      u.leftWing.rotation.z = flap;
      u.rightWing.rotation.z = -flap;
    }

    // Update realistic fireflies (appear at dusk & night with organic asynchronous pulses)
    const ffActive = THREE.MathUtils.clamp((0.46 - daylight) / 0.36, 0, 1);
    for (const ff of fireflies) {
      ff.visible = ffActive > 0.02;
      if (!ff.visible) continue;
      const u = ff.userData;

      // Gentle wandering curve over grass & reeds
      const tx = elapsed * u.speedX + u.phase;
      const tz = elapsed * u.speedZ + u.phase * 1.3;
      const x = u.cx + Math.sin(tx) * u.driftX + Math.cos(tx * 0.5) * 0.45;
      const z = u.cz + Math.cos(tz) * u.driftZ + Math.sin(tz * 0.6) * 0.45;
      const y = u.baseY + Math.sin(elapsed * 0.95 + u.phase) * u.driftY;
      ff.position.set(x, y, z);

      // Realistic biological flash envelope: quick warm rise, lingering glow, dark interval
      const localT = (elapsed + u.flashOffset) % u.cycleLen;
      let glow = 0.04;
      if (localT < u.flashDur) {
        const p = localT / u.flashDur;
        // Asymmetric ease: rises faster than it fades
        const shaped = p < 0.35 ? p / 0.35 : Math.pow(1 - (p - 0.35) / 0.65, 1.55);
        glow = 0.05 + shaped * 0.95;
      }

      const intensity = glow * ffActive;
      u.coreMat.opacity = Math.min(1, intensity * 1.05);
      u.haloMat.opacity = intensity * 0.68;
      u.halo.scale.setScalar(0.32 + intensity * 0.56);
    }

    if (camera) {
      for (const child of group.children) {
        if (child.isLOD) child.update(camera);
      }
    }
  }

  function getNightFactor() {
    return currentNightFactor;
  }

  function dispose() {
    for (const d of disposables) d.dispose();
  }

  return { group, colliders, update, getNightFactor, dispose };
}
