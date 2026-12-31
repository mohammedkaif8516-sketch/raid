import * as THREE from 'three';
import { EGG, WORLD } from '../config.js';
import { ELEMENTS } from '../data/dragons.js';
import { getPaletteForGenes } from '../data/genes.js';
import { getTerrainHeight } from '../world/terrain.js';

export class EggEntity {
  constructor(record, shadowsEnabled) {
    this.record = record;
    this.group = new THREE.Group();
    this.wobbleTimer = 2.0;
    this.warmPulse = 0;
    this.hatchBurstTimer = 0;
    this.burstParticles = [];

    this._buildMesh(shadowsEnabled);
    this.syncVisibilityAndPosition();
  }

  _buildMesh(shadowsEnabled) {
    const palette = getPaletteForGenes(this.record.genes);
    const elem = ELEMENTS[this.record.element] || ELEMENTS.fire;

    this.eggPivot = new THREE.Group();
    this.group.add(this.eggPivot);

    // Stylized rounded dragon egg
    const eggGeo = new THREE.SphereGeometry(0.46, 12, 10);
    eggGeo.scale(0.86, 1.18, 0.86);
    const eggMat = new THREE.MeshStandardMaterial({
      color: palette.belly,
      roughness: 0.55,
      metalness: 0.05,
      flatShading: true
    });
    this.shellMesh = new THREE.Mesh(eggGeo, eggMat);
    this.shellMesh.position.y = 0.52;
    this.shellMesh.castShadow = shadowsEnabled;
    this.eggPivot.add(this.shellMesh);

    // Warm elemental spots around shell
    const spotGeo = new THREE.IcosahedronGeometry(0.12, 0);
    const spotMat = new THREE.MeshStandardMaterial({
      color: palette.primary,
      emissive: elem.emissive,
      emissiveIntensity: 0.28,
      roughness: 0.5,
      flatShading: true
    });

    const spotCoords = [
      [0.24, 0.62, 0.22],
      [-0.25, 0.48, 0.2],
      [0.05, 0.84, -0.18],
      [-0.22, 0.7, -0.18],
      [0.25, 0.36, -0.18]
    ];
    for (const [sx, sy, sz] of spotCoords) {
      const spot = new THREE.Mesh(spotGeo, spotMat);
      spot.position.set(sx, sy, sz);
      spot.scale.set(1.1, 0.9, 0.6);
      spot.lookAt(0, sy, 0);
      this.eggPivot.add(spot);
    }

    // Soft glowing warm aura ring
    const glowMat = new THREE.MeshBasicMaterial({
      color: elem.accent,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide
    });
    this.glowRing = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.82, 16), glowMat);
    this.glowRing.rotation.x = -Math.PI / 2;
    this.glowRing.position.y = 0.08;
    this.group.add(this.glowRing);

    // Rising warm motes
    this.motes = [];
    const moteGeo = new THREE.OctahedronGeometry(0.06, 0);
    const moteMat = new THREE.MeshBasicMaterial({ color: elem.accent, transparent: true, opacity: 0.85 });
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(moteGeo, moteMat);
      m.userData = { angle: (i / 8) * Math.PI * 2, speed: 0.9 + (i % 3) * 0.25, phase: i * 0.7 };
      this.group.add(m);
      this.motes.push(m);
    }

    // Hatch celebration confetti particles (hidden until hatch)
    const burstGeo = new THREE.OctahedronGeometry(0.11, 0);
    const burstColors = ['#ffd166', '#ff8b60', '#fff4cc', '#9be7f2', '#f7a8b8'];
    for (let i = 0; i < 18; i++) {
      const p = new THREE.Mesh(
        burstGeo,
        new THREE.MeshBasicMaterial({ color: burstColors[i % burstColors.length] })
      );
      p.visible = false;
      p.userData = { vel: new THREE.Vector3() };
      this.group.add(p);
      this.burstParticles.push(p);
    }
  }

  syncVisibilityAndPosition(nestWorldPos) {
    if (this.record.hatched) {
      this.eggPivot.visible = false;
      this.glowRing.visible = false;
      for (const m of this.motes) m.visible = false;
      return;
    }

    this.eggPivot.visible = true;
    this.glowRing.visible = this.record.location !== 'carried';
    for (const m of this.motes) m.visible = true;

    if (this.record.location === 'meadow') {
      const y = getTerrainHeight(WORLD.eggSpawnPosition.x, WORLD.eggSpawnPosition.z);
      this.group.position.set(WORLD.eggSpawnPosition.x, y + 0.08, WORLD.eggSpawnPosition.z);
    } else if (this.record.location === 'nest' && nestWorldPos) {
      this.group.position.copy(nestWorldPos);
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

  update(dt, elapsed, player, nestWorldPos, audio, onHatchReady) {
    // Animate hatch celebration burst even after shell disappears
    if (this.hatchBurstTimer > 0) {
      this.hatchBurstTimer = Math.max(0, this.hatchBurstTimer - dt);
      for (const p of this.burstParticles) {
        p.userData.vel.y -= 8.5 * dt;
        p.position.addScaledVector(p.userData.vel, dt);
        p.rotation.x += dt * 5;
        p.rotation.y += dt * 4;
        const s = Math.max(0.01, this.hatchBurstTimer / 1.4);
        p.scale.setScalar(s);
        if (this.hatchBurstTimer <= 0) p.visible = false;
      }
    }

    if (this.record.hatched) return;

    if (this.record.location === 'carried') {
      const carryPos = player.getCarryWorldPosition();
      this.group.position.set(carryPos.x, carryPos.y - 0.44, carryPos.z);
      this.group.rotation.y = player.yaw;
      this.eggPivot.rotation.set(0, 0, Math.sin(elapsed * 4) * 0.04);
      this.glowRing.visible = false;
    } else if (this.record.location === 'nest') {
      if (nestWorldPos) this.group.position.copy(nestWorldPos);
      this.glowRing.visible = true;

      // Advance warming progress smoothly; player standing close gives extra warmth!
      const distToPlayer = this.group.position.distanceTo(player.pos);
      const nearBonus = distToPlayer < 4.8 ? EGG.warmBoostMultiplier : 1.0;
      this.record.progress = Math.min(
        1,
        this.record.progress + (dt / EGG.hatchDurationSeconds) * nearBonus
      );

      // Exciting wobble intensifies as hatch approaches
      const excitement = 0.25 + this.record.progress * 1.45;
      this.wobbleTimer -= dt * excitement;
      if (this.wobbleTimer <= 0) {
        this.wobbleTimer = 1.6 - this.record.progress * 0.9;
        this.warmPulse = Math.max(this.warmPulse, 0.38);
        if (distToPlayer < 12) audio?.playEggWobble();
      }

      if (this.record.progress >= 1 && onHatchReady) {
        onHatchReady(this.record);
      }
    } else {
      // Waiting in meadow glade
      this.glowRing.visible = true;
    }

    // Wobble & warm pulse animation
    if (this.warmPulse > 0) {
      this.warmPulse = Math.max(0, this.warmPulse - dt);
      const wobble = Math.sin(elapsed * 26) * 0.22 * this.warmPulse;
      this.eggPivot.rotation.z = wobble;
      const bounce = 1 + Math.sin(this.warmPulse * Math.PI) * 0.14;
      this.eggPivot.scale.set(bounce, 1 / Math.sqrt(bounce), bounce);
    } else {
      this.eggPivot.rotation.z = Math.sin(elapsed * 2.1) * 0.04;
      this.eggPivot.scale.setScalar(1);
    }

    this.glowRing.scale.setScalar(0.95 + Math.sin(elapsed * 2.6) * 0.1);

    // Floating warm motes
    for (const m of this.motes) {
      const u = m.userData;
      const t = (elapsed * 0.45 * u.speed + u.phase) % 1;
      const r = 0.55 + (1 - t) * 0.25;
      m.position.set(
        Math.cos(elapsed * u.speed + u.angle) * r,
        0.2 + t * 1.35,
        Math.sin(elapsed * u.speed + u.angle) * r
      );
      m.scale.setScalar(Math.sin(t * Math.PI) * 0.95 + 0.05);
    }
  }
}
