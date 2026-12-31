// @broodisle-flight-graceful
import * as THREE from 'three';
import { CAMERA, FLIGHT, WORLD } from '../config.js';
import { getSupportHeight, getTerrainHeight } from '../world/terrain.js';

export class FlightController {
  constructor(scene, shadowsEnabled) {
    this.scene = scene;
    this.shadowsEnabled = shadowsEnabled;
    this.active = false;
    this.dragon = null;
    this.player = null;

    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.yaw = 0;
    this.pitch = 0;
    this.roll = 0;
    this.speed = FLIGHT.cruiseSpeed;
    this.isGliding = false;
    this.isBoosting = false;
    this.wingSoundTimer = 0;

    // Graceful landing & dismount hop state
    this.isLanding = false;
    this.landingPhase = 'descend'; // 'descend' | 'settle'
    this.landingTimer = 0;
    this.settleTimer = 0;
    this.hopStart = new THREE.Vector3();
    this.hopEnd = new THREE.Vector3();

    this.camYaw = 0;
    this.camPitch = 0.24;
    this.camDistance = FLIGHT.camDistance;
    this.camCurrentPos = new THREE.Vector3();

    this.group = new THREE.Group();
    this.scene.add(this.group);
    this.windStreaks = [];
    this.skyRings = [];
    this._buildWindStreaks();
    this._buildSkyRings();
  }

