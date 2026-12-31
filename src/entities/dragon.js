import * as THREE from 'three';
import { DRAGON, WORLD } from '../config.js';
import { ELEMENTS, getGrowthStage, TEMPERAMENTS } from '../data/dragons.js';
import { getPaletteForGenes, HORN_STYLES, SIZE_GENES, WING_STYLES } from '../data/genes.js';
import { getTerrainHeight } from '../world/terrain.js';

export class DragonEntity {
  constructor(record, shadowsEnabled) {
    this.record = record;
    this.shadowsEnabled = shadowsEnabled;
    this.group = new THREE.Group();

    const startX = record.pos?.x ?? WORLD.nestPosition.x;
    const startZ = record.pos?.z ?? WORLD.nestPosition.z + 1.2;
    this.pos = new THREE.Vector3(startX, getTerrainHeight(startX, startZ), startZ);
    this.yaw = 0;

    // Animation & behavior state
    this.animState = 'idle'; // 'idle' | 'walk' | 'eat' | 'play' | 'pet' | 'sleep'
    this.actionTimer = 0;
    this.walkPhase = 0;
    this.blinkTimer = 2.4;
    this.currentStageId = null;

    // Floating reaction hearts / sparkles
    this.fxParticles = [];

    this._buildRig();
    this._buildFxParticles();
    this.group.position.copy(this.pos);
  }

