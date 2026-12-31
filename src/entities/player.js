// @broodisle-phase3
import * as THREE from 'three';
import { CAMERA, PLAYER, WORLD } from '../config.js';
import { getTerrainHeight } from '../world/terrain.js';

export class PlayerController {
  constructor(initialPos, initialYaw, shadowsEnabled) {
    this.pos = new THREE.Vector3(
      initialPos.x,
      getTerrainHeight(initialPos.x, initialPos.z),
      initialPos.z
    );
    this.velY = 0;
    this.grounded = true;
    this.yaw = initialYaw ?? Math.PI;
    this.carrying = false;
    this.mounted = false;
    this.walkCycle = 0;
    this.stepTimer = 0;

    this.camYaw = this.yaw + Math.PI;
    this.camPitch = CAMERA.defaultPitch;
    this.camDistance = CAMERA.defaultDistance;
    this.camCurrentPos = new THREE.Vector3(this.pos.x, this.pos.y + 4, this.pos.z + 8);
    this.camLookAt = new THREE.Vector3(this.pos.x, this.pos.y + 1.5, this.pos.z);

    this.group = this._buildModel(shadowsEnabled);
    this.group.position.copy(this.pos);
    this.group.rotation.y = this.yaw;
  }

  _buildModel(shadowsEnabled) {
    const root = new THREE.Group();

    const matSkin = new THREE.MeshStandardMaterial({ color: '#f7c9a6', roughness: 0.76, flatShading: true });
    const matTunic = new THREE.MeshStandardMaterial({ color: '#f5edd9', roughness: 0.84, flatShading: true });
    const matCloak = new THREE.MeshStandardMaterial({ color: '#398888', roughness: 0.84, flatShading: true });
    const matBoots = new THREE.MeshStandardMaterial({ color: '#6b4730', roughness: 0.9, flatShading: true });
    const matHair = new THREE.MeshStandardMaterial({ color: '#5c3c28', roughness: 0.86, flatShading: true });
    const matEye = new THREE.MeshStandardMaterial({ color: '#241d19', roughness: 0.3 });
    const matGold = new THREE.MeshStandardMaterial({ color: '#edb852', roughness: 0.5 });
    const matFeather = new THREE.MeshStandardMaterial({ color: '#f08256', roughness: 0.7, flatShading: true });
    this.matLanternGlow = new THREE.MeshStandardMaterial({
      color: '#ffe599',
      emissive: '#f5a942',
      emissiveIntensity: 0.3,
      roughness: 0.35
    });

    this.body = new THREE.Group();
    root.add(this.body);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.82, 8), matTunic);
    torso.position.y = 0.95;
    torso.castShadow = shadowsEnabled;
    this.body.add(torso);

    const scarf = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.44, 0.34, 8), matCloak);
    scarf.position.y = 1.24;
    scarf.castShadow = shadowsEnabled;
    this.body.add(scarf);

    // Swaying explorer half-cloak
    this.cloakTail = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.62, 0.08), matCloak);
    this.cloakTail.position.set(0, 0.86, -0.34);
    this.cloakTail.rotation.x = 0.14;
    this.body.add(this.cloakTail);

    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.37, 0.12, 8), matBoots);
    belt.position.y = 0.72;
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.1), matGold);
    buckle.position.set(0, 0.72, 0.34);
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.24), matBoots);
    pack.position.set(0, 1.02, -0.36);
    pack.castShadow = shadowsEnabled;
    this.body.add(belt, buckle, pack);

    // Warm hip lantern that softly illuminates at dusk/night
    const hipLantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), this.matLanternGlow);
    hipLantern.position.set(0.35, 0.72, 0.18);
    this.body.add(hipLantern);

    this.hipLight = new THREE.PointLight('#ffca78', 0, 8.5, 2.0);
    this.hipLight.position.set(0.35, 0.85, 0.3);
    this.body.add(this.hipLight);

    // Head with feathered storybook explorer hat
    const headGroup = new THREE.Group();
    headGroup.position.y = 1.62;
    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.33, 1), matSkin);
    head.castShadow = shadowsEnabled;
    headGroup.add(head);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), matHair);
    cap.position.y = 0.03;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 0.09, 10), matCloak);
    brim.position.set(0, 0.16, 0.03);
    brim.rotation.x = -0.14;
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.36, 8), matCloak);
    crown.position.set(0, 0.34, -0.02);
    crown.rotation.x = -0.18;
    const feather = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.32, 5), matFeather);
    feather.position.set(0.26, 0.34, -0.02);
    feather.rotation.z = -0.45;
    headGroup.add(cap, brim, crown, feather);

    const eyeGeo = new THREE.SphereGeometry(0.045, 6, 5);
    const leftEye = new THREE.Mesh(eyeGeo, matEye);
    leftEye.position.set(-0.11, -0.02, 0.29);
    const rightEye = new THREE.Mesh(eyeGeo, matEye);
    rightEye.position.set(0.11, -0.02, 0.29);
    headGroup.add(leftEye, rightEye);
    this.body.add(headGroup);

    const armGeo = new THREE.CapsuleGeometry(0.09, 0.36, 4, 6);
    this.leftArm = new THREE.Mesh(armGeo, matTunic);
    this.leftArm.position.set(-0.42, 1.08, 0);
    this.leftArm.castShadow = shadowsEnabled;
    this.rightArm = new THREE.Mesh(armGeo, matTunic);
    this.rightArm.position.set(0.42, 1.08, 0);
    this.rightArm.castShadow = shadowsEnabled;
    this.body.add(this.leftArm, this.rightArm);

    const legGeo = new THREE.CapsuleGeometry(0.11, 0.32, 4, 6);
    this.leftLeg = new THREE.Mesh(legGeo, matBoots);
    this.leftLeg.position.set(-0.16, 0.34, 0);
    this.leftLeg.castShadow = shadowsEnabled;
    this.rightLeg = new THREE.Mesh(legGeo, matBoots);
    this.rightLeg.position.set(0.16, 0.34, 0);
    this.rightLeg.castShadow = shadowsEnabled;
    this.body.add(this.leftLeg, this.rightLeg);

    this.carryAnchor = new THREE.Object3D();
    this.carryAnchor.position.set(0, 1.08, 0.62);
    this.body.add(this.carryAnchor);

    return root;
  }

  setNightLantern(nightFactor) {
    this.hipLight.intensity = nightFactor * 1.35;
    this.matLanternGlow.emissiveIntensity = 0.25 + nightFactor * 1.1;
  }

  getCarryWorldPosition(out = new THREE.Vector3()) {
    this.group.updateMatrixWorld(true);
    return this.carryAnchor.getWorldPosition(out);
  }

  setPosition(x, z, yaw = Math.PI) {
    this.pos.set(x, getTerrainHeight(x, z), z);
    this.velY = 0;
    this.grounded = true;
    this.yaw = yaw;
    this.camYaw = yaw + Math.PI;
    this.group.position.copy(this.pos);
    this.group.rotation.set(0, this.yaw, 0);
  }

  setMountedPose(mounted) {
    this.mounted = mounted;
    if (mounted) {
      this.body.position.y = -0.22;
      this.leftLeg.rotation.set(-0.65, 0, -0.35);
      this.rightLeg.rotation.set(-0.65, 0, 0.35);
      this.leftArm.rotation.set(-0.78, 0, 0.14);
      this.rightArm.rotation.set(-0.78, 0, -0.14);
    } else {
      this.body.position.y = 0;
      this.leftLeg.rotation.set(0, 0, 0);
      this.rightLeg.rotation.set(0, 0, 0);
      this.leftArm.rotation.set(0, 0, 0);
      this.rightArm.rotation.set(0, 0, 0);
      this.group.rotation.set(0, this.yaw, 0);
    }
  }

  syncAfterDismount(x, y, z, yaw, camYaw, camPitch, camPos) {
    this.pos.set(x, y, z);
    this.velY = 0;
    this.grounded = true;
    this.yaw = yaw;
    this.camYaw = camYaw;
    this.camPitch = THREE.MathUtils.clamp(camPitch, CAMERA.minPitch, CAMERA.maxPitch);
    this.camCurrentPos.copy(camPos);
    this.group.position.copy(this.pos);
    this.group.rotation.set(0, this.yaw, 0);
  }

  update(dt, elapsed, input, colliders, camera, audio) {
    this.camYaw -= input.lookDeltaX;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + input.lookDeltaY, CAMERA.minPitch, CAMERA.maxPitch);
    this.camDistance = THREE.MathUtils.clamp(this.camDistance + input.zoomDelta, CAMERA.minDistance, CAMERA.maxDistance);

    const inputLen = Math.hypot(input.moveX, input.moveZ);
    const speed = input.running ? PLAYER.runSpeed : PLAYER.walkSpeed;
    let moving = false;

    if (inputLen > 0.04) {
      moving = true;
      const forwardX = -Math.sin(this.camYaw);
      const forwardZ = -Math.cos(this.camYaw);
      const rightX = Math.cos(this.camYaw);
      const rightZ = -Math.sin(this.camYaw);

      const moveDirX = rightX * input.moveX + forwardX * -input.moveZ;
      const moveDirZ = rightZ * input.moveX + forwardZ * -input.moveZ;
      const norm = Math.hypot(moveDirX, moveDirZ) || 1;
      const dx = (moveDirX / norm) * speed * Math.min(1, inputLen);
      const dz = (moveDirZ / norm) * speed * Math.min(1, inputLen);

      const wadeMul = this.pos.y < WORLD.waterLevel + 0.05 ? 0.72 : 1.0;
      this.pos.x += dx * dt * wadeMul;
      this.pos.z += dz * dt * wadeMul;

      const targetYaw = Math.atan2(dx, dz);
      let deltaYaw = targetYaw - this.yaw;
      while (deltaYaw > Math.PI) deltaYaw -= Math.PI * 2;
      while (deltaYaw < -Math.PI) deltaYaw += Math.PI * 2;
      this.yaw += deltaYaw * Math.min(1, dt * 11);
    }

    const radial = Math.hypot(this.pos.x, this.pos.z);
    if (radial > WORLD.playableRadius) {
      const pull = WORLD.playableRadius / radial;
      this.pos.x *= pull;
      this.pos.z *= pull;
    }

    for (const c of colliders) {
      const dx = this.pos.x - c.x;
      const dz = this.pos.z - c.z;
      const minDist = PLAYER.radius + c.r;
      const dist = Math.hypot(dx, dz);
      if (dist < minDist && dist > 0.0001) {
        const push = (minDist - dist) / dist;
        this.pos.x += dx * push;
        this.pos.z += dz * push;
      }
    }

    const groundY = Math.max(WORLD.waterLevel - 0.32, getTerrainHeight(this.pos.x, this.pos.z));
    if (input.jump && this.grounded) {
      this.velY = PLAYER.jumpVelocity;
      this.grounded = false;
      audio?.playBounce();
    }

    this.velY -= PLAYER.gravity * dt;
    this.pos.y += this.velY * dt;
    if (this.pos.y <= groundY) {
      this.pos.y = groundY;
      this.velY = 0;
      this.grounded = true;
    } else {
      this.grounded = false;
    }

    if (moving && this.grounded) {
      const freq = input.running ? 11.5 : 8.2;
      this.walkCycle += dt * freq;
      const swing = Math.sin(this.walkCycle);
      this.leftLeg.rotation.x = swing * 0.65;
      this.rightLeg.rotation.x = -swing * 0.65;
      this.body.position.y = Math.abs(Math.cos(this.walkCycle)) * 0.08;
      this.cloakTail.rotation.x = 0.28 + Math.abs(swing) * 0.22;

      if (this.carrying) {
        this.leftArm.rotation.x = -1.15;
        this.rightArm.rotation.x = -1.15;
      } else {
        this.leftArm.rotation.x = -swing * 0.55;
        this.rightArm.rotation.x = swing * 0.55;
      }

      this.stepTimer -= dt;
      if (this.stepTimer <= 0) {
        audio?.playStep();
        this.stepTimer = input.running ? 0.28 : 0.4;
      }
    } else {
      this.leftLeg.rotation.x = THREE.MathUtils.lerp(this.leftLeg.rotation.x, 0, dt * 10);
      this.rightLeg.rotation.x = THREE.MathUtils.lerp(this.rightLeg.rotation.x, 0, dt * 10);
      this.body.position.y = Math.sin(elapsed * 2.2) * 0.025;
      this.cloakTail.rotation.x = 0.14 + Math.sin(elapsed * 2.1) * 0.05;

      const targetArm = this.carrying ? -1.15 : 0;
      this.leftArm.rotation.x = THREE.MathUtils.lerp(this.leftArm.rotation.x, targetArm, dt * 10);
      this.rightArm.rotation.x = THREE.MathUtils.lerp(this.rightArm.rotation.x, targetArm, dt * 10);
    }

    this.group.position.copy(this.pos);
    this.group.rotation.y = this.yaw;

    this._updateCamera(dt, camera);
  }

  _updateCamera(dt, camera) {
    const targetX = this.pos.x;
    const targetY = this.pos.y + CAMERA.targetHeightOffset;
    const targetZ = this.pos.z;

    const horizDist = Math.cos(this.camPitch) * this.camDistance;
    const vertOffset = Math.sin(this.camPitch) * this.camDistance;

    let desiredX = targetX + Math.sin(this.camYaw) * horizDist;
    let desiredZ = targetZ + Math.cos(this.camYaw) * horizDist;
    let desiredY = targetY + vertOffset;

    for (let s = 1; s <= 4; s++) {
      const frac = s / 4;
      const sx = THREE.MathUtils.lerp(targetX, desiredX, frac);
      const sz = THREE.MathUtils.lerp(targetZ, desiredZ, frac);
      const minY = Math.max(WORLD.waterLevel + 0.55, getTerrainHeight(sx, sz) + CAMERA.terrainClearance);
      const rayY = THREE.MathUtils.lerp(targetY, desiredY, frac);
      if (rayY < minY) desiredY += (minY - rayY) * 1.15;
    }

    const lerpAlpha = 1 - Math.exp(-CAMERA.smoothSpeed * dt);
    this.camCurrentPos.x = THREE.MathUtils.lerp(this.camCurrentPos.x, desiredX, lerpAlpha);
    this.camCurrentPos.y = THREE.MathUtils.lerp(this.camCurrentPos.y, desiredY, lerpAlpha);
    this.camCurrentPos.z = THREE.MathUtils.lerp(this.camCurrentPos.z, desiredZ, lerpAlpha);

    const camGround = Math.max(
      WORLD.waterLevel + 0.45,
      getTerrainHeight(this.camCurrentPos.x, this.camCurrentPos.z) + CAMERA.terrainClearance
    );
    if (this.camCurrentPos.y < camGround) this.camCurrentPos.y = camGround;

    this.camLookAt.set(targetX, targetY, targetZ);
    camera.position.copy(this.camCurrentPos);
    camera.lookAt(this.camLookAt);
  }
}
