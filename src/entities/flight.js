import * as THREE from 'three';
import { CAMERA, FLIGHT, WORLD } from '../config.js';
import { getTerrainHeight } from '../world/terrain.js';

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

    // Aerial orbit camera
    this.camYaw = 0;
    this.camPitch = 0.24;
    this.camDistance = FLIGHT.camDistance;
    this.camCurrentPos = new THREE.Vector3();

    // Wind streaks & Golden Sky Rings
    this.group = new THREE.Group();
    this.scene.add(this.group);
    this.windStreaks = [];
    this.skyRings = [];
    this._buildWindStreaks();
    this._buildSkyRings();
  }

  _buildWindStreaks() {
    const geo = new THREE.BoxGeometry(0.05, 0.05, 2.2);
    const mat = new THREE.MeshBasicMaterial({
      color: '#fff8e1',
      transparent: true,
      opacity: 0.42
    });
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
      { x: 0, y: 12.5, z: -18, ry: 0.2 },
      { x: -20, y: 15.0, z: -6, ry: 1.1 },
      { x: -16, y: 11.5, z: 16, ry: -0.6 },
      { x: 14, y: 14.0, z: 18, ry: 0.8 },
      { x: 24, y: 16.5, z: -8, ry: -1.2 },
      { x: 10, y: 19.5, z: -26, ry: 0.4 }
    ];

    const torusGeo = new THREE.TorusGeometry(2.85, 0.17, 8, 22);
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
      rGroup.add(torus);

      const gem = new THREE.Mesh(
        gemGeo,
        new THREE.MeshBasicMaterial({ color: '#fff8d6' })
      );
      gem.position.y = 2.85;
      rGroup.add(gem);

      rGroup.userData = {
        id: `sky_ring_${idx}`,
        baseY: rc.y,
        phase: idx * 1.1,
        cooldown: 0,
        torus,
        mat
      };
      this.group.add(rGroup);
      this.skyRings.push(rGroup);
    });
  }

  mount(player, dragon, camera, audio) {
    if (this.active) return false;
    this.active = true;
    this.player = player;
    this.dragon = dragon;

    this.dragon.setMounted(true);
    this.player.setMountedPose(true);

    this.pos.copy(this.dragon.pos);
    this.pos.y = Math.max(this.pos.y + 0.65, getTerrainHeight(this.pos.x, this.pos.z) + 0.8);
    this.yaw = this.dragon.yaw;
    this.pitch = 0.18;
    this.roll = 0;
    this.speed = FLIGHT.cruiseSpeed * 0.85;
    this.vel.set(Math.sin(this.yaw) * this.speed, FLIGHT.takeoffImpulse, Math.cos(this.yaw) * this.speed);

    this.camYaw = this.yaw + Math.PI;
    this.camPitch = 0.26;
    this.camDistance = FLIGHT.camDistance;
    this.camCurrentPos.copy(camera.position);

    this.windGroup.visible = true;
    audio?.playTakeoff();
    return true;
  }

  dismount(audio) {
    if (!this.active) return false;

    const landX = this.pos.x;
    const landZ = this.pos.z;
    const groundY = Math.max(WORLD.waterLevel + 0.2, getTerrainHeight(landX, landZ));

    // Place dragon gently onto ground
    this.dragon.pos.set(landX, groundY, landZ);
    this.dragon.yaw = this.yaw;
    this.dragon.setMounted(false);

    // Step player safely beside the dragon
    const sideX = landX + Math.cos(this.yaw) * 1.65;
    const sideZ = landZ - Math.sin(this.yaw) * 1.65;
    const safeY = Math.max(WORLD.waterLevel + 0.15, getTerrainHeight(sideX, sideZ));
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
    this.dragon = null;
    this.player = null;
    this.windGroup.visible = false;
    audio?.setFlightWind(0);
    audio?.playLanding();
    return true;
  }

  updateRingsOnly(dt, elapsed) {
    for (const r of this.skyRings) {
      const u = r.userData;
      r.position.y = u.baseY + Math.sin(elapsed * 1.4 + u.phase) * 0.45;
      u.torus.rotation.z = elapsed * 0.45;
      if (u.cooldown > 0) {
        u.cooldown = Math.max(0, u.cooldown - dt);
        const s = 0.65 + (1 - u.cooldown / 12) * 0.35;
        r.scale.setScalar(s);
        u.mat.emissiveIntensity = 0.18;
      } else {
        r.scale.setScalar(1);
        u.mat.emissiveIntensity = 0.55 + Math.sin(elapsed * 3 + u.phase) * 0.15;
      }
    }
  }

  update(dt, elapsed, input, camera, audio, onRingCollected) {
    this.updateRingsOnly(dt, elapsed);
    if (!this.active || !this.dragon || !this.player) return;

    const record = this.dragon.record;

    // Orbit camera look & zoom
    this.camYaw -= input.lookDeltaX;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + input.lookDeltaY, -0.22, 0.95);
    this.camDistance = THREE.MathUtils.clamp(
      this.camDistance + input.zoomDelta,
      FLIGHT.minCamDistance,
      FLIGHT.maxCamDistance
    );

    // Steering & yaw control (WASD/Joystick steers smoothly relative to camera)
    const steerInputX = input.moveX;
    const throttleInput = -input.moveZ; // W / Up = +1 forward, S / Down = -1 slow/hover
    const wantsAscend = input.ascend;
    const wantsDescend = input.descend;
    const wantsBoost = input.boost && record.stamina > 8;

    this.isBoosting = wantsBoost;

    // Turn dragon smoothly with horizontal input and subtly align camera behind when turning
    if (Math.abs(steerInputX) > 0.04) {
      const turnRate = wantsBoost ? 2.05 : 1.75;
      this.yaw -= steerInputX * turnRate * dt;
      this.camYaw -= steerInputX * turnRate * 0.72 * dt;
    }

    // Target forward speed
    let targetSpeed = FLIGHT.cruiseSpeed;
    if (wantsBoost) {
      targetSpeed = FLIGHT.boostSpeed;
    } else if (throttleInput > 0.15) {
      targetSpeed = FLIGHT.cruiseSpeed * (1 + throttleInput * 0.28);
    } else if (throttleInput < -0.15) {
      targetSpeed = FLIGHT.minSpeed;
    }
    this.speed = THREE.MathUtils.lerp(this.speed, targetSpeed, Math.min(1, dt * 4.5));

    // Vertical climb / glide / descend physics
    let targetVy = -FLIGHT.glideSinkSpeed;
    if (wantsAscend && record.stamina > 4) {
      targetVy = FLIGHT.ascendSpeed;
      this.isGliding = false;
    } else if (wantsDescend) {
      targetVy = -FLIGHT.descendSpeed;
      this.isGliding = true;
    } else {
      // Gentle level-glide when flying forward fast, slight sink when slow
      targetVy = this.speed >= FLIGHT.cruiseSpeed * 0.9 ? -FLIGHT.glideSinkSpeed * 0.35 : -FLIGHT.glideSinkSpeed;
      this.isGliding = true;
    }

    // Stamina management: boost & hard climb use stamina; gliding smoothly regenerates it
    if (wantsBoost) {
      record.stamina = Math.max(0, record.stamina - FLIGHT.staminaDrainPerSec * dt);
    } else if (wantsAscend) {
      record.stamina = Math.max(0, record.stamina - FLIGHT.climbStaminaDrain * dt);
    } else {
      record.stamina = Math.min(100, record.stamina + FLIGHT.staminaRegenPerSec * dt);
    }

    this.vel.x = Math.sin(this.yaw) * this.speed;
    this.vel.z = Math.cos(this.yaw) * this.speed;
    this.vel.y = THREE.MathUtils.lerp(this.vel.y, targetVy, Math.min(1, dt * 5.2));

    this.pos.addScaledVector(this.vel, dt);

    // Keep within scenic island airspace boundary with soft gentle turnback
    const maxR = WORLD.islandRadius + 14;
    const radial = Math.hypot(this.pos.x, this.pos.z);
    if (radial > maxR) {
      const pull = maxR / radial;
      this.pos.x *= pull;
      this.pos.z *= pull;
    }

    // Terrain & water floor clearance + ceiling
    const groundY = getTerrainHeight(this.pos.x, this.pos.z);
    const minAltitude = Math.max(WORLD.waterLevel + FLIGHT.minWaterClearance, groundY + 0.55);
    const maxAltitude = FLIGHT.maxAltitude;

    if (this.pos.y < minAltitude) {
      this.pos.y = minAltitude;
      if (this.vel.y < 0) this.vel.y = 0;
    } else if (this.pos.y > maxAltitude) {
      this.pos.y = maxAltitude;
      if (this.vel.y > 0) this.vel.y = 0;
    }

    // Smooth visual banking roll & pitch
    const targetRoll = THREE.MathUtils.clamp(-steerInputX * 0.48, -0.52, 0.52);
    const targetPitch = THREE.MathUtils.clamp(-this.vel.y * 0.048, -0.38, 0.38);
    this.roll = THREE.MathUtils.lerp(this.roll, targetRoll, Math.min(1, dt * 6.5));
    this.pitch = THREE.MathUtils.lerp(this.pitch, targetPitch, Math.min(1, dt * 6.5));

    // Update dragon rig in flight pose
    const flapping = wantsAscend || wantsBoost || this.pos.y - groundY < 2.2;
    this.dragon.pos.copy(this.pos);
    this.dragon.yaw = this.yaw;
    this.dragon.record.pos = {
      x: Number(this.pos.x.toFixed(2)),
      z: Number(this.pos.z.toFixed(2))
    };
    this.dragon.updateMountedFlight(dt, elapsed, {
      flapping,
      boosting: wantsBoost,
      pitch: this.pitch,
      roll: this.roll,
      speedRatio: this.speed / FLIGHT.boostSpeed
    });

    // Position seated explorer neatly on the dragon's saddle anchor
    const seatPos = this.dragon.getSaddleWorldPosition();
    this.player.pos.copy(seatPos);
    this.player.yaw = this.yaw;
    this.player.group.position.copy(seatPos);
    this.player.group.rotation.order = 'YXZ';
    this.player.group.rotation.set(this.pitch * 0.55, this.yaw, this.roll * 0.65);

    // Wingbeat & soaring wind SFX
    if (flapping) {
      this.wingSoundTimer -= dt * (wantsBoost ? 1.55 : 1.0);
      if (this.wingSoundTimer <= 0) {
        this.wingSoundTimer = 0.58;
        audio?.playWingFlap();
      }
    }
    const windStrength = THREE.MathUtils.clamp((this.speed - FLIGHT.minSpeed) / (FLIGHT.boostSpeed - FLIGHT.minSpeed), 0, 1);
    audio?.setFlightWind(windStrength);

    // Animate subtle wind streaks around soaring dragon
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

    // Check Golden Sky Ring fly-throughs
    for (const r of this.skyRings) {
      const u = r.userData;
      if (u.cooldown > 0) continue;
      if (this.pos.distanceTo(r.position) < 3.45) {
        u.cooldown = 12;
        record.stamina = 100;
        record.mood = Math.min(100, record.mood + 8);
        record.xp += 15;
        this.dragon.spawnReactionFx('#ffe066');
        audio?.playSkyRing();
        onRingCollected?.();
      }
    }

    // Update terrain-safe aerial camera
    this._updateCamera(dt, camera);
  }

  _updateCamera(dt, camera) {
    const targetX = this.pos.x;
    const targetY = this.pos.y + FLIGHT.camHeightOffset;
    const targetZ = this.pos.z;

    const dynamicDist = this.camDistance + (this.isBoosting ? 1.8 : 0);
    const horizDist = Math.cos(this.camPitch) * dynamicDist;
    const vertOffset = Math.sin(this.camPitch) * dynamicDist;

    let desiredX = targetX + Math.sin(this.camYaw) * horizDist;
    let desiredZ = targetZ + Math.cos(this.camYaw) * horizDist;
    let desiredY = targetY + vertOffset;

    // Anti-clip ray samples against island hills and ocean surface
    for (let s = 1; s <= 4; s++) {
      const frac = s / 4;
      const sx = THREE.MathUtils.lerp(targetX, desiredX, frac);
      const sz = THREE.MathUtils.lerp(targetZ, desiredZ, frac);
      const minY = Math.max(WORLD.waterLevel + 0.8, getTerrainHeight(sx, sz) + CAMERA.terrainClearance + 0.35);
      const rayY = THREE.MathUtils.lerp(targetY, desiredY, frac);
      if (rayY < minY) {
        desiredY += (minY - rayY) * 1.15;
      }
    }

    const alpha = 1 - Math.exp(-8.5 * dt);
    this.camCurrentPos.x = THREE.MathUtils.lerp(this.camCurrentPos.x, desiredX, alpha);
    this.camCurrentPos.y = THREE.MathUtils.lerp(this.camCurrentPos.y, desiredY, alpha);
    this.camCurrentPos.z = THREE.MathUtils.lerp(this.camCurrentPos.z, desiredZ, alpha);

    const floorY = Math.max(
      WORLD.waterLevel + 0.75,
      getTerrainHeight(this.camCurrentPos.x, this.camCurrentPos.z) + CAMERA.terrainClearance + 0.25
    );
    if (this.camCurrentPos.y < floorY) {
      this.camCurrentPos.y = floorY;
    }

    // Gentle FOV widen on boost for exhilarating flight feel
    const targetFov = this.isBoosting ? 64 : 58;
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
    return {
      active: true,
      dragonName: this.dragon.record.name,
      altitude: Math.max(0, Math.round(this.pos.y - groundY)),
      stamina: Math.round(this.dragon.record.stamina),
      mode: this.isBoosting ? 'Boosting' : this.isGliding ? 'Gliding' : 'Climbing'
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