  _buildRig() {
    if (this.rig) {
      this.group.remove(this.rig);
    }

    const stage = getGrowthStage(this.record.xp);
    this.currentStageId = stage.id;

    const genes = this.record.genes;
    const palette = getPaletteForGenes(genes);
    const elem = ELEMENTS[this.record.element] || ELEMENTS.fire;
    const wingSpec = WING_STYLES[genes.wingStyle] || WING_STYLES.rounded;
    const hornSpec = HORN_STYLES[genes.hornStyle] || HORN_STYLES.nub;
    const sizeSpec = SIZE_GENES[genes.sizeId] || SIZE_GENES.standard;

    const matPrimary = new THREE.MeshStandardMaterial({
      color: palette.primary,
      roughness: 0.72,
      metalness: 0.04,
      flatShading: true
    });
    const matBelly = new THREE.MeshStandardMaterial({
      color: palette.belly,
      roughness: 0.82,
      flatShading: true
    });
    const matWing = new THREE.MeshStandardMaterial({
      color: genes.mutation === 'iridescent_wings' ? elem.accent : palette.wing,
      emissive: genes.mutation === 'iridescent_wings' ? elem.emissive : '#000000',
      emissiveIntensity: genes.mutation === 'iridescent_wings' ? 0.25 : 0,
      roughness: 0.6,
      side: THREE.DoubleSide,
      flatShading: true
    });
    const matAccent = new THREE.MeshStandardMaterial({
      color: genes.mutation === 'golden_crest' ? '#ffd166' : palette.accent,
      roughness: 0.55,
      flatShading: true
    });
    const matEye = new THREE.MeshStandardMaterial({ color: palette.eye, roughness: 0.2 });
    const matWhite = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.2 });

    this.rig = new THREE.Group();
    const totalScale = stage.scale * sizeSpec.scaleMul;
    this.rig.scale.setScalar(totalScale);
    this.group.add(this.rig);

    this.bodyPivot = new THREE.Group();
    this.bodyPivot.position.y = 0.68;
    this.rig.add(this.bodyPivot);

    // Chubby rounded storybook torso
    const torso = new THREE.Mesh(new THREE.IcosahedronGeometry(0.58, 1), matPrimary);
    torso.scale.set(0.92, 0.86, 1.28);
    torso.castShadow = this.shadowsEnabled;
    this.bodyPivot.add(torso);

    // Soft rounded belly plate
    const belly = new THREE.Mesh(new THREE.IcosahedronGeometry(0.46, 1), matBelly);
    belly.position.set(0, -0.14, 0.08);
    belly.scale.set(0.86, 0.72, 1.15);
    this.bodyPivot.add(belly);

    // Cute dorsal spine pips
    for (let i = 0; i < 3; i++) {
      const ridge = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.19, 5), matAccent);
      ridge.position.set(0, 0.48 - i * 0.05, 0.24 - i * 0.34);
      ridge.rotation.x = -0.3;
      this.bodyPivot.add(ridge);
    }

    // Neck + Head Group (scaled larger for cute hatchling proportions)
    this.headPivot = new THREE.Group();
    this.headPivot.position.set(0, 0.32, 0.62);
    this.headPivot.scale.setScalar(stage.headScale);
    this.bodyPivot.add(this.headPivot);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 0.42, 7), matPrimary);
    neck.position.set(0, 0.06, 0.02);
    neck.rotation.x = 0.38;
    this.headPivot.add(neck);

    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38, 1), matPrimary);
    head.position.set(0, 0.28, 0.22);
    head.scale.set(1.04, 0.92, 1.08);
    head.castShadow = this.shadowsEnabled;
    this.headPivot.add(head);

    // Friendly rounded snout
    const snout = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 1), matPrimary);
    snout.position.set(0, 0.21, 0.54);
    snout.scale.set(1.05, 0.74, 0.98);
    this.headPivot.add(snout);

    const jaw = new THREE.Mesh(new THREE.IcosahedronGeometry(0.19, 1), matBelly);
    jaw.position.set(0, 0.11, 0.46);
    jaw.scale.set(0.95, 0.52, 0.92);
    this.headPivot.add(jaw);

    // Expressive big eyes with tiny highlight catchlights
    this.eyes = [];
    for (const side of [-1, 1]) {
      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(side * 0.22, 0.34, 0.46);

      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.088, 8, 6), matEye);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 5), matWhite);
      glint.position.set(side * 0.025, 0.032, 0.065);
      eyeGroup.add(iris, glint);
      this.headPivot.add(eyeGroup);
      this.eyes.push(eyeGroup);
    }

    // Gene-driven horns
    for (const side of [-1, 1]) {
      const hornGroup = new THREE.Group();
      hornGroup.position.set(side * 0.18, 0.54, 0.1);
      hornGroup.rotation.set(-0.55, 0, -side * 0.32);

      const hMain = new THREE.Mesh(
        new THREE.ConeGeometry(0.07, hornSpec.length, 6),
        matAccent
      );
      hMain.position.y = hornSpec.length * 0.5;
      hornGroup.add(hMain);

      if (genes.hornStyle === 'antler') {
        const branch = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.24, 5), matAccent);
        branch.position.set(side * 0.08, hornSpec.length * 0.55, 0);
        branch.rotation.z = -side * 0.7;
        hornGroup.add(branch);
      } else if (genes.hornStyle === 'curved') {
        hornGroup.rotation.x = -0.95;
      } else if (genes.hornStyle === 'crown') {
        const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), matAccent);
        crest.position.set(-side * 0.12, 0.12, 0.04);
        hornGroup.add(crest);
      }
      this.headPivot.add(hornGroup);
    }

    // Gene-driven wings (left & right shoulder pivots)
    this.leftWingPivot = new THREE.Group();
    this.leftWingPivot.position.set(-0.4, 0.28, 0.08);
    this.rightWingPivot = new THREE.Group();
    this.rightWingPivot.position.set(0.4, 0.28, 0.08);

    const buildWingMesh = (side) => {
      const wGroup = new THREE.Group();
      const span = 0.92 * wingSpec.spanMul * stage.wingScale;

      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, span * 0.85, 5), matPrimary);
      arm.rotation.z = side * Math.PI * 0.5;
      arm.position.set(side * span * 0.4, 0.08, -0.05);
      wGroup.add(arm);

      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      if (wingSpec.tipShape === 'pointed') {
        shape.lineTo(span, 0.24);
        shape.lineTo(span * 0.72, -0.42);
        shape.lineTo(span * 0.35, -0.26);
        shape.lineTo(0, -0.48);
      } else if (wingSpec.tipShape === 'facet') {
        shape.lineTo(span * 0.95, 0.15);
        shape.lineTo(span * 0.8, -0.38);
        shape.lineTo(span * 0.28, -0.44);
        shape.lineTo(0, -0.34);
      } else {
        // Rounded storybook leaf or feathered plume
        shape.quadraticCurveTo(span * 0.65, 0.34, span, 0.04);
        shape.quadraticCurveTo(span * 0.85, -0.48, span * 0.42, -0.38);
        shape.quadraticCurveTo(span * 0.18, -0.52, 0, -0.36);
      }
      shape.closePath();

      const memGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.035, bevelEnabled: false });
      const membrane = new THREE.Mesh(memGeo, matWing);
      membrane.rotation.x = Math.PI * 0.5;
      if (side < 0) membrane.scale.x = -1;
      membrane.position.set(0, 0.06, -0.05);
      membrane.castShadow = this.shadowsEnabled;
      wGroup.add(membrane);

      return wGroup;
    };

    this.leftWingPivot.add(buildWingMesh(-1));
    this.rightWingPivot.add(buildWingMesh(1));
    this.bodyPivot.add(this.leftWingPivot, this.rightWingPivot);

    // Articulated tail with gene-driven tip
    this.tailPivot = new THREE.Group();
    this.tailPivot.position.set(0, -0.02, -0.68);
    this.bodyPivot.add(this.tailPivot);

    const tail1 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.58, 7), matPrimary);
    tail1.rotation.x = Math.PI * 0.44;
    tail1.position.set(0, -0.04, -0.25);
    this.tailPivot.add(tail1);

    this.tailTipPivot = new THREE.Group();
    this.tailTipPivot.position.set(0, -0.08, -0.54);
    this.tailPivot.add(this.tailTipPivot);

    const tail2 = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.56, 6), matPrimary);
    tail2.rotation.x = -Math.PI * 0.48;
    tail2.position.set(0, 0.02, -0.24);
    this.tailTipPivot.add(tail2);

    let tipMesh;
    if (genes.tailStyle === 'tuft') {
      tipMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18, 0), matAccent);
    } else if (genes.tailStyle === 'fin') {
      tipMesh = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.34), matWing);
    } else if (genes.tailStyle === 'star') {
      tipMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.19, 0), matAccent);
    } else {
      tipMesh = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.28, 4), matAccent);
      tipMesh.rotation.x = -Math.PI * 0.5;
    }
    tipMesh.position.set(0, 0.04, -0.56);
    this.tailTipPivot.add(tipMesh);

    // Four sturdy cute legs
    const legGeo = new THREE.CapsuleGeometry(0.13, 0.26, 4, 6);
    this.legs = [];
    const legPositions = [
      [-0.32, -0.44, 0.38],
      [0.32, -0.44, 0.38],
      [-0.34, -0.44, -0.34],
      [0.34, -0.44, -0.34]
    ];
    for (const [lx, ly, lz] of legPositions) {
      const leg = new THREE.Mesh(legGeo, matPrimary);
      leg.position.set(lx, ly, lz);
      leg.castShadow = this.shadowsEnabled;
      this.bodyPivot.add(leg);
      this.legs.push(leg);
    }
  }

  _buildFxParticles() {
    const geo = new THREE.OctahedronGeometry(0.11, 0);
    for (let i = 0; i < 8; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: '#ff8da1', transparent: true, opacity: 0.9 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      mesh.userData = { life: 0, maxLife: 1, vel: new THREE.Vector3() };
      this.group.add(mesh);
      this.fxParticles.push(mesh);
    }
  }

  spawnReactionFx(colorHex = '#ff8da1') {
    for (const p of this.fxParticles) {
      p.material.color.set(colorHex);
      p.visible = true;
      p.position.set((Math.random() - 0.5) * 0.8, 1.15 + Math.random() * 0.4, (Math.random() - 0.5) * 0.8);
      p.userData.life = 0.95 + Math.random() * 0.45;
      p.userData.maxLife = p.userData.life;
      p.userData.vel.set((Math.random() - 0.5) * 0.8, 1.3 + Math.random() * 0.8, (Math.random() - 0.5) * 0.8);
    }
  }

  triggerAction(type, audio) {
    const r = this.record;
    r.resting = type === 'sleep';

    if (type === 'eat') {
      this.animState = 'eat';
      this.actionTimer = 1.6;
      r.hunger = Math.min(100, r.hunger + DRAGON.feedHungerRestore);
      r.mood = Math.min(100, r.mood + DRAGON.feedMoodBoost);
      r.bond = Math.min(100, r.bond + DRAGON.bondGainFeed);
      r.xp += DRAGON.xpPerCareAction;
      this.spawnReactionFx('#ffd166');
      audio?.playFeed();
    } else if (type === 'pet') {
      this.animState = 'pet';
      this.actionTimer = 1.7;
      r.mood = Math.min(100, r.mood + DRAGON.petMoodBoost);
      r.bond = Math.min(100, r.bond + DRAGON.bondGainPet);
      r.xp += Math.round(DRAGON.xpPerCareAction * 0.7);
      if (r.temperament === 'Curious' && r.bond > 40) r.temperament = 'Gentle';
      this.spawnReactionFx('#ff8fa3');
      audio?.playDragonPurr();
    } else if (type === 'play') {
      this.animState = 'play';
      this.actionTimer = 2.0;
      r.mood = Math.min(100, r.mood + DRAGON.playMoodBoost);
      r.bond = Math.min(100, r.bond + DRAGON.bondGainPlay);
      r.hunger = Math.max(8, r.hunger - 5);
      r.xp += Math.round(DRAGON.xpPerCareAction * 1.15);
      if (r.bond > 35 && r.temperament !== 'Playful') r.temperament = TEMPERAMENTS[1];
      this.spawnReactionFx('#9be7f2');
      audio?.playDragonChirp(1.12);
    } else if (type === 'sleep') {
      this.animState = 'sleep';
      this.actionTimer = 0;
      r.stamina = Math.min(100, r.stamina + 25);
      this.spawnReactionFx('#d9c2ff');
      audio?.playDragonPurr();
    }

    // Check if the dragon grew into a new stage (e.g. Hatchling -> Juvenile -> Adult)
    const newStage = getGrowthStage(r.xp);
    if (newStage.id !== this.currentStageId) {
      this._buildRig();
      this.spawnReactionFx('#ffe066');
      audio?.playHatchFanfare();
      return newStage;
    }
    return null;
  }

  update(dt, elapsed, player, nestWorldPos, colliders) {
    const r = this.record;

    // Gentle stat decay (dragons never die — low energy makes them rest!)
    r.hunger = Math.max(10, r.hunger - (DRAGON.hungerDecayPerMin / 60) * dt);
    r.mood = Math.max(15, r.mood - (DRAGON.moodDecayPerMin / 60) * dt);
    if (r.resting) {
      r.stamina = Math.min(100, r.stamina + dt * 5);
    }

    // Determine target position based on Order ('Follow' or 'Guard')
    let isMoving = false;
    if (this.actionTimer > 0) {
      this.actionTimer = Math.max(0, this.actionTimer - dt);
      if (this.actionTimer === 0 && !r.resting) {
        this.animState = 'idle';
      }
    } else if (r.resting) {
      this.animState = 'sleep';
    } else {
      const target = r.order === 'Guard' && nestWorldPos ? nestWorldPos : player.pos;
      const dx = target.x - this.pos.x;
      const dz = target.z - this.pos.z;
      const dist = Math.hypot(dx, dz);

      const triggerDist = r.order === 'Guard' ? 2.6 : DRAGON.followDistance;
      const stopDist = r.order === 'Guard' ? 1.8 : DRAGON.stopDistance;

      if (dist > triggerDist || (this.animState === 'walk' && dist > stopDist)) {
        isMoving = true;
        this.animState = 'walk';
        const spd = dist > 7.5 ? DRAGON.sprintSpeed : DRAGON.moveSpeed;
        this.pos.x += (dx / dist) * spd * dt;
        this.pos.z += (dz / dist) * spd * dt;

        const targetYaw = Math.atan2(dx, dz);
        let diff = targetYaw - this.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.yaw += diff * Math.min(1, dt * 8);
      } else {
        this.animState = 'idle';
        // Gently face the player when standing nearby
        const pdx = player.pos.x - this.pos.x;
        const pdz = player.pos.z - this.pos.z;
        if (Math.hypot(pdx, pdz) < 7.5) {
          const faceYaw = Math.atan2(pdx, pdz);
          let diff = faceYaw - this.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.yaw += diff * Math.min(1, dt * 3.2);
        }
      }
    }

    // Soft collision avoidance
    for (const c of colliders) {
      const dx = this.pos.x - c.x;
      const dz = this.pos.z - c.z;
      const minD = 0.65 + c.r;
      const dist = Math.hypot(dx, dz);
      if (dist < minD && dist > 0.0001) {
        const push = (minD - dist) / dist;
        this.pos.x += dx * push;
        this.pos.z += dz * push;
      }
    }

    const groundY = Math.max(WORLD.waterLevel + 0.08, getTerrainHeight(this.pos.x, this.pos.z));
    this.pos.y = THREE.MathUtils.lerp(this.pos.y, groundY, Math.min(1, dt * 12));

    // Persist position onto record
    r.pos = { x: Number(this.pos.x.toFixed(2)), z: Number(this.pos.z.toFixed(2)) };

    // Apply expressive animation poses
    this._animate(dt, elapsed, isMoving);

    // Update floating heart/sparkle particles
    for (const p of this.fxParticles) {
      if (!p.visible) continue;
      p.userData.life -= dt;
      if (p.userData.life <= 0) {
        p.visible = false;
        continue;
      }
      p.position.addScaledVector(p.userData.vel, dt);
      p.rotation.y += dt * 4;
      const alpha = p.userData.life / p.userData.maxLife;
      p.scale.setScalar(0.4 + Math.sin(alpha * Math.PI) * 0.9);
    }

    this.group.position.copy(this.pos);
    this.group.rotation.y = this.yaw;
  }

  _animate(dt, elapsed, isMoving) {
    // Periodic friendly blink
    this.blinkTimer -= dt;
    let eyeScaleY = 1;
    if (this.animState === 'sleep') {
      eyeScaleY = 0.16;
    } else if (this.animState === 'pet') {
      eyeScaleY = 0.35; // happy squint!
    } else if (this.blinkTimer < 0.12) {
      eyeScaleY = 0.15;
      if (this.blinkTimer <= 0) this.blinkTimer = 2.6 + Math.random() * 2.5;
    }
    for (const eye of this.eyes) {
      eye.scale.y = THREE.MathUtils.lerp(eye.scale.y, eyeScaleY, dt * 18);
    }

    // Default neutral targets
    let bodyY = 0.68 + Math.sin(elapsed * 2.6) * 0.03;
    let headPitch = Math.sin(elapsed * 1.9) * 0.06;
    let wingAngle = 0.32 + Math.sin(elapsed * 2.6) * 0.09;
    let tailWag = Math.sin(elapsed * 3.4) * 0.25;

    if (isMoving || this.animState === 'walk') {
      this.walkPhase += dt * 10.5;
      const s = Math.sin(this.walkPhase);
      bodyY = 0.7 + Math.abs(Math.cos(this.walkPhase)) * 0.1;
      wingAngle = 0.42 + Math.sin(this.walkPhase) * 0.28;
      tailWag = Math.sin(this.walkPhase) * 0.32;
      this.legs[0].rotation.x = s * 0.6;
      this.legs[1].rotation.x = -s * 0.6;
      this.legs[2].rotation.x = -s * 0.6;
      this.legs[3].rotation.x = s * 0.6;
    } else if (this.animState === 'eat') {
      headPitch = 0.48 + Math.sin(elapsed * 14) * 0.16;
      tailWag = Math.sin(elapsed * 9) * 0.36;
      wingAngle = 0.48 + Math.sin(elapsed * 10) * 0.18;
    } else if (this.animState === 'play') {
      bodyY = 0.72 + Math.abs(Math.sin(elapsed * 9.5)) * 0.55;
      wingAngle = 0.15 + Math.sin(elapsed * 18) * 0.65;
      tailWag = Math.sin(elapsed * 14) * 0.5;
      this.yaw += dt * 3.6;
    } else if (this.animState === 'pet') {
      headPitch = -0.18 + Math.sin(elapsed * 6) * 0.1;
      tailWag = Math.sin(elapsed * 11) * 0.45;
      wingAngle = 0.52 + Math.sin(elapsed * 5) * 0.12;
    } else if (this.animState === 'sleep') {
      bodyY = 0.42 + Math.sin(elapsed * 1.4) * 0.025;
      headPitch = 0.42;
      wingAngle = -0.22;
      tailWag = Math.sin(elapsed * 1.2) * 0.06;
    }

    if (!isMoving) {
      for (const leg of this.legs) {
        leg.rotation.x = THREE.MathUtils.lerp(leg.rotation.x, this.animState === 'sleep' ? 0.9 : 0, dt * 8);
      }
    }

    this.bodyPivot.position.y = THREE.MathUtils.lerp(this.bodyPivot.position.y, bodyY, dt * 10);
    this.headPivot.rotation.x = THREE.MathUtils.lerp(this.headPivot.rotation.x, headPitch, dt * 10);
    this.leftWingPivot.rotation.z = THREE.MathUtils.lerp(this.leftWingPivot.rotation.z, -wingAngle, dt * 10);
    this.rightWingPivot.rotation.z = THREE.MathUtils.lerp(this.rightWingPivot.rotation.z, wingAngle, dt * 10);
    this.tailPivot.rotation.y = tailWag;
    this.tailTipPivot.rotation.y = tailWag * 1.25;
  }
}