  _buildWindStreaks() {
    const geo = new THREE.BoxGeometry(0.05, 0.05, 2.2);
    const mat = new THREE.MeshBasicMaterial({ color: '#fff8e1', transparent: true, opacity: 0.42 });
    this.windGroup = new THREE.Group();
    this.windGroup.visible = false;

    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.userData = {
        offsetX: (Math.random() - 0.5) * 7.5,
        offsetY: (Math.random() - 0.5) * 4.2,
        offsetZ: (Math.random() - 0.5) * 10
      };
      this.windGroup.add(m);
      this.windStreaks.push(m);
    }
    this.group.add(this.windGroup);
  }

  _buildSkyRings() {
    const ringCoords = [
      { x: 0, y: 14.0, z: -22, ry: 0.2 },
      { x: 10, y: 22.5, z: -34, ry: 0.45 },
      { x: 16, y: 33.0, z: -44, ry: 0.35 },
      { x: 32, y: 37.5, z: -56, ry: -0.7 },
      { x: 54, y: 31.5, z: -68, ry: -0.9 },
      { x: -10, y: 30.5, z: -84, ry: 0.1 },
      { x: -56, y: 16.5, z: -36, ry: 1.1 },
      { x: -64, y: 15.0, z: 24, ry: -0.3 },
      { x: 6, y: 13.0, z: 84, ry: 0.2 },
      { x: 82, y: 20.5, z: -4, ry: 1.3 }
    ];

    const torusGeo = new THREE.TorusGeometry(2.9, 0.18, 8, 22);
    const gemGeo = new THREE.OctahedronGeometry(0.32, 0);

    ringCoords.forEach((rc, idx) => {
      const rGroup = new THREE.Group();
      rGroup.position.set(rc.x, rc.y, rc.z);
      rGroup.rotation.y = rc.ry;

      const mat = new THREE.MeshStandardMaterial({
        color: '#ffd166',
        emissive: '#f59e3d',
        emissiveIntensity: 0.55,
        roughness: 0.35,
        metalness: 0.25,
        flatShading: true
      });
      const torus = new THREE.Mesh(torusGeo, mat);
      const gem = new THREE.Mesh(gemGeo, new THREE.MeshBasicMaterial({ color: '#fff8d6' }));
      gem.position.y = 2.9;
      rGroup.add(torus, gem);

      rGroup.userData = { id: `sky_ring_${idx}`, baseY: rc.y, phase: idx * 1.1, cooldown: 0, torus, mat };
      this.group.add(rGroup);
      this.skyRings.push(rGroup);
    });
  }

  mount(player, dragon, camera, audio) {
    if (this.active) return false;
    this.active = true;
    this.isLanding = false;
    this.landingPhase = 'descend';
    this.landingTimer = 0;
    this.settleTimer = 0;
    this.player = player;
    this.dragon = dragon;

    this.dragon.setMounted(true);
    this.player.setMountedPose(true);

    this.pos.copy(this.dragon.pos);
    const supportY = getSupportHeight(this.pos.x, this.pos.z, this.pos.y);
    this.pos.y = Math.max(this.pos.y + 1.15, supportY + 1.45);
    this.yaw = this.dragon.yaw;
    this.pitch = -0.2;
    this.roll = 0;
    this.speed = FLIGHT.cruiseSpeed * 0.88;
    this.vel.set(Math.sin(this.yaw) * this.speed, FLIGHT.takeoffImpulse, Math.cos(this.yaw) * this.speed);

    this.camYaw = this.yaw + Math.PI;
    this.camPitch = 0.26;
    this.camDistance = FLIGHT.camDistance;
    this.camCurrentPos.copy(camera.position);

    this.windGroup.visible = true;
    audio?.playTakeoff();
    return true;
  }

  // Starts the smooth wing-flare descent and gentle saddle hop-off
  beginLanding(audio) {
    if (!this.active) return false;
    if (this.isLanding) return true;
    this.isLanding = true;
    this.landingPhase = 'descend';
    this.landingTimer = 0;
    this.settleTimer = 0;
    this.isBoosting = false;
    audio?.playWingFlap();
    return true;
  }

  // Immediate synchronous dismount (used by Fast Travel & graphics preset rebuilds)
  dismount(audio) {
    if (!this.active) return false;

    const landX = this.pos.x;
    const landZ = this.pos.z;
    const groundY = Math.max(WORLD.waterLevel + 0.2, getSupportHeight(landX, landZ, this.pos.y));

    this.dragon.pos.set(landX, groundY, landZ);
    this.dragon.yaw = this.yaw;
    this.dragon.setMounted(false);

    const sideX = landX + Math.cos(this.yaw) * 1.7;
    const sideZ = landZ - Math.sin(this.yaw) * 1.7;
    const safeY = Math.max(WORLD.waterLevel - 0.55, getSupportHeight(sideX, sideZ, groundY + 1.5));
    this.player.setMountedPose(false);
    this.player.syncAfterDismount(
      sideX,
      safeY,
      sideZ,
      this.yaw,
      this.camYaw,
      Math.max(CAMERA.minPitch, this.camPitch),
      this.camCurrentPos
    );

    this.active = false;
    this.isLanding = false;
    this.dragon = null;
    this.player = null;
    this.windGroup.visible = false;
    audio?.setFlightWind(0);
    audio?.playLanding();
    return true;
  }

  _finishGracefulDismount(audio, onLanded) {
    if (!this.active || !this.dragon || !this.player) return;

    this.dragon.pos.copy(this.pos);
    this.dragon.yaw = this.yaw;
    this.dragon.setMounted(false);

    this.player.setMountedPose(false);
    this.player.syncAfterDismount(
      this.hopEnd.x,
      this.hopEnd.y,
      this.hopEnd.z,
      this.yaw,
      this.camYaw,
      Math.max(CAMERA.minPitch, this.camPitch),
      this.camCurrentPos
    );

    this.active = false;
    this.isLanding = false;
    this.landingPhase = 'descend';
    this.dragon = null;
    this.player = null;
    this.windGroup.visible = false;
    audio?.setFlightWind(0);
    onLanded?.();
  }

  updateRingsOnly(dt, elapsed) {
    for (const r of this.skyRings) {
      const u = r.userData;
      r.position.y = u.baseY + Math.sin(elapsed * 1.4 + u.phase) * 0.45;
      u.torus.rotation.z = elapsed * 0.45;
      if (u.cooldown > 0) {
        u.cooldown = Math.max(0, u.cooldown - dt);
        r.scale.setScalar(0.65 + (1 - u.cooldown / 12) * 0.35);
        u.mat.emissiveIntensity = 0.18;
      } else {
        r.scale.setScalar(1);
        u.mat.emissiveIntensity = 0.55 + Math.sin(elapsed * 3 + u.phase) * 0.15;
      }
    }
  }

  update(dt, elapsed, input, camera, audio, onRingCollected, onLanded) {
    this.updateRingsOnly(dt, elapsed);
    if (!this.active || !this.dragon || !this.player) return;

    this.camYaw -= input.lookDeltaX;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + input.lookDeltaY, -0.22, 0.95);
    this.camDistance = THREE.MathUtils.clamp(
      this.camDistance + input.zoomDelta,
      FLIGHT.minCamDistance,
      FLIGHT.maxCamDistance
    );

    if (this.isLanding) {
      this._updateGracefulLanding(dt, elapsed, input, camera, audio, onLanded);
      return;
    }

    const record = this.dragon.record;
    const steerInputX = input.moveX;
    const throttleInput = -input.moveZ;
    const wantsAscend = input.ascend;
    const wantsDescend = input.descend;
    const wantsBoost = input.boost && record.stamina > 8;

    this.isBoosting = wantsBoost;

    if (Math.abs(steerInputX) > 0.04) {
      const turnRate = wantsBoost ? 2.05 : 1.75;
      this.yaw -= steerInputX * turnRate * dt;
      this.camYaw -= steerInputX * turnRate * 0.72 * dt;
    }

    let targetSpeed = FLIGHT.cruiseSpeed;
    if (wantsBoost) targetSpeed = FLIGHT.boostSpeed;
    else if (throttleInput > 0.15) targetSpeed = FLIGHT.cruiseSpeed * (1 + throttleInput * 0.28);
    else if (throttleInput < -0.15) targetSpeed = FLIGHT.minSpeed;
    this.speed = THREE.MathUtils.lerp(this.speed, targetSpeed, Math.min(1, dt * 4.5));

    // Gentle buoyant cruise glide (keeps dragon comfortably aloft)
    let targetVy = -FLIGHT.glideSinkSpeed;
    if (wantsAscend && record.stamina > 4) {
      targetVy = FLIGHT.ascendSpeed;
      this.isGliding = false;
    } else if (wantsDescend) {
      targetVy = -FLIGHT.descendSpeed;
      this.isGliding = true;
    } else {
      targetVy = this.speed >= FLIGHT.cruiseSpeed * 0.85 ? -FLIGHT.glideSinkSpeed * 0.22 : -FLIGHT.glideSinkSpeed * 0.72;
      this.isGliding = true;
    }

    if (wantsBoost) record.stamina = Math.max(0, record.stamina - FLIGHT.staminaDrainPerSec * dt);
    else if (wantsAscend) record.stamina = Math.max(0, record.stamina - FLIGHT.climbStaminaDrain * dt);
    else record.stamina = Math.min(100, record.stamina + FLIGHT.staminaRegenPerSec * dt);

    this.vel.x = Math.sin(this.yaw) * this.speed;
    this.vel.z = Math.cos(this.yaw) * this.speed;
    this.vel.y = THREE.MathUtils.lerp(this.vel.y, targetVy, Math.min(1, dt * 5.2));
    this.pos.addScaledVector(this.vel, dt);

    const maxR = WORLD.islandRadius + 32;
    const radial = Math.hypot(this.pos.x, this.pos.z);
    if (radial > maxR) {
      const pull = maxR / radial;
      this.pos.x *= pull;
      this.pos.z *= pull;
    }

    // Slightly higher comfortable flying clearance above terrain & water
    const supportY = getSupportHeight(this.pos.x, this.pos.z, this.pos.y);
    const groundClearance = wantsDescend ? 1.15 : (FLIGHT.minGroundClearance || 2.1);
    const minAltitude = Math.max(WORLD.waterLevel + FLIGHT.minWaterClearance, supportY + groundClearance);
    if (this.pos.y < minAltitude) {
      this.pos.y = THREE.MathUtils.lerp(this.pos.y, minAltitude, Math.min(1, dt * 10));
      if (this.vel.y < 0) this.vel.y = 0;
    } else if (this.pos.y > FLIGHT.maxAltitude) {
      this.pos.y = FLIGHT.maxAltitude;
      if (this.vel.y > 0) this.vel.y = 0;
    }

    this.roll = THREE.MathUtils.lerp(this.roll, THREE.MathUtils.clamp(-steerInputX * 0.48, -0.52, 0.52), Math.min(1, dt * 6.5));
    this.pitch = THREE.MathUtils.lerp(this.pitch, THREE.MathUtils.clamp(-this.vel.y * 0.045, -0.36, 0.36), Math.min(1, dt * 6.5));

    const flapping = wantsAscend || wantsBoost || this.pos.y - supportY < groundClearance + 1.4;
    this.dragon.pos.copy(this.pos);
    this.dragon.yaw = this.yaw;
    this.dragon.record.pos = { x: Number(this.pos.x.toFixed(2)), z: Number(this.pos.z.toFixed(2)) };
    this.dragon.updateMountedFlight(dt, elapsed, {
      flapping,
      boosting: wantsBoost,
      pitch: this.pitch,
      roll: this.roll,
      speedRatio: this.speed / FLIGHT.boostSpeed
    });

    const seatPos = this.dragon.getSaddleWorldPosition();
    this.player.pos.copy(seatPos);
    this.player.yaw = this.yaw;
    this.player.group.position.copy(seatPos);
    this.player.group.rotation.order = 'YXZ';
    this.player.group.rotation.set(this.pitch * 0.55, this.yaw, this.roll * 0.65);

    if (flapping) {
      this.wingSoundTimer -= dt * (wantsBoost ? 1.55 : 1.0);
      if (this.wingSoundTimer <= 0) {
        this.wingSoundTimer = 0.58;
        audio?.playWingFlap();
      }
    }
    const windStrength = THREE.MathUtils.clamp((this.speed - FLIGHT.minSpeed) / (FLIGHT.boostSpeed - FLIGHT.minSpeed), 0, 1);
    audio?.setFlightWind(windStrength);

    this.windGroup.position.copy(this.pos);
    this.windGroup.rotation.y = this.yaw;
    this.windGroup.visible = this.speed > FLIGHT.cruiseSpeed * 0.85;
    for (const streak of this.windStreaks) {
      const u = streak.userData;
      u.offsetZ -= this.speed * dt * 1.45;
      if (u.offsetZ < -6) {
        u.offsetZ = 6 + Math.random() * 4;
        u.offsetX = (Math.random() - 0.5) * 8.0;
        u.offsetY = (Math.random() - 0.5) * 4.2;
      }
      streak.position.set(u.offsetX, u.offsetY, u.offsetZ);
    }

    for (const r of this.skyRings) {
      const u = r.userData;
      if (u.cooldown > 0) continue;
      if (this.pos.distanceTo(r.position) < 3.6) {
        u.cooldown = 12;
        record.stamina = 100;
        record.mood = Math.min(100, record.mood + 8);
        record.xp += 15;
        this.dragon.spawnReactionFx('#ffe066');
        audio?.playSkyRing();
        onRingCollected?.();
      }
    }

    this._updateCamera(dt, camera, this.pos.x, this.pos.y + FLIGHT.camHeightOffset, this.pos.z, this.isBoosting ? 64 : 58);
  }

  _updateGracefulLanding(dt, elapsed, input, camera, audio, onLanded) {
    this.windGroup.visible = false;

    if (this.landingPhase === 'descend') {
      this.landingTimer += dt;

      // Allow holding Climb (Space) to smoothly cancel landing and pull back up
      if (input.ascend && this.landingTimer > 0.25) {
        this.isLanding = false;
        this.vel.y = FLIGHT.ascendSpeed * 0.7;
        audio?.playTakeoff();
        return;
      }

      // Gentle steering while descending so you can aim your touchdown spot
      if (Math.abs(input.moveX) > 0.04) {
        this.yaw -= input.moveX * 1.25 * dt;
        this.camYaw -= input.moveX * 0.85 * dt;
      }

      const supportY = getSupportHeight(this.pos.x, this.pos.z, this.pos.y);
      const touchY = Math.max(WORLD.waterLevel + 0.25, supportY);
      const heightAbove = Math.max(0, this.pos.y - touchY);
      const flareHeight = FLIGHT.landingFlareHeight || 5.0;
      const flareFactor = THREE.MathUtils.clamp(heightAbove / flareHeight, 0, 1);

      // Slow smoothly forward & ease descent rate like a feather near touchdown
      const targetSpd = flareFactor * (FLIGHT.cruiseSpeed * 0.58);
      this.speed = THREE.MathUtils.lerp(this.speed, targetSpd, Math.min(1, dt * 3.8));
      const descentSpd = THREE.MathUtils.lerp(1.85, FLIGHT.landingDescentSpeed || 7.6, Math.sqrt(flareFactor));

      this.vel.x = Math.sin(this.yaw) * this.speed;
      this.vel.z = Math.cos(this.yaw) * this.speed;
      this.vel.y = THREE.MathUtils.lerp(this.vel.y, -descentSpd, Math.min(1, dt * 5.2));
      this.pos.addScaledVector(this.vel, dt);

      const newSupport = getSupportHeight(this.pos.x, this.pos.z, this.pos.y);
      const finalTouchY = Math.max(WORLD.waterLevel + 0.25, newSupport);

      // Wing-flare pose: nose lifts slightly to brake, roll levels out cleanly
      const flarePitch = -0.22 * (1 - flareFactor * 0.6);
      this.pitch = THREE.MathUtils.lerp(this.pitch, flarePitch, Math.min(1, dt * 5.5));
      this.roll = THREE.MathUtils.lerp(this.roll, 0, Math.min(1, dt * 7.0));

      const brakingFlap = heightAbove < flareHeight + 2.0;
      this.dragon.pos.copy(this.pos);
      this.dragon.yaw = this.yaw;
      this.dragon.record.pos = { x: Number(this.pos.x.toFixed(2)), z: Number(this.pos.z.toFixed(2)) };
      this.dragon.updateMountedFlight(dt, elapsed, {
        flapping: brakingFlap,
        boosting: false,
        pitch: this.pitch,
        roll: this.roll,
        speedRatio: this.speed / FLIGHT.boostSpeed
      });

      const seatPos = this.dragon.getSaddleWorldPosition();
      this.player.pos.copy(seatPos);
      this.player.yaw = this.yaw;
      this.player.group.position.copy(seatPos);
      this.player.group.rotation.order = 'YXZ';
      this.player.group.rotation.set(this.pitch * 0.5, this.yaw, this.roll * 0.5);

      if (brakingFlap) {
        this.wingSoundTimer -= dt;
        if (this.wingSoundTimer <= 0) {
          this.wingSoundTimer = 0.64;
          audio?.playWingFlap();
        }
      }
      audio?.setFlightWind(flareFactor * 0.35);

      // Ease camera distance gently toward walking distance during approach
      this.camDistance = THREE.MathUtils.lerp(this.camDistance, CAMERA.defaultDistance, Math.min(1, dt * 2.4));
      this._updateCamera(dt, camera, this.pos.x, this.pos.y + FLIGHT.camHeightOffset, this.pos.z, 56);

      // Soft touchdown transition into saddle hop-off
      if (this.pos.y <= finalTouchY + 0.18 || this.landingTimer > 7.5) {
        this.pos.y = finalTouchY;
        this.vel.set(0, 0, 0);
        this.speed = 0;
        this.landingPhase = 'settle';
        this.settleTimer = 0;

        this.hopStart.copy(this.dragon.getSaddleWorldPosition());
        const sideX = this.pos.x + Math.cos(this.yaw) * 1.75;
        const sideZ = this.pos.z - Math.sin(this.yaw) * 1.75;
        const safeY = Math.max(WORLD.waterLevel - 0.55, getSupportHeight(sideX, sideZ, finalTouchY + 1.5));
        this.hopEnd.set(sideX, safeY, sideZ);

        this.dragon.spawnReactionFx('#fff4c2');
        audio?.playLanding();
      }
      return;
    }

    // Phase 2: Dragon plants paws & folds wings while explorer hops smoothly off the saddle
    this.settleTimer += dt;
    const dur = 0.46;
    const t = Math.min(1, this.settleTimer / dur);
    const ease = t * t * (3 - 2 * t);
    const arcY = Math.sin(t * Math.PI) * 0.68;

    this.pitch = THREE.MathUtils.lerp(this.pitch, 0, Math.min(1, dt * 10));
    this.roll = THREE.MathUtils.lerp(this.roll, 0, Math.min(1, dt * 10));
    this.dragon.pos.copy(this.pos);
    this.dragon.yaw = this.yaw;
    this.dragon.updateMountedFlight(dt, elapsed, {
      flapping: false,
      boosting: false,
      settling: true,
      pitch: this.pitch,
      roll: this.roll,
      speedRatio: 0
    });

    this.player.pos.lerpVectors(this.hopStart, this.hopEnd, ease);
    this.player.pos.y += arcY;
    this.player.group.position.copy(this.player.pos);
    this.player.group.rotation.set(0, this.yaw, 0);

    this.camDistance = THREE.MathUtils.lerp(this.camDistance, CAMERA.defaultDistance, Math.min(1, dt * 6));
    this.camPitch = THREE.MathUtils.lerp(this.camPitch, Math.max(CAMERA.minPitch, this.camPitch), Math.min(1, dt * 6));
    this._updateCamera(dt, camera, this.player.pos.x, this.player.pos.y + CAMERA.targetHeightOffset, this.player.pos.z, 56);

    if (t >= 1) {
      this._finishGracefulDismount(audio, onLanded);
    }
  }

  _updateCamera(dt, camera, targetX, targetY, targetZ, targetFov = 58) {
    const dynamicDist = this.camDistance + (this.isBoosting ? 1.8 : 0);
    const horizDist = Math.cos(this.camPitch) * dynamicDist;
    const vertOffset = Math.sin(this.camPitch) * dynamicDist;

    let desiredX = targetX + Math.sin(this.camYaw) * horizDist;
    let desiredZ = targetZ + Math.cos(this.camYaw) * horizDist;
    let desiredY = targetY + vertOffset;

    for (let s = 1; s <= 4; s++) {
      const frac = s / 4;
      const sx = THREE.MathUtils.lerp(targetX, desiredX, frac);
      const sz = THREE.MathUtils.lerp(targetZ, desiredZ, frac);
      const minY = Math.max(WORLD.waterLevel + 0.8, getTerrainHeight(sx, sz) + CAMERA.terrainClearance + 0.35);
      const rayY = THREE.MathUtils.lerp(targetY, desiredY, frac);
      if (rayY < minY) desiredY += (minY - rayY) * 1.15;
    }

    const alpha = 1 - Math.exp(-8.5 * dt);
    this.camCurrentPos.x = THREE.MathUtils.lerp(this.camCurrentPos.x, desiredX, alpha);
    this.camCurrentPos.y = THREE.MathUtils.lerp(this.camCurrentPos.y, desiredY, alpha);
    this.camCurrentPos.z = THREE.MathUtils.lerp(this.camCurrentPos.z, desiredZ, alpha);

    const floorY = Math.max(
      WORLD.waterLevel + 0.75,
      getTerrainHeight(this.camCurrentPos.x, this.camCurrentPos.z) + CAMERA.terrainClearance + 0.25
    );
    if (this.camCurrentPos.y < floorY) this.camCurrentPos.y = floorY;

    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, Math.min(1, dt * 6));
      camera.updateProjectionMatrix();
    }

    camera.position.copy(this.camCurrentPos);
    camera.lookAt(targetX, targetY, targetZ);
  }

  getHudState() {
    if (!this.active || !this.dragon) return null;
    const groundY = Math.max(WORLD.waterLevel, getTerrainHeight(this.pos.x, this.pos.z));
    const mode = this.isLanding
      ? this.landingPhase === 'settle'
        ? 'Hopping Off...'
        : 'Landing...'
      : this.isBoosting
      ? 'Boosting'
      : this.isGliding
      ? 'Gliding'
      : 'Climbing';
    return {
      active: true,
      dragonName: this.dragon.record.name,
      altitude: Math.max(0, Math.round(this.pos.y - groundY)),
      stamina: Math.round(this.dragon.record.stamina),
      mode
    };
  }

  dispose() {
    this.scene.remove(this.group);
    this.group.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) obj.material.dispose();
    });
  }
}
