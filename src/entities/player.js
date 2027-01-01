// @broodisle-phase4
import * as THREE from 'three';
import { CAMERA, PLAYER, WORLD } from '../config.js';
import { getSupportHeight, getTerrainHeight, getTerrainSlope } from '../world/terrain.js';
import { getCaveCameraBounds } from '../world/starlightCave.js';
import { getWaterfallCaveCameraBounds } from '../world/waterfallCave.js';
import { getSlumberCaveCameraBounds } from '../world/slumberRegion.js';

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
    this.isSwimming = false;
    this.isClimbing = false;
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

    const hipLantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), this.matLanternGlow);
    hipLantern.position.set(0.35, 0.72, 0.18);
    this.body.add(hipLantern);

    this.hipLight = new THREE.PointLight('#ffca78', 0, 9.0, 2.0);
    this.hipLight.position.set(0.35, 0.85, 0.3);
    this.body.add(this.hipLight);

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

    // Subtle swim ripple ring shown when swimming in deep water
    this.swimRing = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.65, 16),
      new THREE.MeshBasicMaterial({ color: '#e6fbff', transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    );
    this.swimRing.rotation.x = -Math.PI / 2;
    this.swimRing.position.y = 0.88;
    this.swimRing.visible = false;
    root.add(this.swimRing);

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

  setPosition(x, z, yaw = Math.PI, explicitY = null) {
    const y = explicitY !== null ? explicitY : Math.max(WORLD.waterLevel - 0.55, getTerrainHeight(x, z));
    this.pos.set(x, y, z);
    this.velY = 0;
    this.grounded = true;
    this.isSwimming = false;
    this.isClimbing = false;
    this.yaw = yaw;
    this.camYaw = yaw + Math.PI;
    this.camCurrentPos.set(x, y + 4.5, z + 8.5);
    this.group.position.copy(this.pos);
    this.group.rotation.set(0, this.yaw, 0);
  }

  setMountedPose(mounted) {
    this.mounted = mounted;
    this.isSwimming = false;
    this.isClimbing = false;
    this.swimRing.visible = false;
    if (mounted) {
      this.body.position.y = -0.22;
      this.body.rotation.x = 0;
      this.leftLeg.rotation.set(-0.65, 0, -0.35);
      this.rightLeg.rotation.set(-0.65, 0, 0.35);
      this.leftArm.rotation.set(-0.78, 0, 0.14);
      this.rightArm.rotation.set(-0.78, 0, -0.14);
    } else {
      this.body.position.y = 0;
      this.body.rotation.x = 0;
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

  getMovementMode() {
    if (this.mounted) return 'Flying';
    if (this.isSwimming) return 'Swimming';
    if (this.isClimbing) return 'Climbing';
    return 'Walking';
  }

  update(dt, elapsed, input, colliders, camera, audio) {
    this.camYaw -= input.lookDeltaX;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + input.lookDeltaY, CAMERA.minPitch, CAMERA.maxPitch);
    this.camDistance = THREE.MathUtils.clamp(this.camDistance + input.zoomDelta, CAMERA.minDistance, CAMERA.maxDistance);

    const supportBefore = getSupportHeight(this.pos.x, this.pos.z, this.pos.y);
    const slopeHere = getTerrainSlope(this.pos.x, this.pos.z);
    const wasSwimming = this.isSwimming;
    this.isSwimming = supportBefore < WORLD.waterLevel - 0.55 && this.pos.y <= WORLD.waterLevel + 0.15;

    const inputLen = Math.hypot(input.moveX, input.moveZ);
    let moving = false;
    let climbIntent = false;

    if (inputLen > 0.04) {
      moving = true;
      const forwardX = -Math.sin(this.camYaw);
      const forwardZ = -Math.cos(this.camYaw);
      const rightX = Math.cos(this.camYaw);
      const rightZ = -Math.sin(this.camYaw);

      const moveDirX = rightX * input.moveX + forwardX * -input.moveZ;
      const moveDirZ = rightZ * input.moveX + forwardZ * -input.moveZ;
      const norm = Math.hypot(moveDirX, moveDirZ) || 1;
      const dirX = moveDirX / norm;
      const dirZ = moveDirZ / norm;

      // Detect uphill climbing on cliffs, peak, or volcano slopes
      const aheadY = getSupportHeight(this.pos.x + dirX * 0.7, this.pos.z + dirZ * 0.7, this.pos.y);
      const rise = aheadY - supportBefore;
      climbIntent = !this.isSwimming && (slopeHere > 0.58 || rise > 0.42);

      let speed = input.running ? PLAYER.runSpeed : PLAYER.walkSpeed;
      if (this.isSwimming) speed = PLAYER.swimSpeed || 5.2;
      else if (climbIntent) speed = PLAYER.climbSpeed || 4.3;
      else if (this.pos.y < WORLD.waterLevel + 0.05) speed *= 0.74;

      const mag = Math.min(1, inputLen);
      this.pos.x += dirX * speed * mag * dt;
      this.pos.z += dirZ * speed * mag * dt;

      const targetYaw = Math.atan2(dirX, dirZ);
      let deltaYaw = targetYaw - this.yaw;
      while (deltaYaw > Math.PI) deltaYaw -= Math.PI * 2;
      while (deltaYaw < -Math.PI) deltaYaw += Math.PI * 2;
      this.yaw += deltaYaw * Math.min(1, dt * 11);
    }

    this.isClimbing = climbIntent && this.grounded;

    // Island outer sea boundary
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

    const supportY = getSupportHeight(this.pos.x, this.pos.z, this.pos.y);
    const swimSurfaceY = WORLD.waterLevel - 0.85;
    this.isSwimming = supportY < WORLD.waterLevel - 0.52 && this.pos.y <= WORLD.waterLevel + 0.1;

    if (this.isSwimming && !wasSwimming) {
      audio?.playSplash();
    }

    if (this.isSwimming) {
      // Smooth buoyant swimming with gentle hop-out jump when pressing Space
      if (input.jump) {
        this.velY = PLAYER.jumpVelocity * 0.72;
        this.isSwimming = false;
        audio?.playSplash();
      } else {
        this.pos.y = THREE.MathUtils.lerp(this.pos.y, swimSurfaceY, Math.min(1, dt * 9));
        this.velY = 0;
        this.grounded = true;
      }
    } else {
      if (input.jump && this.grounded) {
        this.velY = this.isClimbing ? PLAYER.jumpVelocity * 0.92 : PLAYER.jumpVelocity;
        this.grounded = false;
        audio?.playBounce();
      }

      this.velY -= PLAYER.gravity * dt;
      this.pos.y += this.velY * dt;
      if (this.pos.y <= supportY) {
        this.pos.y = supportY;
        this.velY = 0;
        this.grounded = true;
      } else {
        this.grounded = false;
      }
    }

    // Procedural walk / swim / climb / idle animation
    this.swimRing.visible = this.isSwimming;
    if (this.isSwimming) {
      const stroke = elapsed * (moving ? 6.5 : 2.6);
      this.body.rotation.x = THREE.MathUtils.lerp(this.body.rotation.x, moving ? 0.55 : 0.18, dt * 8);
      this.body.position.y = Math.sin(stroke) * 0.05;
      this.leftArm.rotation.x = -1.3 + Math.sin(stroke) * 0.65;
      this.rightArm.rotation.x = -1.3 + Math.sin(stroke) * 0.65;
      this.leftLeg.rotation.x = 0.55 + Math.sin(stroke * 1.4) * 0.45;
      this.rightLeg.rotation.x = 0.55 - Math.sin(stroke * 1.4) * 0.45;
      this.swimRing.scale.setScalar(0.95 + Math.sin(elapsed * 4.5) * 0.15);
      if (moving) {
        this.stepTimer -= dt;
        if (this.stepTimer <= 0) {
          audio?.playSplash();
          this.stepTimer = 0.72;
        }
      }
    } else if (this.isClimbing && moving) {
      this.walkCycle += dt * 9.0;
      const s = Math.sin(this.walkCycle);
      this.body.rotation.x = THREE.MathUtils.lerp(this.body.rotation.x, 0.28, dt * 10);
      this.body.position.y = Math.abs(Math.cos(this.walkCycle)) * 0.06;
      this.leftArm.rotation.x = -1.9 + s * 0.65;
      this.rightArm.rotation.x = -1.9 - s * 0.65;
      this.leftLeg.rotation.x = -s * 0.72;
      this.rightLeg.rotation.x = s * 0.72;
      this.stepTimer -= dt;
      if (this.stepTimer <= 0) {
        audio?.playStep();
        this.stepTimer = 0.36;
      }
    } else if (moving && this.grounded) {
      this.body.rotation.x = THREE.MathUtils.lerp(this.body.rotation.x, 0, dt * 10);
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
      this.body.rotation.x = THREE.MathUtils.lerp(this.body.rotation.x, 0, dt * 10);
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

    const caveBounds =
      getCaveCameraBounds(this.pos.x, this.pos.y, this.pos.z) ||
      getWaterfallCaveCameraBounds(this.pos.x, this.pos.y, this.pos.z) ||
      getSlumberCaveCameraBounds(this.pos.x, this.pos.y, this.pos.z);
    const effDist = caveBounds ? Math.min(this.camDistance, caveBounds.maxDistance) : this.camDistance;
    const effPitch = caveBounds ? Math.min(this.camPitch, caveBounds.maxPitch) : this.camPitch;

    const horizDist = Math.cos(effPitch) * effDist;
    const vertOffset = Math.sin(effPitch) * effDist;

    let desiredX = targetX + Math.sin(this.camYaw) * horizDist;
    let desiredZ = targetZ + Math.cos(this.camYaw) * horizDist;
    let desiredY = targetY + vertOffset;

    if (caveBounds) {
      desiredY = Math.min(desiredY, caveBounds.maxCamY);
    } else {
      for (let s = 1; s <= 4; s++) {
        const frac = s / 4;
        const sx = THREE.MathUtils.lerp(targetX, desiredX, frac);
        const sz = THREE.MathUtils.lerp(targetZ, desiredZ, frac);
        const minY = Math.max(WORLD.waterLevel + 0.55, getTerrainHeight(sx, sz) + CAMERA.terrainClearance);
        const rayY = THREE.MathUtils.lerp(targetY, desiredY, frac);
        if (rayY < minY) desiredY += (minY - rayY) * 1.15;
      }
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
    if (caveBounds && this.camCurrentPos.y > caveBounds.maxCamY) {
      this.camCurrentPos.y = caveBounds.maxCamY;
    }

    this.camLookAt.set(targetX, targetY, targetZ);
    camera.position.copy(this.camCurrentPos);
    camera.lookAt(this.camLookAt);
  }
}
