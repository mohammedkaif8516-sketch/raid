import * as THREE from 'three';
import { WORLD } from '../config.js';
import { getTerrainHeight, getPathFactor, isInPond } from './terrain.js';

// Seeded PRNG so trees, flowers, and grass stay consistent across presets & reloads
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

export function createEnvironment(scene, preset) {
  const group = new THREE.Group();
  const disposables = [];
  const colliders = [];
  const rand = mulberry32(133742);

  // Fog
  scene.fog = new THREE.Fog('#f7dfc0', preset.fogNear, preset.fogFar);

  // Storybook gradient sky dome
  const skyUniforms = {
    uTopColor: { value: new THREE.Color('#6db8eb') },
    uHorizonColor: { value: new THREE.Color('#ffe4b5') },
    uBottomColor: { value: new THREE.Color('#d8e8d4') }
  };

  const skyGeo = new THREE.SphereGeometry(220, 24, 16);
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
          ? mix(uHorizonColor, uTopColor, pow(clamp(h, 0.0, 1.0), 0.58))
          : mix(uHorizonColor, uBottomColor, clamp(-h * 3.0, 0.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyMesh);
  disposables.push(skyGeo, skyMat);

  // Sun disc
  const sunGeo = new THREE.SphereGeometry(7.5, 16, 12);
  const sunMat = new THREE.MeshBasicMaterial({ color: '#fff3c4', fog: false });
  const sunMesh = new THREE.Mesh(sunGeo, sunMat);
  group.add(sunMesh);
  disposables.push(sunGeo, sunMat);

  // Lighting: golden directional sun + warm sky/grass hemisphere bounce
  const hemiLight = new THREE.HemisphereLight('#fff2d6', '#729e5a', 0.92);
  group.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#ffe4b0', 1.75);
  sunLight.position.set(36, 44, 24);
  sunLight.castShadow = preset.shadowsEnabled;
  if (preset.shadowsEnabled) {
    sunLight.shadow.mapSize.set(preset.shadowMapSize, preset.shadowMapSize);
    sunLight.shadow.camera.near = 6;
    sunLight.shadow.camera.far = 140;
    const d = 46;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.03;
  }
  group.add(sunLight);

  // Drifting storybook clouds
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
      puff.scale.set(s * 1.35, s * 0.72, s);
      puff.position.set((p - puffs * 0.5) * 2.1, (rand() - 0.5) * 0.7, (rand() - 0.5) * 1.2);
      cloud.add(puff);
    }
    const angle = rand() * Math.PI * 2;
    const radius = 18 + rand() * 75;
    cloud.position.set(Math.cos(angle) * radius, 22 + rand() * 13, Math.sin(angle) * radius);
    cloud.userData = { speed: 0.55 + rand() * 0.75, baseY: cloud.position.y, phase: rand() * 6.28 };
    group.add(cloud);
    clouds.push(cloud);
  }

  // Stylized low-poly trees with LOD (rounded broadleaf & soft pines)
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.36, 2.2, 6);
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#8a5d3b', roughness: 0.95, flatShading: true });
  const canopyGeoHi = new THREE.IcosahedronGeometry(1.55, 1);
  const canopyGeoLo = new THREE.IcosahedronGeometry(1.85, 0);
  const pineGeoHi = new THREE.ConeGeometry(1.45, 2.7, 7);
  const pineGeoLo = new THREE.ConeGeometry(1.55, 3.6, 5);
  const canopyMats = [
    new THREE.MeshStandardMaterial({ color: '#61a858', roughness: 0.88, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: '#78ba5e', roughness: 0.88, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: '#529656', roughness: 0.88, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: '#e8a956', roughness: 0.88, flatShading: true }) // golden storybook accent tree
  ];
  disposables.push(trunkGeo, trunkMat, canopyGeoHi, canopyGeoLo, pineGeoHi, pineGeoLo, ...canopyMats);

  const treeCount = 46;
  let placedTrees = 0;
  let attempts = 0;
  while (placedTrees < treeCount && attempts < 450) {
    attempts++;
    const angle = rand() * Math.PI * 2;
    const radius = 12 + rand() * (WORLD.playableRadius - 11);
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;

    // Keep clear of village center, nest, egg glade, pond, and paths
    if (Math.hypot(x, z) < 12.2) continue;
    if (Math.hypot(x - WORLD.nestPosition.x, z - WORLD.nestPosition.z) < 7.0) continue;
    if (Math.hypot(x - WORLD.eggSpawnPosition.x, z - WORLD.eggSpawnPosition.z) < 6.2) continue;
    if (isInPond(x, z) || Math.hypot(x - WORLD.pondCenter.x, z - WORLD.pondCenter.z) < WORLD.pondRadius + 2.2) continue;
    if (getPathFactor(x, z) > 0.15) continue;

    const y = getTerrainHeight(x, z);
    if (y < WORLD.waterLevel + 0.85) continue;

    let tooClose = false;
    for (const c of colliders) {
      if (Math.hypot(x - c.x, z - c.z) < 4.3) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;

    const lod = new THREE.LOD();
    const isPine = rand() < 0.36;
    const matIdx = rand() < 0.14 ? 3 : Math.floor(rand() * 3);
    const cMat = canopyMats[matIdx];
    const scale = 0.85 + rand() * 0.55;

    // High detail LOD
    const hi = new THREE.Group();
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 1.05;
    trunk.castShadow = preset.shadowsEnabled;
    trunk.receiveShadow = true;
    hi.add(trunk);

    if (isPine) {
      const c1 = new THREE.Mesh(pineGeoHi, cMat);
      c1.position.y = 2.55;
      c1.castShadow = preset.shadowsEnabled;
      const c2 = new THREE.Mesh(pineGeoHi, cMat);
      c2.position.y = 3.85;
      c2.scale.setScalar(0.72);
      c2.castShadow = preset.shadowsEnabled;
      hi.add(c1, c2);
    } else {
      const c1 = new THREE.Mesh(canopyGeoHi, cMat);
      c1.position.set(0, 2.8, 0);
      c1.castShadow = preset.shadowsEnabled;
      const c2 = new THREE.Mesh(canopyGeoHi, cMat);
      c2.position.set(0.85, 2.45, 0.35);
      c2.scale.setScalar(0.68);
      c2.castShadow = preset.shadowsEnabled;
      const c3 = new THREE.Mesh(canopyGeoHi, cMat);
      c3.position.set(-0.75, 2.55, -0.4);
      c3.scale.setScalar(0.64);
      c3.castShadow = preset.shadowsEnabled;
      hi.add(c1, c2, c3);
    }

    // Low detail LOD
    const lo = new THREE.Group();
    const trunkLo = new THREE.Mesh(trunkGeo, trunkMat);
    trunkLo.position.y = 1.0;
    const canopyLo = new THREE.Mesh(isPine ? pineGeoLo : canopyGeoLo, cMat);
    canopyLo.position.y = 2.85;
    lo.add(trunkLo, canopyLo);

    lod.addLevel(hi, 0);
    lod.addLevel(lo, preset.treeLodDistance);
    lod.position.set(x, y - 0.15, z);
    lod.rotation.y = rand() * Math.PI * 2;
    lod.scale.setScalar(scale);

    group.add(lod);
    colliders.push({ x, z, r: 0.7 * scale });
    placedTrees++;
  }

  // Instanced swaying grass blades with GPU wind shader
  const grassUniforms = { uTime: { value: 0 } };
  const bladeGeo = new THREE.ConeGeometry(0.11, 0.62, 3);
  bladeGeo.translate(0, 0.31, 0);

  const grassMat = new THREE.MeshStandardMaterial({
    color: '#88c963',
    roughness: 0.9,
    metalness: 0.0,
    flatShading: true
  });
  grassMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = grassUniforms.uTime;
    shader.vertexShader =
      `uniform float uTime;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        float sway = position.y * position.y;
        vec4 worldBase = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        transformed.x += sin(uTime * 1.9 + worldBase.x * 0.35 + worldBase.z * 0.25) * 0.22 * sway;
        transformed.z += cos(uTime * 1.5 + worldBase.z * 0.3) * 0.14 * sway;
        `
      );
  };

  const grassMesh = new THREE.InstancedMesh(bladeGeo, grassMat, preset.grassCount);
  const dummy = new THREE.Object3D();
  const grassColor = new THREE.Color();
  let gIdx = 0;
  let gTries = 0;

  while (gIdx < preset.grassCount && gTries < preset.grassCount * 4) {
    gTries++;
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * (WORLD.playableRadius + 3);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = getTerrainHeight(x, z);
    if (y < WORLD.waterLevel + 0.65) continue;
    if (getPathFactor(x, z) > 0.35) continue;
    if (Math.hypot(x, z + 3.2) < 4.8) continue; // Cottage footprint

    dummy.position.set(x, y - 0.04, z);
    dummy.rotation.set((rand() - 0.5) * 0.18, rand() * Math.PI * 2, (rand() - 0.5) * 0.18);
    const s = 0.72 + rand() * 0.85;
    dummy.scale.set(s, s * (0.85 + rand() * 0.45), s);
    dummy.updateMatrix();
    grassMesh.setMatrixAt(gIdx, dummy.matrix);

    grassColor.setHSL(0.255 + (rand() - 0.5) * 0.04, 0.48, 0.52 + (rand() - 0.5) * 0.1);
    grassMesh.setColorAt(gIdx, grassColor);
    gIdx++;
  }
  grassMesh.count = gIdx;
  grassMesh.instanceMatrix.needsUpdate = true;
  if (grassMesh.instanceColor) grassMesh.instanceColor.needsUpdate = true;
  group.add(grassMesh);
  disposables.push(bladeGeo, grassMat);

  // Instanced meadow wildflowers
  const flowerGeo = new THREE.DodecahedronGeometry(0.14, 0);
  const flowerMat = new THREE.MeshStandardMaterial({ roughness: 0.7, flatShading: true });
  const flowerMesh = new THREE.InstancedMesh(flowerGeo, flowerMat, preset.flowerCount);
  const flowerPalette = ['#fff4b8', '#ff9e8a', '#ffd06b', '#d9b8ff', '#ffffff'];
  const fColor = new THREE.Color();
  let fIdx = 0;
  let fTries = 0;

  while (fIdx < preset.flowerCount && fTries < preset.flowerCount * 5) {
    fTries++;
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * (WORLD.playableRadius - 1);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = getTerrainHeight(x, z);
    if (y < WORLD.waterLevel + 0.78) continue;
    if (getPathFactor(x, z) > 0.22) continue;
    if (Math.hypot(x, z + 3.2) < 5.0) continue;

    dummy.position.set(x, y + 0.18, z);
    dummy.rotation.set(rand(), rand() * Math.PI, rand());
    const s = 0.75 + rand() * 0.75;
    dummy.scale.set(s, s * 0.72, s);
    dummy.updateMatrix();
    flowerMesh.setMatrixAt(fIdx, dummy.matrix);

    fColor.set(flowerPalette[Math.floor(rand() * flowerPalette.length)]);
    flowerMesh.setColorAt(fIdx, fColor);
    fIdx++;
  }
  flowerMesh.count = fIdx;
  flowerMesh.instanceMatrix.needsUpdate = true;
  if (flowerMesh.instanceColor) flowerMesh.instanceColor.needsUpdate = true;
  group.add(flowerMesh);
  disposables.push(flowerGeo, flowerMat);

  // Fluttering meadow butterflies
  const butterflies = [];
  const wingGeo = new THREE.PlaneGeometry(0.18, 0.22);
  wingGeo.translate(0.09, 0, 0);
  const butterflyColors = ['#ffd166', '#ff9aa2', '#a8e6ff', '#fff5ba'];
  disposables.push(wingGeo);

  for (let i = 0; i < preset.butterflyCount; i++) {
    const bf = new THREE.Group();
    const bMat = new THREE.MeshBasicMaterial({
      color: butterflyColors[i % butterflyColors.length],
      side: THREE.DoubleSide
    });
    disposables.push(bMat);
    const leftWing = new THREE.Mesh(wingGeo, bMat);
    const rightWing = new THREE.Mesh(wingGeo, bMat);
    rightWing.rotation.y = Math.PI;
    bf.add(leftWing, rightWing);

    const a = rand() * Math.PI * 2;
    const r = 4 + rand() * 26;
    const cx = Math.cos(a) * r;
    const cz = Math.sin(a) * r;
    const baseY = Math.max(WORLD.waterLevel + 1.2, getTerrainHeight(cx, cz) + 1.2 + rand() * 1.4);

    bf.userData = {
      cx,
      cz,
      baseY,
      orbitR: 1.5 + rand() * 3.0,
      speed: 0.65 + rand() * 0.7,
      phase: rand() * Math.PI * 2,
      leftWing,
      rightWing
    };
    group.add(bf);
    butterflies.push(bf);
  }

  // Reusable colors for smooth day-night lighting transitions
  const dayTop = new THREE.Color('#6db8eb');
  const duskTop = new THREE.Color('#6e72a8');
  const nightTop = new THREE.Color('#1d2a4d');

  const dayHoriz = new THREE.Color('#ffe4b5');
  const duskHoriz = new THREE.Color('#f7a97b');
  const nightHoriz = new THREE.Color('#35446b');

  const daySun = new THREE.Color('#ffe5b4');
  const duskSun = new THREE.Color('#ffad75');
  const nightSun = new THREE.Color('#9dbbff');

  function update(elapsed, dt, timeOfDay, camera) {
    grassUniforms.uTime.value = elapsed;

    // Day-night celestial arc (0.25 sunrise, 0.5 noon, 0.75 sunset, 0/1 midnight)
    const sunAngle = (timeOfDay - 0.25) * Math.PI * 2;
    const sunElev = Math.sin(sunAngle);
    const sunCos = Math.cos(sunAngle);

    sunLight.position.set(sunCos * 55, Math.max(10, sunElev * 56 + 12), 26);
    sunMesh.position.set(sunCos * 145, sunElev * 135, 48);
    sunMesh.visible = sunElev > -0.15;

    const daylight = THREE.MathUtils.clamp((sunElev + 0.15) / 0.65, 0, 1);
    const sunsetBand = Math.max(0, 1 - Math.abs(sunElev - 0.08) * 3.4);

    skyUniforms.uTopColor.value
      .copy(nightTop)
      .lerp(dayTop, daylight)
      .lerp(duskTop, sunsetBand * 0.55);

    skyUniforms.uHorizonColor.value
      .copy(nightHoriz)
      .lerp(dayHoriz, daylight)
      .lerp(duskHoriz, sunsetBand * 0.65);

    scene.fog.color.copy(skyUniforms.uHorizonColor.value);

    sunLight.color
      .copy(nightSun)
      .lerp(daySun, daylight)
      .lerp(duskSun, sunsetBand * 0.6);
    sunLight.intensity = 0.48 + daylight * 1.32;
    hemiLight.intensity = 0.42 + daylight * 0.55;

    // Drift clouds gently
    for (const c of clouds) {
      c.position.x += c.userData.speed * dt;
      if (c.position.x > 105) c.position.x = -105;
      c.position.y = c.userData.baseY + Math.sin(elapsed * 0.35 + c.userData.phase) * 0.4;
    }

    // Flutter butterflies
    for (const bf of butterflies) {
      const u = bf.userData;
      const t = elapsed * u.speed + u.phase;
      const nx = u.cx + Math.cos(t) * u.orbitR;
      const nz = u.cz + Math.sin(t * 1.25) * u.orbitR;
      const ny = u.baseY + Math.sin(t * 2.8) * 0.45;
      const dx = nx - bf.position.x;
      const dz = nz - bf.position.z;
      bf.position.set(nx, ny, nz);
      if (Math.hypot(dx, dz) > 0.001) {
        bf.rotation.y = Math.atan2(dx, dz);
      }
      const flap = Math.sin(elapsed * 16 + u.phase) * 0.95;
      u.leftWing.rotation.z = flap;
      u.rightWing.rotation.z = -flap;
    }

    // Update Tree LODs
    if (camera) {
      for (const child of group.children) {
        if (child.isLOD) child.update(camera);
      }
    }
  }

  function dispose() {
    for (const d of disposables) d.dispose();
  }

  return {
    group,
    colliders,
    update,
    dispose
  };
}
