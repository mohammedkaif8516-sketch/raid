// @broodisle-phase5b
import * as THREE from 'three';
import { COMBAT, WORLD } from '../config.js';
import { ELEMENTS } from '../data/dragons.js';
import { RAIDER_COVE_CAMP, RAIDER_TYPES } from '../data/raids.js';
import { getTerrainHeight } from '../world/terrain.js';

export class RaiderEntity {
  constructor(typeId, spawnPos, escapePos, difficultySpec, shadowsEnabled, isCampGuard = false) {
    this.spec = RAIDER_TYPES[typeId] || RAIDER_TYPES.skiff_scout;
    this.typeId = this.spec.id;
    this.isCampGuard = isCampGuard;
    this.maxHp = Math.round(this.spec.hp * difficultySpec.raiderHealthMul);
    this.hp = this.maxHp;
    this.damage = Math.max(4, Math.round(this.spec.damage * difficultySpec.raiderDamageMul));
    this.villageDamage = Math.max(3, Math.round(this.spec.villageDamage * difficultySpec.raiderDamageMul));

    this.pos = spawnPos.clone();
    this.homeCampPos = spawnPos.clone();
    this.escapePos = escapePos.clone();
    this.yaw = 0;

    this.state = 'approach';
    this.carryingEggId = null;
    this.attackCooldown = 0;
    this.hitFlash = 0;
    this.slowTimer = 0;
    this.retreatTimer = 0;
    this.walkCycle = Math.random() * 6.28;

    this.group = this._buildModel(shadowsEnabled);
    this.group.position.copy(this.pos);
  }

