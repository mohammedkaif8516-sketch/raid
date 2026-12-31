// @broodisle-phase5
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

    this.state = 'approach'; // 'approach' | 'flee_with_egg' | 'retreat_puff' | 'done'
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
    const s = this.spec.isLeader ? 1.38 : 1.0;

    const matBody = new THREE.MeshStandardMaterial({ color: this.spec.color, roughness: 0.8, flatShading: true });
    const matAccent = new THREE.MeshStandardMaterial({ color: this.spec.accent, roughness: 0.65, flatShading: true });
    const matSkin = new THREE.MeshStandardMaterial({ color: '#f2c6a0', roughness: 0.78, flatShading: true });
    const matWood = new THREE.MeshStandardMaterial({ color: '#825737', roughness: 0.9, flatShading: true });
    const matDark = new THREE.MeshStandardMaterial({ color: '#2b2522', roughness: 0.45 });
    const matSail = new THREE.MeshStandardMaterial({ color: '#f7ead0', roughness: 0.85, side: THREE.DoubleSide });
    this.bodyMat = matBody;

    this.pivot = new THREE.Group();
    this.pivot.scale.setScalar(s);
    root.add(this.pivot);

    // Chunky cartoon torso
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.86, 7), matBody);
    torso.position.y = 0.88;
    torso.castShadow = shadowsEnabled;
    this.pivot.add(torso);

    // Head + comical bandit mask / hat
    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 1), matSkin);
    head.position.y = 1.54;
    head.castShadow = shadowsEnabled;
    this.pivot.add(head);

    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.24), matDark);
    mask.position.set(0, 1.56, 0.22);
    this.pivot.add(mask);

    if (this.spec.isLeader) {
      // Captain Brine's oversized tricorn hat & golden epaulets
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.42, 3), matDark);
      hat.position.set(0, 1.92, 0);
      hat.rotation.y = Math.PI / 6;
      const trim = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.055, 5, 10), matAccent);
      trim.rotation.x = Math.PI / 2;
      trim.position.y = 1.74;
      const padL = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 5), matAccent);
      padL.position.set(-0.46, 1.24, 0);
      const padR = padL.clone();
      padR.position.x = 0.46;
      this.pivot.add(hat, trim, padL, padR);
    } else if (this.typeId === 'net_runner') {
      // Bandana + oversized cartoon egg net
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), matAccent);
      cap.position.y = 1.58;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.45, 5), matWood);
      pole.position.set(0.44, 1.35, 0.35);
      pole.rotation.x = 0.5;
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.04, 5, 10), matAccent);
      hoop.position.set(0.44, 1.92, 0.72);
      this.pivot.add(cap, pole, hoop);
    } else {
      // Goofy bucket helmet
      const helmet = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.32, 8), matAccent);
      helmet.position.y = 1.82;
      this.pivot.add(helmet);
    }

    // Little boots
    const legGeo = new THREE.CapsuleGeometry(0.11, 0.28, 4, 5);
    this.leftLeg = new THREE.Mesh(legGeo, matDark);
    this.leftLeg.position.set(-0.17, 0.32, 0);
    this.rightLeg = new THREE.Mesh(legGeo, matDark);
    this.rightLeg.position.set(0.17, 0.32, 0);
    this.pivot.add(this.leftLeg, this.rightLeg);

    // Sea skiff hull (visible while crossing water)
    if (this.spec.domain === 'sea') {
      this.skiff = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.42, 2.35), matWood);
      hull.position.y = 0.16;
      const prow = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.85, 4), matWood);
      prow.rotation.x = Math.PI / 2;
      prow.rotation.y = Math.PI / 4;
      prow.position.set(0, 0.18, 1.48);
      this.skiff.add(hull, prow);
      this.pivot.add(this.skiff);
    }

    // Aerial patchwork kite-glider for Sky Gliders
    if (this.spec.domain === 'air') {
      this.glider = new THREE.Group();
      this.glider.position.y = 2.25;
      const wing = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 1.25), matSail);
      wing.rotation.x = 0.12;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.1, 0.36), matAccent);
      stripe.position.y = 0.02;
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.9, 5), matWood);
      bar.rotation.z = Math.PI / 2;
      bar.position.y = -0.35;
      this.glider.add(wing, stripe, bar);
      this.pivot.add(this.glider);
    }

    // Visual egg sack shown while carrying a stolen egg
    this.stolenEggMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.36, 10, 8),
      new THREE.MeshStandardMaterial({ color: '#ffe5a3', emissive: '#f09d46', emissiveIntensity: 0.45, flatShading: true })
    );
    this.stolenEggMesh.scale.set(0.86, 1.15, 0.86);
    this.stolenEggMesh.position.set(0, 1.35, -0.45);
    this.stolenEggMesh.visible = false;
    this.pivot.add(this.stolenEggMesh);

    // Cartoon HP bar above head (soft green/amber)
    const barBg = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 0.14),
      new THREE.MeshBasicMaterial({ color: '#3b2b20', side: THREE.DoubleSide })
    );
    barBg.position.y = this.spec.domain === 'air' ? 3.05 : 2.45;
    this.hpFill = new THREE.Mesh(
      new THREE.PlaneGeometry(1.02, 0.09),
      new THREE.MeshBasicMaterial({ color: '#ff926b', side: THREE.DoubleSide })
    );
    this.hpFill.position.z = 0.01;
    barBg.add(this.hpFill);
    this.hpBar = barBg;
    this.pivot.add(barBg);

    // Dizzy stars shown during cartoon retreat
    this.dizzyGroup = new THREE.Group();
    this.dizzyGroup.position.y = 2.15;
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
    this.hpFill.position.x = -(1 - ratio) * 0.51;

    if (this.hp <= 0) {
      this.state = 'retreat_puff';
      this.retreatTimer = 0.85;
      this.dizzyGroup.visible = true;
      this.hpBar.visible = false;
      return true; // Defeated (retreats in cartoon puff)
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

    // Billboard HP bar gently toward camera
    if (camera && this.hpBar.visible) {
      this.hpBar.lookAt(camera.position);
    }

    if (this.hitFlash > 0) {
      this.hitFlash = Math.max(0, this.hitFlash - dt);
      const bounce = 1 + Math.sin((this.hitFlash / 0.25) * Math.PI) * 0.22;
      this.pivot.scale.set(
        (this.spec.isLeader ? 1.38 : 1.0) * bounce,
        (this.spec.isLeader ? 1.38 : 1.0) / Math.sqrt(bounce),
        (this.spec.isLeader ? 1.38 : 1.0) * bounce
      );
      this.bodyMat.emissive.set(this.hitFlash > 0 ? '#ffd166' : '#000000');
      this.bodyMat.emissiveIntensity = this.hitFlash > 0 ? 0.55 : 0;
    }

    if (this.slowTimer > 0) this.slowTimer = Math.max(0, this.slowTimer - dt);
    if (this.attackCooldown > 0) this.attackCooldown = Math.max(0, this.attackCooldown - dt);

    if (this.state === 'retreat_puff') {
      this.retreatTimer -= dt;
      this.dizzyGroup.rotation.y = elapsed * 8;
      this.pivot.rotation.y += dt * 11;
      const shrink = Math.max(0.01, this.retreatTimer / 0.85);
      this.pivot.scale.setScalar((this.spec.isLeader ? 1.38 : 1.0) * shrink);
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
      // Swoop lower near nests/village to grab eggs, soar higher while traveling
      const hoverH = dist < 6 ? 1.4 : 4.2 + Math.sin(elapsed * 2.4 + this.walkCycle) * 0.65;
      const targetY = Math.max(WORLD.waterLevel + 1.5, groundY) + hoverH;
      this.pos.y = THREE.MathUtils.lerp(this.pos.y, targetY, Math.min(1, dt * 5));
      if (this.glider) {
        this.glider.rotation.z = Math.sin(elapsed * 3.5 + this.walkCycle) * 0.14;
      }
    } else {
      const onWater = groundY < WORLD.waterLevel + 0.05;
      if (this.skiff) this.skiff.visible = onWater;
      const targetY = onWater ? WORLD.waterLevel + 0.08 : groundY;
      this.pos.y = THREE.MathUtils.lerp(this.pos.y, targetY, Math.min(1, dt * 11));
      this.walkCycle += dt * (onWater ? 3.5 : 9.5);
      const sw = onWater ? 0 : Math.sin(this.walkCycle) * 0.62;
      this.leftLeg.rotation.x = sw;
      this.rightLeg.rotation.x = -sw;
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

    this._buildRaiderCoveRaft();
  }

  _buildRaiderCoveRaft() {
    const camp = new THREE.Group();
    camp.position.set(RAIDER_COVE_CAMP.x, WORLD.waterLevel + 0.24, RAIDER_COVE_CAMP.z);

    const matWood = new THREE.MeshStandardMaterial({ color: '#825737', roughness: 0.9, flatShading: true });
    const matBanner = new THREE.MeshStandardMaterial({ color: '#d95d4c', roughness: 0.75, side: THREE.DoubleSide });
    const matRope = new THREE.MeshStandardMaterial({ color: '#e5c687', roughness: 0.9 });

    const deck = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.55, 8.2), matWood);
    deck.receiveShadow = true;
    camp.add(deck);

    // Corner bollards & pirate pennant mast
    for (const [bx, bz] of [[-4.1, -3.6], [4.1, -3.6], [-4.1, 3.6], [4.1, 3.6]]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.35, 6), matWood);
      post.position.set(bx, 0.75, bz);
      camp.add(post);
    }

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 5.4, 6), matWood);
    mast.position.set(-2.6, 2.8, -2.2);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.15), matBanner);
    flag.position.set(-1.3, 4.9, -2.2);
    const cageBase = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.55, 0.26, 8), matRope);
    cageBase.position.set(0, 0.4, 0);

    // Glowing stolen egg marker inside Raider Cove (only visible when an egg is stolen!)
    this.coveEggVisual = new THREE.Group();
    const eggShell = new THREE.Mesh(
      new THREE.SphereGeometry(0.46, 10, 8),
      new THREE.MeshStandardMaterial({ color: '#ffe6a3', emissive: '#ff9642', emissiveIntensity: 0.65, flatShading: true })
    );
    eggShell.scale.set(0.86, 1.18, 0.86);
    eggShell.position.y = 0.85;
    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 1.1, 14, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: '#ff8a65', transparent: true, opacity: 0.26, side: THREE.DoubleSide, depthWrite: false })
    );
    beacon.position.y = 7.2;
    this.coveEggVisual.add(eggShell, beacon);
    this.coveEggVisual.visible = false;

    camp.add(mast, flag, cageBase, this.coveEggVisual);
    this.campGroup = camp;
    this.group.add(camp);
  }

  setCoveEggVisible(visible) {
    if (this.coveEggVisual) this.coveEggVisual.visible = visible;
  }

  syncDefenses(defenses) {
    const matStone = new THREE.MeshStandardMaterial({ color: '#9ea3a6', roughness: 0.9, flatShading: true });
    const matWood = new THREE.MeshStandardMaterial({ color: '#8f623e', roughness: 0.9, flatShading: true });
    const matRoof = new THREE.MeshStandardMaterial({ color: '#d46848', roughness: 0.84, flatShading: true });
    const matCrystal = new THREE.MeshStandardMaterial({
      color: '#ffe07d',
      emissive: '#f5a638',
      emissiveIntensity: 0.95,
      roughness: 0.3,
      flatShading: true
    });

    for (const t of defenses.towers || []) {
      if (this.towerVisuals.has(t.id)) continue;
      const y = getTerrainHeight(t.x, t.z);
      const g = new THREE.Group();
      g.position.set(t.x, y, t.z);

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.25, 3.2, 7), matStone);
      base.position.y = 1.6;
      base.castShadow = this.shadowsEnabled;
      base.receiveShadow = true;
      const deck = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.15, 0.38, 7), matWood);
      deck.position.y = 3.25;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.48, 1.25, 7), matRoof);
      roof.position.y = 4.9;
      roof.castShadow = this.shadowsEnabled;
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), matCrystal);
      crystal.position.y = 3.95;

      g.add(base, deck, roof, crystal);
      g.userData = { crystal, fireCooldown: 0 };
      this.group.add(g);
      this.towerVisuals.set(t.id, g);
      this.colliders.push({ x: t.x, z: t.z, r: 1.25 });
    }

    for (const w of defenses.walls || []) {
      if (this.wallVisuals.has(w.id)) continue;
      const y = getTerrainHeight(w.x, w.z);
      const g = new THREE.Group();
      g.position.set(w.x, y, w.z);
      g.rotation.y = w.rotY || 0;

      const stoneBase = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.95, 0.72), matStone);
      stoneBase.position.y = 0.45;
      stoneBase.castShadow = this.shadowsEnabled;
      stoneBase.receiveShadow = true;
      g.add(stoneBase);

      for (let i = -2; i <= 2; i++) {
        const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.85, 5), matWood);
        stake.position.set(i * 0.72, 1.15, 0);
        stake.castShadow = this.shadowsEnabled;
        g.add(stake);
      }
      this.group.add(g);
      this.wallVisuals.set(w.id, g);
      this.colliders.push({ x: w.x, z: w.z, r: 1.15 });
    }
  }

  spawnElementalBurst(origin, elementId, radius = 4.5) {
    const elem = ELEMENTS[elementId] || ELEMENTS.fire;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.55, 0.14, 6, 16),
      new THREE.MeshBasicMaterial({ color: elem.accent, transparent: true, opacity: 0.85 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(origin.x, origin.y + 0.8, origin.z);
    this.group.add(ring);
    this.puffs.push({ mesh: ring, life: 0.55, maxLife: 0.55, maxScale: radius * 1.35, rise: 0.6 });
  }

  spawnCartoonBolt(fromPos, targetRaider, elementId, damage, slowSec = 0) {
    const elem = ELEMENTS[elementId] || ELEMENTS.light;
    const orb = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.28, 0),
      new THREE.MeshBasicMaterial({ color: elem.accent })
    );
    orb.position.copy(fromPos);
    this.group.add(orb);
    this.projectiles.push({
      mesh: orb,
      pos: fromPos.clone(),
      target: targetRaider,
      elementId,
      damage,
      slowSec,
      speed: 22.0,
      life: 2.2
    });
  }

  update(dt, elapsed, raiders, defenses, audio, onRaiderDefeated) {
    // Animate Sunstone Towers & auto-fire golden bolts at approaching raiders
    for (const t of defenses.towers || []) {
      const vis = this.towerVisuals.get(t.id);
      if (!vis) continue;
      vis.userData.crystal.rotation.y = elapsed * 2.1;
      vis.userData.crystal.position.y = 3.95 + Math.sin(elapsed * 2.8) * 0.14;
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
          const muzzle = new THREE.Vector3(t.x, vis.position.y + 4.0, t.z);
          this.spawnCartoonBolt(muzzle, best, 'light', COMBAT.towerDamage, 0.8);
          audio?.playAbilityCast();
        }
      }
    }

    // Update cartoon bolts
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
      const dist = diff.length();
      if (dist < 0.85) {
        const knock = diff.normalize();
        const defeated = p.target.takeCartoonHit(p.damage, knock, p.slowSec);
        this.spawnElementalBurst(p.pos, p.elementId, 1.9);
        audio?.playCartoonBoing();
        if (defeated) onRaiderDefeated?.(p.target);
        this.group.remove(p.mesh);
        this.projectiles.splice(i, 1);
      } else {
        p.pos.addScaledVector(diff.normalize(), p.speed * dt);
        p.mesh.position.copy(p.pos);
        p.mesh.rotation.y += dt * 8;
      }
    }

    // Update expanding puff rings
    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const pf = this.puffs[i];
      pf.life -= dt;
      if (pf.life <= 0) {
        this.group.remove(pf.mesh);
        pf.mesh.geometry.dispose();
        pf.mesh.material.dispose();
        this.puffs.splice(i, 1);
        continue;
      }
      const prog = 1 - pf.life / pf.maxLife;
      pf.mesh.scale.setScalar(0.5 + prog * pf.maxScale);
      pf.mesh.position.y += pf.rise * dt;
      pf.mesh.material.opacity = (1 - prog) * 0.85;
    }

    // Gentle ocean bob for Raider Cove raft
    if (this.campGroup) {
      this.campGroup.position.y = WORLD.waterLevel + 0.24 + Math.sin(elapsed * 1.4) * 0.06;
    }
  }

  dispose() {
    this.scene.remove(this.group);
    this.group.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) obj.material.dispose();
    });
  }
}
