// @broodisle-phase4
import * as THREE from 'three';
import { EGG, WORLD } from '../config.js';
import { ELEMENTS } from '../data/dragons.js';
import { getPaletteForGenes } from '../data/genes.js';
import { getTerrainHeight } from '../world/terrain.js';

export function isWildEggLocation(loc) {
  return loc && loc !== 'carried' && loc !== 'nest' && loc !== 'raider_carried' && loc !== 'stolen';
}

export function getEggConditionMultiplier(egg, nest, nightFactor = 0) {
  const el = egg.element || 'fire';
  const kind = nest?.kind || 'warmth';
  if (nest?.id === 'nest_cave_starlight') {
    return { mul: el === 'shadow' || el === 'light' ? 2.0 : 1.5, label: 'Starlight Cavern 2x' };
  }
  if (nest?.id === 'nest_waterfall_grotto') {
    return { mul: el === 'water' || el === 'frost' ? 2.0 : 1.5, label: 'Tidewater Grotto 2x' };
  }
  if ((el === 'fire' || el === 'earth') && kind === 'warmth') return { mul: 1.45, label: 'Ideal Warmth' };
  if ((el === 'water' || el === 'frost') && kind === 'water') return { mul: 1.55, label: 'Ideal Pond Mist' };
  if (el === 'shadow' && (kind === 'moonlight' || nightFactor > 0.45)) return { mul: 1.6, label: 'Ideal Moonlight' };
  if ((el === 'light' || el === 'air') && kind === 'moonlight') return { mul: 1.45, label: 'Sanctuary Breeze' };
  return { mul: 1.0, label: 'Cozy Nest' };
}

export class EggEntity {
  constructor(record, shadowsEnabled) {
    this.record = record;
    this.group = new THREE.Group();
    this.wobbleTimer = 2.0;
    this.warmPulse = 0;
    this.hatchBurstTimer = 0;
    this.burstParticles = [];

    this._buildMesh(shadowsEnabled);
  }

  _buildMesh(shadowsEnabled) {
    const palette = getPaletteForGenes(this.record.genes);
    const elem = ELEMENTS[this.record.element] || ELEMENTS.fire;

    this.eggPivot = new THREE.Group();
    this.group.add(this.eggPivot);

    const eggGeo = new THREE.SphereGeometry(0.46, 14, 12);
    eggGeo.scale(0.86, 1.18, 0.86);
    const eggMat = new THREE.MeshStandardMaterial({
      color: palette.belly,
      roughness: 0.52,
      metalness: 0.05,
      flatShading: true
    });
    this.shellMesh = new THREE.Mesh(eggGeo, eggMat);
    this.shellMesh.position.y = 0.52;
    this.shellMesh.castShadow = shadowsEnabled;
    this.eggPivot.add(this.shellMesh);

    const bandMat = new THREE.MeshStandardMaterial({
      color: palette.primary,
      emissive: elem.emissive,
      emissiveIntensity: 0.24,
      roughness: 0.48,
      flatShading: true
    });
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.045, 6, 14), bandMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.46;
    this.eggPivot.add(band);

    const spotGeo = new THREE.IcosahedronGeometry(0.11, 0);
    for (const [sx, sy, sz] of [
      [0.24, 0.68, 0.2],
      [-0.25, 0.56, 0.2],
      [0.05, 0.86, -0.17],
      [-0.22, 0.72, -0.18],
      [0.24, 0.34, -0.18]
    ]) {
      const spot = new THREE.Mesh(spotGeo, bandMat);
      spot.position.set(sx, sy, sz);
      spot.scale.set(1.1, 0.85, 0.55);
      spot.lookAt(0, sy, 0);
      this.eggPivot.add(spot);
    }