  _buildModel(shadowsEnabled) {
    const root = new THREE.Group();
    const s = this.spec.isLeader ? 1.42 : 1.0;

    const matBody = new THREE.MeshStandardMaterial({ color: this.spec.color, roughness: 0.78, flatShading: true });
    const matAccent = new THREE.MeshStandardMaterial({ color: this.spec.accent, roughness: 0.58, flatShading: true });
    const matSkin = new THREE.MeshStandardMaterial({ color: '#f2c6a0', roughness: 0.76, flatShading: true });
    const matWood = new THREE.MeshStandardMaterial({ color: '#825737', roughness: 0.9, flatShading: true });
    const matDark = new THREE.MeshStandardMaterial({ color: '#2b2522', roughness: 0.48 });
    const matShirt = new THREE.MeshStandardMaterial({ color: '#f2e8d5', roughness: 0.85, flatShading: true });
    const matSail = new THREE.MeshStandardMaterial({ color: '#f7ead0', roughness: 0.85, side: THREE.DoubleSide });
    this.bodyMat = matBody;

    this.pivot = new THREE.Group();
    this.pivot.scale.setScalar(s);
    root.add(this.pivot);

    // Layered pirate tunic, vest & buckled belt
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.43, 0.88, 8), matBody);
    torso.position.y = 0.88;
    torso.castShadow = shadowsEnabled;
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.42, 0.14, 8), matDark);
    belt.position.y = 0.64;
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.12), matAccent);
    buckle.position.set(0, 0.64, 0.38);
    const scarf = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 0.18, 8), matAccent);
    scarf.position.y = 1.24;
    this.pivot.add(torso, belt, buckle, scarf);

    // Expressive cartoon head, bandit mask & nose
    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 1), matSkin);
    head.position.y = 1.56;
    head.castShadow = shadowsEnabled;
    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.26), matDark);
    mask.position.set(0, 1.58, 0.22);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.07, 5, 4), matSkin);
    nose.position.set(0, 1.52, 0.36);
    this.pivot.add(head, mask, nose);

    // Articulated arms
    const armGeo = new THREE.CapsuleGeometry(0.095, 0.34, 4, 5);
    this.leftArm = new THREE.Mesh(armGeo, matShirt);
    this.leftArm.position.set(-0.44, 1.0, 0);
    this.rightArm = new THREE.Mesh(armGeo, matShirt);
    this.rightArm.position.set(0.44, 1.0, 0);
    this.pivot.add(this.leftArm, this.rightArm);

    if (this.spec.isLeader) {
      // Captain Brine: tricorn hat, fluffy beard, coat tails & golden spyglass
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.44, 3), matDark);
      hat.position.set(0, 1.94, 0);
      hat.rotation.y = Math.PI / 6;
      const trim = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.055, 5, 10), matAccent);
      trim.rotation.x = Math.PI / 2;
      trim.position.y = 1.76;
      const beard = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.36, 6), matDark);
      beard.rotation.x = Math.PI;
      beard.position.set(0, 1.32, 0.26);
      const coatTail = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.56, 0.12), matBody);
      coatTail.position.set(0, 0.56, -0.34);
      const spyglass = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.56, 6), matAccent);
      spyglass.rotation.x = Math.PI / 2;
      spyglass.position.set(0.44, 1.04, 0.36);
      const padL = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 5), matAccent);
      padL.position.set(-0.46, 1.24, 0);
      const padR = padL.clone();
      padR.position.x = 0.46;
      this.pivot.add(hat, trim, beard, coatTail, spyglass, padL, padR);
    } else if (this.typeId === 'net_runner') {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), matAccent);
      cap.position.y = 1.6;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.5, 5), matWood);
      pole.position.set(0.44, 1.38, 0.38);
      pole.rotation.x = 0.5;
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.04, 5, 10), matAccent);
      hoop.position.set(0.44, 1.96, 0.76);
      const netBag = new THREE.Mesh(
        new THREE.ConeGeometry(0.32, 0.52, 7),
        new THREE.MeshBasicMaterial({ color: '#fff3d6', wireframe: true })
      );
      netBag.position.set(0.44, 1.96, 1.02);
      netBag.rotation.x = Math.PI / 2;
      this.pivot.add(cap, pole, hoop, netBag);
    } else {
      const helmet = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.39, 0.34, 8), matAccent);
      helmet.position.y = 1.84;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.04, 5, 10), matDark);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 1.72;
      this.pivot.add(helmet, rim);
    }

    const legGeo = new THREE.CapsuleGeometry(0.11, 0.28, 4, 5);
    this.leftLeg = new THREE.Mesh(legGeo, matDark);
    this.leftLeg.position.set(-0.17, 0.32, 0);
    this.rightLeg = new THREE.Mesh(legGeo, matDark);
    this.rightLeg.position.set(0.17, 0.32, 0);
    this.pivot.add(this.leftLeg, this.rightLeg);

    // Detailed Wooden Sea Skiff with side rails, rowing oars & white water wake
    if (this.spec.domain === 'sea') {
      this.skiff = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.44, 2.45), matWood);
      hull.position.y = 0.16;
      const prow = new THREE.Mesh(new THREE.ConeGeometry(0.72, 0.92, 4), matWood);
      prow.rotation.x = Math.PI / 2;
      prow.rotation.y = Math.PI / 4;
      prow.position.set(0, 0.18, 1.56);
      const miniMast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.6, 5), matWood);
      miniMast.position.set(0, 0.95, -0.85);
      const pennant = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.34), matAccent);
      pennant.position.set(0.38, 1.55, -0.85);
      const wake = new THREE.Mesh(
        new THREE.RingGeometry(0.95, 1.45, 12),
        new THREE.MeshBasicMaterial({ color: '#e6fbff', transparent: true, opacity: 0.42, side: THREE.DoubleSide })
      );
      wake.rotation.x = -Math.PI / 2;
      wake.position.set(0, 0.04, -0.2);
      this.skiff.add(hull, prow, miniMast, pennant, wake);
      this.pivot.add(this.skiff);
    }

    // Overhauled Patchwork Sky Glider with swept wings & spinning tail propeller
    if (this.spec.domain === 'air') {
      this.glider = new THREE.Group();
      this.glider.position.y = 2.28;
      const wing = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.08, 1.3), matSail);
      wing.rotation.x = 0.1;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.94, 0.1, 0.38), matAccent);
      stripe.position.y = 0.02;
      const tailBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.4, 5), matWood);
      tailBoom.rotation.x = Math.PI / 2;
      tailBoom.position.set(0, -0.05, -0.9);
      this.gliderProp = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.1, 0.04), matWood);
      this.gliderProp.position.set(0, -0.05, -1.62);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.9, 5), matWood);
      bar.rotation.z = Math.PI / 2;
      bar.position.y = -0.35;
      this.glider.add(wing, stripe, tailBoom, this.gliderProp, bar);
      this.pivot.add(this.glider);
    }

    this.stolenEggMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.36, 10, 8),
      new THREE.MeshStandardMaterial({ color: '#ffe5a3', emissive: '#f09d46', emissiveIntensity: 0.45, flatShading: true })
    );
    this.stolenEggMesh.scale.set(0.86, 1.15, 0.86);
    this.stolenEggMesh.position.set(0, 1.35, -0.45);
    this.stolenEggMesh.visible = false;
    this.pivot.add(this.stolenEggMesh);

    const barBg = new THREE.Mesh(
      new THREE.PlaneGeometry(1.12, 0.15),
      new THREE.MeshBasicMaterial({ color: '#3b2b20', side: THREE.DoubleSide })
    );
    barBg.position.y = this.spec.domain === 'air' ? 3.1 : 2.52;
    this.hpFill = new THREE.Mesh(
      new THREE.PlaneGeometry(1.04, 0.095),
      new THREE.MeshBasicMaterial({ color: '#ff926b', side: THREE.DoubleSide })
    );
    this.hpFill.position.z = 0.01;
    barBg.add(this.hpFill);
    this.hpBar = barBg;
    this.pivot.add(barBg);

    this.dizzyGroup = new THREE.Group();
    this.dizzyGroup.position.y = 2.18;
    this.dizzyGroup.visible = false;
    const starGeo = new THREE.OctahedronGeometry(0.14, 0);
    const starMat = new THREE.MeshBasicMaterial({ color: '#ffe066' });
    for (let i = 0; i < 3; i++) {
      const st = new THREE.Mesh(starGeo, starMat);
      const a = (i / 3) * Math.PI * 2;
      st.position.set(Math.cos(a) * 0.48, 0, Math.sin(a) * 0.48);
      this.dizzyGroup.add(st);
    }
    this.pivot.add(this.dizzyGroup);

    return root;
  }

  takeCartoonHit(amount, knockDir, slowSeconds = 0) {
    if (this.state === 'retreat_puff' || this.state === 'done') return false;
    this.hp = Math.max(0, this.hp - amount);
    this.hitFlash = 0.25;
    if (slowSeconds > 0) this.slowTimer = Math.max(this.slowTimer, slowSeconds);

    if (knockDir) {
      this.pos.x += knockDir.x * 1.15;
      this.pos.z += knockDir.z * 1.15;
    }

    const ratio = Math.max(0.001, this.hp / this.maxHp);
    this.hpFill.scale.x = ratio;
    this.hpFill.position.x = -(1 - ratio) * 0.52;

    if (this.hp <= 0) {
      this.state = 'retreat_puff';
      this.retreatTimer = 0.85;
      this.dizzyGroup.visible = true;
      this.hpBar.visible = false;
      return true;
    }
    return false;
  }

  setCarryingEgg(eggId) {
    this.carryingEggId = eggId;
    this.stolenEggMesh.visible = Boolean(eggId);
    if (eggId) this.state = 'flee_with_egg';
  }

  update(dt, elapsed, camera, targetPos) {
    if (this.state === 'done') return;

    if (camera && this.hpBar.visible) this.hpBar.lookAt(camera.position);

    if (this.hitFlash > 0) {
      this.hitFlash = Math.max(0, this.hitFlash - dt);
      const bounce = 1 + Math.sin((this.hitFlash / 0.25) * Math.PI) * 0.22;
      const base = this.spec.isLeader ? 1.42 : 1.0;
      this.pivot.scale.set(base * bounce, base / Math.sqrt(bounce), base * bounce);
      this.bodyMat.emissive.set(this.hitFlash > 0 ? '#ffd166' : '#000000');
      this.bodyMat.emissiveIntensity = this.hitFlash > 0 ? 0.5 : 0;
    }

    if (this.slowTimer > 0) this.slowTimer = Math.max(0, this.slowTimer - dt);
    if (this.attackCooldown > 0) this.attackCooldown = Math.max(0, this.attackCooldown - dt);

    if (this.state === 'retreat_puff') {
      this.retreatTimer -= dt;
      this.dizzyGroup.rotation.y = elapsed * 8;
      this.pivot.rotation.y += dt * 11;
      const shrink = Math.max(0.01, this.retreatTimer / 0.85);
      this.pivot.scale.setScalar((this.spec.isLeader ? 1.42 : 1.0) * shrink);
      this.pos.y += dt * 2.2;
      this.group.position.copy(this.pos);
      if (this.retreatTimer <= 0) {
        this.state = 'done';
        this.group.visible = false;
      }
      return;
    }

    const goal = this.state === 'flee_with_egg' ? this.escapePos : targetPos;
    const dx = goal.x - this.pos.x;
    const dz = goal.z - this.pos.z;
    const dist = Math.hypot(dx, dz);

    const speedMul = (this.slowTimer > 0 ? 0.52 : 1.0) * (this.state === 'flee_with_egg' ? 0.86 : 1.0);
    const spd = this.spec.speed * speedMul;

    if (dist > 0.65) {
      this.pos.x += (dx / dist) * spd * dt;
      this.pos.z += (dz / dist) * spd * dt;
      const targetYaw = Math.atan2(dx, dz);
      let diff = targetYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * Math.min(1, dt * 7);
    }

    const groundY = getTerrainHeight(this.pos.x, this.pos.z);
    if (this.spec.domain === 'air') {
      const hoverH = dist < 6 ? 1.4 : 4.2 + Math.sin(elapsed * 2.4 + this.walkCycle) * 0.65;
      const targetY = Math.max(WORLD.waterLevel + 1.5, groundY) + hoverH;
      this.pos.y = THREE.MathUtils.lerp(this.pos.y, targetY, Math.min(1, dt * 5));
      if (this.glider) this.glider.rotation.z = Math.sin(elapsed * 3.5 + this.walkCycle) * 0.14;
      if (this.gliderProp) this.gliderProp.rotation.z = elapsed * 18;
      this.leftArm.rotation.x = -2.4;
      this.rightArm.rotation.x = -2.4;
    } else {
      const onWater = groundY < WORLD.waterLevel + 0.05;
      if (this.skiff) this.skiff.visible = onWater;
      const targetY = onWater ? WORLD.waterLevel + 0.08 : groundY;
      this.pos.y = THREE.MathUtils.lerp(this.pos.y, targetY, Math.min(1, dt * 11));
      this.walkCycle += dt * (onWater ? 3.5 : 9.5);
      const sw = onWater ? 0 : Math.sin(this.walkCycle) * 0.62;
      this.leftLeg.rotation.x = sw;
      this.rightLeg.rotation.x = -sw;
      this.leftArm.rotation.x = -sw * 0.65;
      this.rightArm.rotation.x = sw * 0.65;
    }

    this.group.position.copy(this.pos);
    this.group.rotation.y = this.yaw;
  }
}

