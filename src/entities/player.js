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
    this.walkCycle = 0;
    this.stepTimer = 0;

    // Third-person orbit camera state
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

    const matSkin = new THREE.MeshStandardMaterial({ color: '#f7c9a6', roughness: 0.78, flatShading: true });
    const matTunic = new THREE.MeshStandardMaterial({ color: '#f4ecd8', roughness: 0.85, flatShading: true });
    const matCloak = new THREE.MeshStandardMaterial({ color: '#3b8c8c', roughness: 0.85, flatShading: true });
    const matBoots = new THREE.MeshStandardMaterial({ color: '#6b4730', roughness: 0.9, flatShading: true });
    const matHair = new THREE.MeshStandardMaterial({ color: '#5c3c28', roughness: 0.88, flatShading: true });
    const matEye = new THREE.MeshStandardMaterial({ color: '#26201c', roughness: 0.35 });
    const matGold = new THREE.MeshStandardMaterial({ color: '#edb852', roughness: 0.55 });

    // Body container (for bobbing & tilting)
    this.body = new THREE.Group();
    root.add(this.body);

    // Torso
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.82, 8), matTunic);
    torso.position.y = 0.95;
    torso.castShadow = shadowsEnabled;
    this.body.add(torso);

    // Explorer shoulder scarf / capelet
    const scarf = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.44, 0.34, 8), matCloak);
    scarf.position.y = 1.24;
    scarf.castShadow = shadowsEnabled;
    this.body.add(scarf);

    // Belt + satchel
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.37, 0.12, 8), matBoots);
    belt.position.y = 0.72;
    this.body.add(belt);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.1), matGold);
    buckle.position.set(0, 0.72, 0.34);
    this.body.add(buckle);

    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.24), matBoots);
    pack.position.set(0, 1.02, -0.34);
    pack.castShadow = shadowsEnabled;
    this.body.add(pack);

    // Head
    const headGroup = new THREE.Group();
    headGroup.position.y = 1.62;
    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.33, 1), matSkin);
    head.castShadow = shadowsEnabled;
    headGroup.add(head);

    // Hair / Cozy explorer cap
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), matHair);
    cap.position.y = 0.03;
    headGroup.add(cap);

    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.1, 10), matCloak);
    brim.position.set(0, 0.15, 0.04);
    brim.rotation.x = -0.15;
    headGroup.add(brim);

    // Eyes
    const eyeGeo = new THREE.SphereGeometry(0.045, 6, 5);
    const leftEye = new THREE.Mesh(eyeGeo, matEye);
    leftEye.position.set(-0.11, -0.02, 0.29);
    const rightEye = new THREE.Mesh(eyeGeo, matEye);
    rightEye.position.set(0.11, -0.02, 0.29);
    headGroup.add(leftEye, rightEye);
    this.body.add(headGroup);

    // Articulated arms
    const armGeo = new THREE.CapsuleGeometry(0.09, 0.36, 4, 6);
    this.leftArm = new THREE.Mesh(armGeo, matTunic);
    this.leftArm.position.set(-0.42, 1.08, 0);
    this.leftArm.castShadow = shadowsEnabled;
    this.rightArm = new THREE.Mesh(armGeo, matTunic);
    this.rightArm.position.set(0.42, 1.08, 0);
    this.rightArm.castShadow = shadowsEnabled;
    this.body.add(this.leftArm, this.rightArm);

    // Articulated legs
    const legGeo = new THREE.CapsuleGeometry(0.11, 0.32, 4, 6);
    this.leftLeg = new THREE.Mesh(legGeo, matBoots);
    this.leftLeg.position.set(-0.16, 0.34, 0);
    this.leftLeg.castShadow = shadowsEnabled;
    this.rightLeg = new THREE.Mesh(legGeo, matBoots);
    this.rightLeg.position.set(0.16, 0.34, 0);
    this.rightLeg.castShadow = shadowsEnabled;
    this.body.add(this.leftLeg, this.rightLeg);

    // Anchor where a carried egg rests
    this.carryAnchor = new THREE.Object3D();
    this.carryAnchor.position.set(0, 1.08, 0.62);
    this.body.add(this.carryAnchor);

    return root;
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
    this.group.rotation.y = this.yaw;
  }

  update(dt, elapsed, input, colliders, camera, audio) {
    // Camera orbit & zoom from mouse/touch input
    this.camYaw -= input.lookDeltaX;
    this.camPitch = THREE.MathUtils.clamp(
      this.camPitch + input.lookDeltaY,
      CAMERA.minPitch,
      CAMERA.maxPitch
    );
    this.camDistance = THREE.MathUtils.clamp(
      this.camDistance + input.zoomDelta,
      CAMERA.minDistance,
      CAMERA.maxDistance
    );

    // Camera-relative horizontal movement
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

      // Slow slightly when wading in pond shallows
      const inShallowWater = this.pos.y < WORLD.waterLevel + 0.05;
      const wadeMul = inShallowWater ? 0.72 : 1.0;

      this.pos.x += dx * dt * wadeMul;
      this.pos.z += dz * dt * wadeMul;

      // Smoothly turn explorer toward movement direction
      const targetYaw = Math.atan2(dx, dz);
      let deltaYaw = targetYaw - this.yaw;
      while (deltaYaw > Math.PI) deltaYaw -= Math.PI * 2;
      while (deltaYaw < -Math.PI) deltaYaw += Math.PI * 2;
      this.yaw += deltaYaw * Math.min(1, dt * 11);
    }

    // Keep explorer within playable island radius
    const radial = Math.hypot(this.pos.x, this.pos.z);
    if (radial > WORLD.playableRadius) {
      const pull = WORLD.playableRadius / radial;
      this.pos.x *= pull;
      this.pos.z *= pull;
    }

    // Resolve smooth circle collisions against cottage, trees, bushes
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

    // Ground height & jumping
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

    // Procedural walk / idle / carry animation
    if (moving && this.grounded) {
      const freq = input.running ? 11.5 : 8.2;
      this.walkCycle += dt * freq;
      const swing = Math.sin(this.walkCycle);
      this.leftLeg.rotation.x = swing * 0.65;
      this.rightLeg.rotation.x = -swing * 0.65;
      this.body.position.y = Math.abs(Math.cos(this.walkCycle)) * 0.08;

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

      const targetArm = this.carrying ? -1.15 : 0;
      this.leftArm.rotation.x = THREE.MathUtils.lerp(this.leftArm.rotation.x, targetArm, dt * 10);
      this.rightArm.rotation.x = THREE.MathUtils.lerp(this.rightArm.rotation.x, targetArm, dt * 10);
    }

    this.group.position.copy(this.pos);
    this.group.rotation.y = this.yaw;

    // Terrain-safe third-person camera (never clips underground)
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

    // Sample terrain along the camera ray and at the camera endpoint to prevent clipping
    for (let s = 1; s <= 4; s++) {
      const frac = s / 4;
      const sx = THREE.MathUtils.lerp(targetX, desiredX, frac);
      const sz = THREE.MathUtils.lerp(targetZ, desiredZ, frac);
      const minY = Math.max(WORLD.waterLevel + 0.55, getTerrainHeight(sx, sz) + CAMERA.terrainClearance);
      const rayY = THREE.MathUtils.lerp(targetY, desiredY, frac);
      if (rayY < minY) {
        desiredY += (minY - rayY) * 1.15;
      }
    }

    const lerpAlpha = 1 - Math.exp(-CAMERA.smoothSpeed * dt);
    this.camCurrentPos.x = THREE.MathUtils.lerp(this.camCurrentPos.x, desiredX, lerpAlpha);
    this.camCurrentPos.y = THREE.MathUtils.lerp(this.camCurrentPos.y, desiredY, lerpAlpha);
    this.camCurrentPos.z = THREE.MathUtils.lerp(this.camCurrentPos.z, desiredZ, lerpAlpha);

    // Final hard terrain floor clamp
    const camGround = Math.max(
      WORLD.waterLevel + 0.45,
      getTerrainHeight(this.camCurrentPos.x, this.camCurrentPos.z) + CAMERA.terrainClearance
    );
    if (this.camCurrentPos.y < camGround) {
      this.camCurrentPos.y = camGround;
    }

    this.camLookAt.set(targetX, targetY, targetZ);
    camera.position.copy(this.camCurrentPos);
    camera.lookAt(this.camLookAt);
  }
}