    const crackMat = new THREE.MeshBasicMaterial({ color: elem.accent });
    this.cracks = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 0.025), crackMat);
      const a = (i / 4) * Math.PI * 2 + 0.4;
      seg.position.set(Math.cos(a) * 0.38, 0.56 + (i % 2) * 0.14, Math.sin(a) * 0.38);
      seg.rotation.y = -a + Math.PI / 2;
      seg.rotation.z = i % 2 === 0 ? 0.35 : -0.35;
      this.cracks.add(seg);
    }
    this.cracks.visible = false;
    this.eggPivot.add(this.cracks);

    const glowMat = new THREE.MeshBasicMaterial({
      color: elem.accent,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide
    });
    this.glowRing = new THREE.Mesh(new THREE.RingGeometry(0.54, 0.82, 16), glowMat);
    this.glowRing.rotation.x = -Math.PI / 2;
    this.glowRing.position.y = 0.08;
    this.group.add(this.glowRing);

    // Soft vertical wild-egg shimmer pillar (visible only while undiscovered in the wild)
    this.beaconMat = new THREE.MeshBasicMaterial({
      color: elem.accent,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.wildBeacon = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.88, 9.0, 9, 1, true), this.beaconMat);
    this.wildBeacon.position.y = 4.6;
    this.group.add(this.wildBeacon);

    this.motes = [];
    const moteGeo = new THREE.OctahedronGeometry(0.055, 0);
    const moteMat = new THREE.MeshBasicMaterial({ color: elem.accent, transparent: true, opacity: 0.8 });
    for (let i = 0; i < 7; i++) {
      const m = new THREE.Mesh(moteGeo, moteMat);
      m.userData = { angle: (i / 7) * Math.PI * 2, speed: 0.85 + (i % 3) * 0.25, phase: i * 0.7 };
      this.group.add(m);
      this.motes.push(m);
    }

    const burstGeo = new THREE.OctahedronGeometry(0.11, 0);
    const burstColors = ['#ffd166', '#ff8b60', '#fff4cc', '#9be7f2', '#f7a8b8'];
    for (let i = 0; i < 18; i++) {
      const p = new THREE.Mesh(burstGeo, new THREE.MeshBasicMaterial({ color: burstColors[i % burstColors.length] }));
      p.visible = false;
      p.userData = { vel: new THREE.Vector3() };
      this.group.add(p);
      this.burstParticles.push(p);
    }
  }

  syncVisibilityAndPosition(getNestWorldPos) {
    if (this.record.hatched || this.record.location === 'raider_carried' || this.record.location === 'stolen') {
      this.eggPivot.visible = false;
      this.glowRing.visible = false;
      this.wildBeacon.visible = false;
      for (const m of this.motes) m.visible = false;
      return;
    }

    const isWild = isWildEggLocation(this.record.location);
    this.eggPivot.visible = true;
    this.glowRing.visible = this.record.location !== 'carried';
    // Village provides meadow/pond beacons; cave egg sits under the Inner Starlight Sanctuary halo rings
    this.wildBeacon.visible = isWild && !['meadow', 'pond', 'cave'].includes(this.record.location);
    for (const m of this.motes) m.visible = true;

    if (this.record.location === 'meadow') {
      const y = getTerrainHeight(WORLD.eggSpawnPosition.x, WORLD.eggSpawnPosition.z);
      this.group.position.set(WORLD.eggSpawnPosition.x, y + 0.08, WORLD.eggSpawnPosition.z);
    } else if (this.record.location === 'pond') {
      const y = getTerrainHeight(WORLD.pondEggSpawnPosition.x, WORLD.pondEggSpawnPosition.z);
      this.group.position.set(WORLD.pondEggSpawnPosition.x, y + 0.08, WORLD.pondEggSpawnPosition.z);
    } else if (this.record.location === 'nest' && getNestWorldPos) {
      const pos = getNestWorldPos(this.record.nestId || 'nest_hearth');
      if (pos) this.group.position.copy(pos);
    } else if (isWild && this.record.spawnPos) {
      const sp = this.record.spawnPos;
      const y = typeof sp.y === 'number' ? sp.y : getTerrainHeight(sp.x, sp.z) + 0.1;
      this.group.position.set(sp.x, y, sp.z);
    }
  }

  triggerWarmBoost(amount = EGG.emberBonusProgress) {
    if (this.record.hatched || this.record.location !== 'nest') return;
    this.record.progress = Math.min(1, this.record.progress + amount);
    this.warmPulse = 0.65;
  }

  triggerHatchBurst() {
    this.hatchBurstTimer = 1.4;
    this.eggPivot.visible = false;
    this.glowRing.visible = false;
    this.wildBeacon.visible = false;
    for (const m of this.motes) m.visible = false;

    for (const p of this.burstParticles) {
      p.visible = true;
      p.position.set(0, 0.55, 0);
      const a = Math.random() * Math.PI * 2;
      const spd = 2.0 + Math.random() * 3.0;
      p.userData.vel.set(Math.cos(a) * spd, 3.2 + Math.random() * 2.8, Math.sin(a) * spd);
    }
  }

  getWorldPosition(out = new THREE.Vector3()) {
    return out.copy(this.group.position);
  }

  update(dt, elapsed, player, nests, getNestWorldPos, nightFactor, audio, onHatchReady, nestSpeedMul = 1) {
    if (this.record.location === 'breeding_nest' || this.record.location === 'egg_tree') {
      this.group.visible = false;
      return;
    }
    if (this.hatchBurstTimer > 0) {
      this.hatchBurstTimer = Math.max(0, this.hatchBurstTimer - dt);
      for (const p of this.burstParticles) {
        p.userData.vel.y -= 8.5 * dt;
        p.position.addScaledVector(p.userData.vel, dt);
        p.rotation.x += dt * 5;
        p.rotation.y += dt * 4;
        p.scale.setScalar(Math.max(0.01, this.hatchBurstTimer / 1.4));
        if (this.hatchBurstTimer <= 0) p.visible = false;
      }
    }

    if (this.record.hatched || this.record.location === 'raider_carried' || this.record.location === 'stolen') return;

    this.cracks.visible = this.record.progress >= 0.65;
    if (this.wildBeacon.visible) {
      this.wildBeacon.rotation.y = elapsed * 0.4;
      this.beaconMat.opacity = 0.13 + Math.sin(elapsed * 2.1) * 0.05;
    }

    if (this.record.location === 'carried') {
      const carryPos = player.getCarryWorldPosition();
      this.group.position.set(carryPos.x, carryPos.y - 0.44, carryPos.z);
      this.group.rotation.y = player.yaw;
      this.eggPivot.rotation.set(0, 0, Math.sin(elapsed * 4) * 0.04);
      this.glowRing.visible = false;
      this.wildBeacon.visible = false;
    } else if (this.record.location === 'nest') {
      const nestPos = getNestWorldPos(this.record.nestId || 'nest_hearth');
      if (nestPos) this.group.position.copy(nestPos);
      this.glowRing.visible = true;
      this.wildBeacon.visible = false;

      const nestObj = nests.find((n) => n.id === (this.record.nestId || 'nest_hearth'));
      const cond = getEggConditionMultiplier(this.record, nestObj, nightFactor);
      const distToPlayer = this.group.position.distanceTo(player.pos);
      const nearBonus = distToPlayer < 4.8 ? EGG.warmBoostMultiplier : 1.0;

      this.record.progress = Math.min(
        1,
        this.record.progress + (dt / EGG.hatchDurationSeconds) * nearBonus * cond.mul * nestSpeedMul
      );

      const excitement = 0.25 + this.record.progress * 1.45;
      this.wobbleTimer -= dt * excitement;
      if (this.wobbleTimer <= 0) {
        this.wobbleTimer = 1.6 - this.record.progress * 0.9;
        this.warmPulse = Math.max(this.warmPulse, 0.38);
        if (distToPlayer < 12) audio?.playEggWobble();
      }

      if (this.record.progress >= 1 && onHatchReady) onHatchReady(this.record);
    } else {
      this.glowRing.visible = true;
    }

    if (this.warmPulse > 0) {
      this.warmPulse = Math.max(0, this.warmPulse - dt);
      this.eggPivot.rotation.z = Math.sin(elapsed * 26) * 0.22 * this.warmPulse;
      const bounce = 1 + Math.sin(this.warmPulse * Math.PI) * 0.14;
      this.eggPivot.scale.set(bounce, 1 / Math.sqrt(bounce), bounce);
    } else {
      this.eggPivot.rotation.z = Math.sin(elapsed * 2.1) * 0.04;
      this.eggPivot.scale.setScalar(1);
    }

    this.glowRing.scale.setScalar(0.95 + Math.sin(elapsed * 2.6) * 0.1);

    for (const m of this.motes) {
      const u = m.userData;
      const t = (elapsed * 0.45 * u.speed + u.phase) % 1;
      const r = 0.55 + (1 - t) * 0.24;
      m.position.set(
        Math.cos(elapsed * u.speed + u.angle) * r,
        0.2 + t * 1.3,
        Math.sin(elapsed * u.speed + u.angle) * r
      );
      m.scale.setScalar(Math.sin(t * Math.PI) * 0.9 + 0.05);
    }
  }
}