export class DefenseAndFxManager {
  constructor(scene, shadowsEnabled) {
    this.scene = scene;
    this.shadowsEnabled = shadowsEnabled;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.towerVisuals = new Map();
    this.wallVisuals = new Map();
    this.colliders = [];
    this.projectiles = [];
    this.puffs = [];

    // Shared geometries & materials for zero-GC cartoon combat FX & defenses
    this._sharedRingGeo = new THREE.TorusGeometry(0.55, 0.15, 6, 18);
    this._sharedStarGeo = new THREE.OctahedronGeometry(0.22, 0);
    this._sharedBoltCoreGeo = new THREE.IcosahedronGeometry(0.28, 0);
    this._sharedBoltHaloGeo = new THREE.IcosahedronGeometry(0.42, 0);
    this._defMats = {
      stone: new THREE.MeshStandardMaterial({ color: '#9ca1a6', roughness: 0.9, flatShading: true }),
      stoneDark: new THREE.MeshStandardMaterial({ color: '#7b8085', roughness: 0.92, flatShading: true }),
      wood: new THREE.MeshStandardMaterial({ color: '#875b39', roughness: 0.9, flatShading: true }),
      woodLight: new THREE.MeshStandardMaterial({ color: '#b58457', roughness: 0.88, flatShading: true }),
      roof: new THREE.MeshStandardMaterial({ color: '#d46848', roughness: 0.84, flatShading: true }),
      gold: new THREE.MeshStandardMaterial({ color: '#f0c25b', roughness: 0.45, metalness: 0.28, flatShading: true }),
      banner: new THREE.MeshStandardMaterial({ color: '#3b8c8c', roughness: 0.8, side: THREE.DoubleSide }),
      crystal: new THREE.MeshStandardMaterial({
        color: '#ffe48f',
        emissive: '#f09f35',
        emissiveIntensity: 0.85,
        roughness: 0.28,
        flatShading: true
      })
    };

    this._buildRaiderCoveOutpost();
  }

  // Overhauled Raider Cove Pirate Outpost Raft (watchtower, sail canopy, barrels, crates, lantern & cage)
  _buildRaiderCoveOutpost() {
    const camp = new THREE.Group();
    camp.position.set(RAIDER_COVE_CAMP.x, WORLD.waterLevel + 0.24, RAIDER_COVE_CAMP.z);

    const matWood = new THREE.MeshStandardMaterial({ color: '#7d5234', roughness: 0.9, flatShading: true });
    const matWoodLight = new THREE.MeshStandardMaterial({ color: '#ab7c52', roughness: 0.88, flatShading: true });
    const matBanner = new THREE.MeshStandardMaterial({ color: '#d45848', roughness: 0.75, side: THREE.DoubleSide });
    const matSail = new THREE.MeshStandardMaterial({ color: '#f5e7cc', roughness: 0.86, side: THREE.DoubleSide });
    const matRope = new THREE.MeshStandardMaterial({ color: '#e0bf80', roughness: 0.9 });
    const matIron = new THREE.MeshStandardMaterial({ color: '#3b3c42', roughness: 0.65, metalness: 0.35 });
    const matGlow = new THREE.MeshStandardMaterial({ color: '#ffe08a', emissive: '#f29a3c', emissiveIntensity: 0.85 });

    // Multi-log buoyant raft deck + floating pontoon barrels underneath
    const deck = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.56, 9.2), matWood);
    deck.receiveShadow = true;
    camp.add(deck);
    for (const bx of [-4.6, 0, 4.6]) {
      const pontoon = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 9.4, 7), matWoodLight);
      pontoon.rotation.x = Math.PI / 2;
      pontoon.position.set(bx, -0.25, 0);
      camp.add(pontoon);
    }

    // Corner bollards & rope railings
    for (const [bx, bz] of [[-4.7, -4.1], [4.7, -4.1], [-4.7, 4.1], [4.7, 4.1]]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.45, 6), matWood);
      post.position.set(bx, 0.8, bz);
      camp.add(post);
    }

    // Pirate watchtower mast with crow's nest & crimson banner
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 6.2, 6), matWood);
    mast.position.set(-3.1, 3.2, -2.5);
    const crowsNest = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.72, 0.8, 8), matWoodLight);
    crowsNest.position.set(-3.1, 4.6, -2.5);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 1.25), matBanner);
    flag.position.set(-1.6, 5.75, -2.5);
    camp.add(mast, crowsNest, flag);

    // Shaded canvas supply canopy + stacked barrels & crates
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 2.8), matSail);
    canopy.position.set(2.8, 2.55, -2.4);
    canopy.rotation.z = -0.14;
    for (const [cx, cz] of [[1.3, -3.5], [4.3, -3.5], [1.3, -1.2], [4.3, -1.2]]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.4, 5), matWood);
      p.position.set(cx, 1.3, cz);
      camp.add(p);
    }
    const crate1 = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.9, 1.0), matWoodLight);
    crate1.position.set(2.6, 0.72, -2.3);
    const barrel1 = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.95, 8), matWood);
    barrel1.position.set(3.7, 0.74, -2.0);
    const campLantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), matGlow);
    campLantern.position.set(1.3, 2.2, -1.2);
    camp.add(canopy, crate1, barrel1, campLantern);

    // Woven egg holding dais & cartoon bamboo cage bars (shown when holding a stolen egg)
    const cageBase = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.7, 0.28, 10), matRope);
    cageBase.position.set(0, 0.42, 0.4);
    camp.add(cageBase);

    this.coveEggVisual = new THREE.Group();
    this.coveEggVisual.position.set(0, 0, 0.4);
    const eggShell = new THREE.Mesh(
      new THREE.SphereGeometry(0.46, 10, 8),
      new THREE.MeshStandardMaterial({ color: '#ffe6a3', emissive: '#f5923d', emissiveIntensity: 0.55, flatShading: true })
    );
    eggShell.scale.set(0.86, 1.18, 0.86);
    eggShell.position.y = 0.92;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.85, 5), matIron);
      bar.position.set(Math.cos(a) * 1.15, 1.25, Math.sin(a) * 1.15);
      this.coveEggVisual.add(bar);
    }
    const cageTop = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.08, 6, 12), matIron);
    cageTop.rotation.x = Math.PI / 2;
    cageTop.position.y = 2.15;
    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 1.05, 14, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: '#ff8a65', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
    );
    beacon.position.y = 7.4;
    this.coveEggVisual.add(eggShell, cageTop, beacon);
    this.coveEggVisual.visible = false;

    camp.add(this.coveEggVisual);
    this.campGroup = camp;
    this.group.add(camp);
  }

  setCoveEggVisible(visible) {
    if (this.coveEggVisual) this.coveEggVisual.visible = visible;
  }

  // Overhauled Sunstone Towers (masonry, balcony, astrolabe rings) & Meadow Palisade Walls (crest banner & torch)
  syncDefenses(defenses) {
    const matStone = this._defMats.stone;
    const matStoneDark = this._defMats.stoneDark;
    const matWood = this._defMats.wood;
    const matWoodLight = this._defMats.woodLight;
    const matRoof = this._defMats.roof;
    const matGold = this._defMats.gold;
    const matBanner = this._defMats.banner;
    const matCrystal = this._defMats.crystal;

    for (const t of defenses.towers || []) {
      if (this.towerVisuals.has(t.id)) continue;
      const y = getTerrainHeight(t.x, t.z);
      const g = new THREE.Group();
      g.position.set(t.x, y, t.z);

      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.56, 0.55, 8), matStoneDark);
      plinth.position.y = 0.26;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 1.24, 3.1, 8), matStone);
      shaft.position.y = 1.95;
      shaft.castShadow = this.shadowsEnabled;
      shaft.receiveShadow = true;

      const balcony = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.22, 0.42, 8), matWood);
      balcony.position.y = 3.55;
      for (let p = 0; p < 4; p++) {
        const a = (p / 4) * Math.PI * 2 + Math.PI / 4;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 1.35, 5), matWood);
        post.position.set(Math.cos(a) * 1.18, 4.35, Math.sin(a) * 1.18);
        g.add(post);
      }

      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.68, 1.35, 8), matRoof);
      roof.position.y = 5.55;
      roof.castShadow = this.shadowsEnabled;

      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), matCrystal);
      crystal.position.y = 4.3;
      const astroRing = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.055, 5, 16), matGold);
      astroRing.position.y = 4.3;

      g.add(plinth, shaft, balcony, roof, crystal, astroRing);
      g.userData = { crystal, astroRing, fireCooldown: 0 };
      this.group.add(g);
      this.towerVisuals.set(t.id, g);
      this.colliders.push({ x: t.x, z: t.z, r: 1.32 });
    }

    for (const w of defenses.walls || []) {
      if (this.wallVisuals.has(w.id)) continue;
      const y = getTerrainHeight(w.x, w.z);
      const g = new THREE.Group();
      g.position.set(w.x, y, w.z);
      g.rotation.y = w.rotY || 0;

      const stoneBase = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.92, 0.78), matStone);
      stoneBase.position.y = 0.44;
      stoneBase.castShadow = this.shadowsEnabled;
      stoneBase.receiveShadow = true;
      const crossRail = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.16, 0.22), matWoodLight);
      crossRail.position.set(0, 1.48, 0.26);
      const shieldCrest = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.85, 0.14), matBanner);
      shieldCrest.position.set(0, 1.32, 0.36);
      g.add(stoneBase, crossRail, shieldCrest);

      for (let i = -2; i <= 2; i++) {
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, 1.85, 6), matWood);
        log.position.set(i * 0.75, 1.18, 0);
        log.castShadow = this.shadowsEnabled;
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 6), matWoodLight);
        tip.position.set(i * 0.75, 2.26, 0);
        g.add(log, tip);
      }

      // Corner wall torch for cozy evening perimeter visibility
      const wallTorch = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), matCrystal);
      wallTorch.position.set(1.55, 2.48, 0.12);
      g.add(wallTorch);

      this.group.add(g);
      this.wallVisuals.set(w.id, g);
      this.colliders.push({ x: w.x, z: w.z, r: 1.18 });
    }
  }

  // Multi-layered cartoon elemental burst using shared cached geometries (zero GC spikes)
  spawnElementalBurst(origin, elementId, radius = 4.5) {
    const elem = ELEMENTS[elementId] || ELEMENTS.fire;
    const ring = new THREE.Mesh(
      this._sharedRingGeo,
      new THREE.MeshBasicMaterial({ color: elem.accent, transparent: true, opacity: 0.85 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(origin.x, origin.y + 0.8, origin.z);
    this.group.add(ring);
    this.puffs.push({ mesh: ring, life: 0.56, maxLife: 0.56, maxScale: radius * 1.32, rise: 0.55, vel: null });

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const st = new THREE.Mesh(
        this._sharedStarGeo,
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? elem.accent : elem.color, transparent: true, opacity: 0.9 })
      );
      st.position.set(origin.x, origin.y + 1.0, origin.z);
      this.group.add(st);
      this.puffs.push({
        mesh: st,
        life: 0.5,
        maxLife: 0.5,
        maxScale: 0.9,
        rise: 0,
        vel: new THREE.Vector3(Math.cos(a) * 4.2, 2.4 + (i % 2) * 1.1, Math.sin(a) * 4.2)
      });
    }
  }

  spawnCartoonBolt(fromPos, targetRaider, elementId, damage, slowSec = 0) {
    const elem = ELEMENTS[elementId] || ELEMENTS.light;
    const boltGroup = new THREE.Group();
    const core = new THREE.Mesh(this._sharedBoltCoreGeo, new THREE.MeshBasicMaterial({ color: elem.accent }));
    const halo = new THREE.Mesh(
      this._sharedBoltHaloGeo,
      new THREE.MeshBasicMaterial({ color: elem.color, transparent: true, opacity: 0.45 })
    );
    boltGroup.add(core, halo);
    boltGroup.position.copy(fromPos);
    this.group.add(boltGroup);
    this.projectiles.push({
      mesh: boltGroup,
      pos: fromPos.clone(),
      target: targetRaider,
      elementId,
      damage,
      slowSec,
      speed: 23.0,
      life: 2.2
    });
  }

  update(dt, elapsed, raiders, defenses, audio, onRaiderDefeated) {
    for (const t of defenses.towers || []) {
      const vis = this.towerVisuals.get(t.id);
      if (!vis) continue;
      vis.userData.crystal.rotation.y = elapsed * 2.1;
      vis.userData.crystal.position.y = 4.3 + Math.sin(elapsed * 2.8) * 0.14;
      if (vis.userData.astroRing) {
        vis.userData.astroRing.rotation.x = Math.PI * 0.35 + elapsed * 1.1;
        vis.userData.astroRing.rotation.y = elapsed * 1.6;
      }
      vis.userData.fireCooldown = Math.max(0, vis.userData.fireCooldown - dt);

      if (vis.userData.fireCooldown <= 0 && raiders.length > 0) {
        let best = null;
        let bestDist = COMBAT.towerRange;
        for (const r of raiders) {
          if (r.state === 'retreat_puff' || r.state === 'done' || r.isCampGuard) continue;
          const d = Math.hypot(r.pos.x - t.x, r.pos.z - t.z);
          if (d < bestDist) {
            bestDist = d;
            best = r;
          }
        }
        if (best) {
          vis.userData.fireCooldown = COMBAT.towerCooldown;
          const muzzle = new THREE.Vector3(t.x, vis.position.y + 4.35, t.z);
          this.spawnCartoonBolt(muzzle, best, 'light', COMBAT.towerDamage, 0.8);
          audio?.playAbilityCast();
        }
      }
    }

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      if (p.life <= 0 || !p.target || p.target.state === 'done') {
        this.group.remove(p.mesh);
        this.projectiles.splice(i, 1);
        continue;
      }

      const aim = p.target.pos.clone().add(new THREE.Vector3(0, 1.1, 0));
      const diff = aim.sub(p.pos);
      if (diff.length() < 0.85) {
        const defeated = p.target.takeCartoonHit(p.damage, diff.normalize(), p.slowSec);
        this.spawnElementalBurst(p.pos, p.elementId, 1.9);
        audio?.playCartoonBoing();
        if (defeated) onRaiderDefeated?.(p.target);
        this.group.remove(p.mesh);
        this.projectiles.splice(i, 1);
      } else {
        p.pos.addScaledVector(diff.normalize(), p.speed * dt);
        p.mesh.position.copy(p.pos);
        p.mesh.rotation.y += dt * 8;
        p.mesh.rotation.x += dt * 5;
      }
    }

    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const pf = this.puffs[i];
      pf.life -= dt;
      if (pf.life <= 0) {
        this.group.remove(pf.mesh);
        pf.mesh.material?.dispose?.();
        this.puffs.splice(i, 1);
        continue;
      }
      const prog = 1 - pf.life / pf.maxLife;
      if (pf.vel) {
        pf.vel.y -= 7.5 * dt;
        pf.mesh.position.addScaledVector(pf.vel, dt);
        pf.mesh.rotation.y += dt * 7;
        pf.mesh.scale.setScalar((1 - prog) * pf.maxScale);
      } else {
        pf.mesh.scale.setScalar(0.5 + prog * pf.maxScale);
        pf.mesh.position.y += pf.rise * dt;
      }
      if (pf.mesh.material) pf.mesh.material.opacity = (1 - prog) * 0.85;
    }

    if (this.campGroup) {
      this.campGroup.position.y = WORLD.waterLevel + 0.24 + Math.sin(elapsed * 1.4) * 0.06;
    }
  }

  dispose() {
    this.scene.remove(this.group);
    const seenGeo = new Set();
    const seenMat = new Set();
    this.group.traverse((obj) => {
      if (obj.geometry && !seenGeo.has(obj.geometry)) {
        seenGeo.add(obj.geometry);
        obj.geometry.dispose();
      }
      if (obj.material && !seenMat.has(obj.material)) {
        seenMat.add(obj.material);
        obj.material.dispose();
      }
    });
    this._sharedRingGeo.dispose();
    this._sharedStarGeo.dispose();
    this._sharedBoltCoreGeo.dispose();
    this._sharedBoltHaloGeo.dispose();
    for (const m of Object.values(this._defMats)) m.dispose();
  }
}
