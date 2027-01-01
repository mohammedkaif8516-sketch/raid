// @broodisle-phase5
import * as THREE from 'three';
import { COMBAT, DRAGON, WORLD } from '../config.js';
import { ELEMENTS, getGrowthStage, TEMPERAMENTS } from '../data/dragons.js';
import { getPaletteForGenes, HORN_STYLES, SIZE_GENES, WING_STYLES } from '../data/genes.js';
import { getSupportHeight } from '../world/terrain.js';
import { getHibernationNestById } from '../world/slumberRegion.js';

export class DragonEntity {
  constructor(record, shadowsEnabled, followIndex = 0) {
    this.record = record;
    if (typeof this.record.hp !== 'number') this.record.hp = 100;
    if (typeof this.record.maxHp !== 'number') this.record.maxHp = 100;
    if (typeof this.record.injured !== 'boolean') this.record.injured = false;

    this.shadowsEnabled = shadowsEnabled;
    this.followIndex = followIndex;
    this.group = new THREE.Group();

    const startX = record.pos?.x ?? WORLD.nestPosition.x;
    const startZ = record.pos?.z ?? WORLD.nestPosition.z + 1.2;
    this.pos = new THREE.Vector3(startX, getSupportHeight(startX, startZ, 2), startZ);
    this.yaw = 0;

    this.animState = 'idle';
    this.actionTimer = 0;
    this.walkPhase = 0;
    this.blinkTimer = 2.4;
    this.currentStageId = null;
    this.isMounted = false;
    this.flightFlapPhase = 0;
    this.abilityCooldown = 0;
    this.autoAttackCooldown = 0;
    this.fxParticles = [];

    this._buildRig();
    this._buildFxParticles();
    this.group.position.copy(this.pos);
  }

  _buildRig() {
    if (this.rig) this.group.remove(this.rig);

    const stage = getGrowthStage(this.record.xp);
    this.currentStageId = stage.id;

    const genes = this.record.genes;
    const palette = getPaletteForGenes(genes);
    const elem = ELEMENTS[this.record.element] || ELEMENTS.fire;
    const wingSpec = WING_STYLES[genes.wingStyle] || WING_STYLES.rounded;
    const hornSpec = HORN_STYLES[genes.hornStyle] || HORN_STYLES.nub;
    const sizeSpec = SIZE_GENES[genes.sizeId] || SIZE_GENES.standard;

    const matPrimary = new THREE.MeshStandardMaterial({ color: palette.primary, roughness: 0.7, metalness: 0.04, flatShading: true });
    const matBelly = new THREE.MeshStandardMaterial({ color: palette.belly, roughness: 0.82, flatShading: true });
    const matWing = new THREE.MeshStandardMaterial({
      color: genes.mutation === 'iridescent_wings' ? elem.accent : palette.wing,
      emissive: genes.mutation === 'iridescent_wings' ? elem.emissive : '#000000',
      emissiveIntensity: genes.mutation === 'iridescent_wings' ? 0.28 : 0,
      roughness: 0.56,
      side: THREE.DoubleSide,
      flatShading: true
    });
    const matAccent = new THREE.MeshStandardMaterial({
      color: genes.mutation === 'golden_crest' ? '#ffd166' : palette.accent,
      emissive: genes.mutation === 'golden_crest' ? '#e59a2e' : '#000000',
      emissiveIntensity: genes.mutation === 'golden_crest' ? 0.25 : 0,
      roughness: 0.52,
      flatShading: true
    });
    const matEye = new THREE.MeshStandardMaterial({ color: palette.eye, roughness: 0.18 });
    const matWhite = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.2 });

    this.rig = new THREE.Group();
    this.rig.scale.setScalar(stage.scale * sizeSpec.scaleMul);
    this.group.add(this.rig);

    this.bodyPivot = new THREE.Group();
    this.bodyPivot.position.y = 0.68;
    this.rig.add(this.bodyPivot);

    const torso = new THREE.Mesh(new THREE.IcosahedronGeometry(0.58, 1), matPrimary);
    torso.scale.set(0.92, 0.86, 1.32);
    torso.castShadow = this.shadowsEnabled;
    this.bodyPivot.add(torso);

    const chest = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 1), matBelly);
    chest.position.set(0, -0.12, 0.16);
    chest.scale.set(0.88, 0.74, 1.18);
    this.bodyPivot.add(chest);

    for (let i = 0; i < 4; i++) {
      const ridge = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.21, 5), matAccent);
      ridge.position.set(0, 0.49 - i * 0.04, 0.34 - i * 0.28);
      ridge.rotation.x = -0.32;
      this.bodyPivot.add(ridge);
    }

    if (genes.mutation === 'starlight_speckles') {
      const speckMat = new THREE.MeshBasicMaterial({ color: '#fff7c2' });
      const speckGeo = new THREE.OctahedronGeometry(0.055, 0);
      for (const [sx, sy, sz] of [[-0.36, 0.24, 0.18], [0.36, 0.24, 0.18], [-0.42, 0.14, -0.22], [0.42, 0.14, -0.22], [0, 0.42, -0.52]]) {
        const sp = new THREE.Mesh(speckGeo, speckMat);
        sp.position.set(sx, sy, sz);
        this.bodyPivot.add(sp);
      }
    }

    this.saddleAnchor = new THREE.Object3D();
    this.saddleAnchor.position.set(0, 0.56, 0.06);
    this.bodyPivot.add(this.saddleAnchor);

    if (stage.canRide) {
      const matSaddle = new THREE.MeshStandardMaterial({ color: '#7d4c2d', roughness: 0.85, flatShading: true });
      const matTrim = new THREE.MeshStandardMaterial({ color: '#f0c25b', roughness: 0.55, flatShading: true });
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.62), matSaddle);
      seat.position.set(0, 0.47, 0.04);
      const backRest = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.24, 0.12), matSaddle);
      backRest.position.set(0, 0.6, -0.24);
      const trim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.045, 5, 10), matTrim);
      trim.rotation.x = Math.PI / 2;
      trim.scale.set(1.0, 0.82, 1.0);
      trim.position.set(0, 0.12, 0.04);
      this.bodyPivot.add(seat, backRest, trim);
    }

    this.headPivot = new THREE.Group();
    this.headPivot.position.set(0, 0.32, 0.64);
    this.headPivot.scale.setScalar(stage.headScale);
    this.bodyPivot.add(this.headPivot);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 0.44, 7), matPrimary);
    neck.position.set(0, 0.06, 0.02);
    neck.rotation.x = 0.38;
    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.39, 1), matPrimary);
    head.position.set(0, 0.28, 0.22);
    head.scale.set(1.06, 0.92, 1.08);
    head.castShadow = this.shadowsEnabled;
    const snout = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 1), matPrimary);
    snout.position.set(0, 0.21, 0.55);
    snout.scale.set(1.06, 0.74, 0.98);
    const jaw = new THREE.Mesh(new THREE.IcosahedronGeometry(0.19, 1), matBelly);
    jaw.position.set(0, 0.11, 0.47);
    jaw.scale.set(0.96, 0.5, 0.92);
    this.headPivot.add(neck, head, snout, jaw);

    for (const side of [-1, 1]) {
      const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.028, 5, 4), matEye);
      nostril.position.set(side * 0.09, 0.25, 0.74);
      const cheek = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.18, 5), matAccent);
      cheek.position.set(side * 0.36, 0.2, 0.18);
      cheek.rotation.z = -side * 1.15;
      cheek.rotation.y = side * 0.3;
      this.headPivot.add(nostril, cheek);
    }

    if (genes.mutation === 'golden_crest') {
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.032, 6, 14),
        new THREE.MeshBasicMaterial({ color: '#ffe07d' })
      );
      halo.rotation.x = Math.PI / 2 - 0.25;
      halo.position.set(0, 0.68, 0.18);
      this.headPivot.add(halo);
    }

    // Gentle dizzy stars when resting from a cartoon bonk
    this.restStars = new THREE.Group();
    this.restStars.position.set(0, 0.85, 0.22);
    this.restStars.visible = Boolean(this.record.injured);
    const starGeo = new THREE.OctahedronGeometry(0.08, 0);
    const starMat = new THREE.MeshBasicMaterial({ color: '#ffe580' });
    for (let i = 0; i < 3; i++) {
      const st = new THREE.Mesh(starGeo, starMat);
      const a = (i / 3) * Math.PI * 2;
      st.position.set(Math.cos(a) * 0.32, 0, Math.sin(a) * 0.32);
      this.restStars.add(st);
    }
    this.headPivot.add(this.restStars);

    this.eyes = [];
    for (const side of [-1, 1]) {
      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(side * 0.22, 0.34, 0.47);
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), matEye);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.033, 6, 5), matWhite);
      glint.position.set(side * 0.026, 0.034, 0.066);
      eyeGroup.add(iris, glint);
      this.headPivot.add(eyeGroup);
      this.eyes.push(eyeGroup);
    }

    for (const side of [-1, 1]) {
      const hornGroup = new THREE.Group();
      hornGroup.position.set(side * 0.18, 0.54, 0.1);
      hornGroup.rotation.set(-0.55, 0, -side * 0.32);
      const hMain = new THREE.Mesh(new THREE.ConeGeometry(0.072, hornSpec.length, 6), matAccent);
      hMain.position.y = hornSpec.length * 0.5;
      hornGroup.add(hMain);
      if (genes.hornStyle === 'antler') {
        const branch = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.26, 5), matAccent);
        branch.position.set(side * 0.09, hornSpec.length * 0.55, 0);
        branch.rotation.z = -side * 0.72;
        hornGroup.add(branch);
      } else if (genes.hornStyle === 'curved') {
        hornGroup.rotation.x = -0.95;
      } else if (genes.hornStyle === 'crown') {
        const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), matAccent);
        crest.position.set(-side * 0.11, 0.14, 0.04);
        hornGroup.add(crest);
      }
      this.headPivot.add(hornGroup);
    }

    this.leftWingPivot = new THREE.Group();
    this.leftWingPivot.position.set(-0.4, 0.28, 0.08);
    this.rightWingPivot = new THREE.Group();
    this.rightWingPivot.position.set(0.4, 0.28, 0.08);

    const buildWingMesh = (side) => {
      const wGroup = new THREE.Group();
      const span = 0.94 * wingSpec.spanMul * stage.wingScale;
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.072, span * 0.88, 5), matPrimary);
      arm.rotation.z = side * Math.PI * 0.5;
      arm.position.set(side * span * 0.42, 0.08, -0.04);
      wGroup.add(arm);

      for (const ribFrac of [0.35, 0.65]) {
        const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.44, 4), matPrimary);
        rib.rotation.x = Math.PI * 0.5;
        rib.position.set(side * span * ribFrac, 0.07, -0.24);
        wGroup.add(rib);
      }

      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      if (wingSpec.tipShape === 'pointed') {
        shape.lineTo(span, 0.24);
        shape.lineTo(span * 0.72, -0.44);
        shape.lineTo(span * 0.35, -0.26);
        shape.lineTo(0, -0.48);
      } else if (wingSpec.tipShape === 'facet') {
        shape.lineTo(span * 0.96, 0.16);
        shape.lineTo(span * 0.82, -0.4);
        shape.lineTo(span * 0.28, -0.46);
        shape.lineTo(0, -0.34);
      } else if (wingSpec.tipShape === 'layered') {
        shape.quadraticCurveTo(span * 0.6, 0.38, span * 1.04, 0.06);
        shape.lineTo(span * 0.82, -0.24);
        shape.lineTo(span * 0.64, -0.46);
        shape.lineTo(span * 0.34, -0.32);
        shape.lineTo(0, -0.42);
      } else {
        shape.quadraticCurveTo(span * 0.65, 0.34, span, 0.04);
        shape.quadraticCurveTo(span * 0.85, -0.48, span * 0.42, -0.38);
        shape.quadraticCurveTo(span * 0.18, -0.52, 0, -0.36);
      }
      shape.closePath();

      const memGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.032, bevelEnabled: false });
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
    if (genes.tailStyle === 'tuft') tipMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.19, 0), matAccent);
    else if (genes.tailStyle === 'fin') tipMesh = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.3, 0.36), matWing);
    else if (genes.tailStyle === 'star') tipMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), matAccent);
    else {
      tipMesh = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.3, 4), matAccent);
      tipMesh.rotation.x = -Math.PI * 0.5;
    }
    tipMesh.position.set(0, 0.04, -0.56);
    this.tailTipPivot.add(tipMesh);

    const legGeo = new THREE.CapsuleGeometry(0.13, 0.26, 4, 6);
    this.legs = [];
    for (const [lx, ly, lz] of [[-0.32, -0.44, 0.38], [0.32, -0.44, 0.38], [-0.34, -0.44, -0.34], [0.34, -0.44, -0.34]]) {
      const leg = new THREE.Mesh(legGeo, matPrimary);
      leg.position.set(lx, ly, lz);
      leg.castShadow = this.shadowsEnabled;
      this.bodyPivot.add(leg);
      this.legs.push(leg);
    }

    this._attachAccessory();
    this._attachZzzSprites();
  }

  _attachZzzSprites() {
    this.zzzSprites = [];
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.font = 'bold 46px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = '#2d2238';
      ctx.lineWidth = 7;
      ctx.strokeText('Z', 32, 34);
      ctx.fillStyle = '#fff5b8';
      ctx.fillText('Z', 32, 34);
    }
    const tex = new THREE.CanvasTexture(canvas);
    for (let i = 0; i < 3; i++) {
      const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.9, depthWrite: false });
      const sp = new THREE.Sprite(mat);
      sp.visible = false;
      this.group.add(sp);
      this.zzzSprites.push({ sprite: sp, phase: i / 3 });
    }
  }

  _attachAccessory() {
    const acc = this.record.accessory || 'none';
    if (acc === 'none' || !this.headPivot) return;

    if (acc === 'explorer_scarf') {
      const scarfMat = new THREE.MeshStandardMaterial({ color: '#e66c4f', roughness: 0.8, flatShading: true });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.08, 6, 12), scarfMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, 0.06, 0.02);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.06), scarfMat);
      tail.position.set(0.22, -0.1, -0.12);
      tail.rotation.z = 0.25;
      this.headPivot.add(ring, tail);
    } else if (acc === 'cloud_goggles') {
      const strapMat = new THREE.MeshStandardMaterial({ color: '#5c3c28', roughness: 0.85 });
      const lensMat = new THREE.MeshStandardMaterial({ color: '#9be7f2', emissive: '#3b9eb5', emissiveIntensity: 0.35, roughness: 0.2 });
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.035, 5, 14), strapMat);
      strap.rotation.x = Math.PI / 2 - 0.15;
      strap.position.set(0, 0.44, 0.22);
      for (const side of [-1, 1]) {
        const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 8), lensMat);
        lens.rotation.x = Math.PI / 2;
        lens.position.set(side * 0.16, 0.46, 0.54);
        this.headPivot.add(lens);
      }
      this.headPivot.add(strap);
    } else if (acc === 'starlight_halo') {
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.3, 0.038, 6, 16),
        new THREE.MeshBasicMaterial({ color: '#d8c2ff' })
      );
      halo.rotation.x = Math.PI / 2 - 0.2;
      halo.position.set(0, 0.78, 0.16);
      this.headPivot.add(halo);
    } else if (acc === 'captains_bandana') {
      const bandMat = new THREE.MeshStandardMaterial({ color: '#c94b38', roughness: 0.8, flatShading: true });
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.42), bandMat);
      cap.position.set(0, 0.34, 0.2);
      this.headPivot.add(cap);
    } else if (acc === 'sun_crown') {
      const crownMat = new THREE.MeshStandardMaterial({ color: '#ffd166', emissive: '#e59a2e', emissiveIntensity: 0.35, roughness: 0.35, metalness: 0.3, flatShading: true });
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.24, 0.14, 8), crownMat);
      band.position.set(0, 0.66, 0.2);
      this.headPivot.add(band);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 4), crownMat);
        tip.position.set(Math.cos(a) * 0.22, 0.78, 0.2 + Math.sin(a) * 0.22);
        this.headPivot.add(tip);
      }
    }
  }

  setAccessory(accId) {
    this.record.accessory = accId || 'none';
    this._buildRig();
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

  // Dragons never die: reaching 0 HP puts them into a cozy resting recovery state
  takeCartoonBonk(amount, audio) {
    const r = this.record;
    if (r.injured) return false;
    r.hp = Math.max(0, (r.hp ?? 100) - amount);
    this.spawnReactionFx('#ffe066');
    audio?.playCartoonBoing();
    if (r.hp <= 0) {
      r.injured = true;
      r.resting = true;
      this.animState = 'sleep';
      this.restStars.visible = true;
      return true;
    }
    return false;
  }

  castAbility(hostiles, defensesFx, audio, allDragonEntities, onRaiderDefeated) {
    const r = this.record;
    if (r.injured) return { ok: false, reason: `${r.name} is resting and recovering!` };
    if (this.abilityCooldown > 0) return { ok: false, reason: `Recharging (${this.abilityCooldown.toFixed(1)}s)` };

    const stage = getGrowthStage(r.xp);
    const stageMul = stage.id === 'elder' ? 1.5 : stage.id === 'adult' ? 1.25 : stage.id === 'juvenile' ? 1.0 : 0.78;
    const elemId = r.element || 'fire';
    const elem = ELEMENTS[elemId] || ELEMENTS.fire;

    this.abilityCooldown = COMBAT.abilityCooldown;
    this.actionTimer = 0.7;
    if (!this.isMounted) this.animState = 'play';
    defensesFx.spawnElementalBurst(this.pos, elemId, 5.2);
    this.spawnReactionFx(elem.accent);
    audio?.playAbilityCast();

    // Light / Earth give supportive buffs to nearby dragons
    if (elemId === 'light' || elemId === 'earth') {
      for (const ally of allDragonEntities) {
        ally.record.hp = Math.min(ally.record.maxHp || 100, (ally.record.hp || 100) + 28);
        ally.record.stamina = Math.min(100, (ally.record.stamina || 100) + 25);
        ally.spawnReactionFx(elem.accent);
      }
    }

    const baseDamage = Math.round(COMBAT.abilityBaseDamage * stageMul);
    const slowSec = elemId === 'frost' ? 4.5 : elemId === 'water' ? 3.0 : 1.0;
    const range = COMBAT.abilityRange + (this.isMounted ? 6 : 0);

    let hits = 0;
    for (const raider of hostiles) {
      const dist = this.pos.distanceTo(raider.pos);
      if (dist <= range) {
        const knock = raider.pos.clone().sub(this.pos).setY(0).normalize();
        const defeated = raider.takeCartoonHit(baseDamage, knock, slowSec);
        hits++;
        if (defeated) onRaiderDefeated?.(raider);
      }
    }

    // If no raider was close enough for AoE, fire a homing elemental spark bolt at nearest hostile within 28m
    if (hits === 0 && hostiles.length > 0) {
      let nearest = null;
      let bestD = 28;
      for (const raider of hostiles) {
        const d = this.pos.distanceTo(raider.pos);
        if (d < bestD) {
          bestD = d;
          nearest = raider;
        }
      }
      if (nearest) {
        const origin = this.pos.clone().add(new THREE.Vector3(0, 1.2, 0));
        defensesFx.spawnCartoonBolt(origin, nearest, elemId, baseDamage, slowSec);
        hits = 1;
      }
    }

    r.xp += hits > 0 ? 12 : 4;
    return { ok: true, abilityName: elem.abilityName, hits };
  }

  setMounted(mounted) {
    this.isMounted = mounted;
    if (mounted) {
      this.record.resting = false;
      this.animState = 'fly';
      this.actionTimer = 0;
    } else {
      this.animState = 'idle';
      this.group.rotation.set(0, this.yaw, 0);
    }
  }

  getSaddleWorldPosition(out = new THREE.Vector3()) {
    this.group.updateMatrixWorld(true);
    return this.saddleAnchor.getWorldPosition(out);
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
      r.hp = Math.min(r.maxHp || 100, (r.hp || 100) + 22);
      if (r.injured && r.hp >= 60) {
        r.injured = false;
        r.resting = false;
        this.restStars.visible = false;
      }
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
    } else if (type === 'train') {
      this.animState = 'play';
      this.actionTimer = 1.9;
      r.xp += DRAGON.trainXpGain || 45;
      r.bond = Math.min(100, r.bond + 12);
      r.mood = Math.min(100, r.mood + 10);
      r.hunger = Math.max(10, r.hunger - 9);
      if (r.bond > 45) r.temperament = 'Brave';
      this.spawnReactionFx('#ffe066');
      audio?.playDragonChirp(0.95);
    } else if (type === 'sleep') {
      this.animState = 'sleep';
      this.actionTimer = 0;
      r.stamina = Math.min(100, r.stamina + 25);
      this.spawnReactionFx('#d9c2ff');
      audio?.playDragonPurr();
    }

    const newStage = getGrowthStage(r.xp);
    if (newStage.id !== this.currentStageId) {
      this._buildRig();
      this.spawnReactionFx('#ffe066');
      audio?.playHatchFanfare();
      return newStage;
    }
    return null;
  }

  updateMountedFlight(dt, elapsed, flightState) {
    if (this.abilityCooldown > 0) this.abilityCooldown = Math.max(0, this.abilityCooldown - dt);
    const { flapping, boosting, pitch, roll, speedRatio, settling = false } = flightState;
    this.group.position.copy(this.pos);
    this.group.rotation.order = 'YXZ';
    this.group.rotation.set(pitch, this.yaw, roll);

    if (settling) {
      this.leftWingPivot.rotation.z = THREE.MathUtils.lerp(this.leftWingPivot.rotation.z, -0.34, dt * 9);
      this.rightWingPivot.rotation.z = THREE.MathUtils.lerp(this.rightWingPivot.rotation.z, 0.34, dt * 9);
      this.bodyPivot.position.y = THREE.MathUtils.lerp(this.bodyPivot.position.y, 0.68, dt * 9);
    } else if (flapping) {
      this.flightFlapPhase += dt * (boosting ? 11.5 : 8.2);
      const beat = Math.sin(this.flightFlapPhase);
      const wingAngle = 0.08 + beat * 0.72;
      this.leftWingPivot.rotation.z = THREE.MathUtils.lerp(this.leftWingPivot.rotation.z, -wingAngle, dt * 14);
      this.rightWingPivot.rotation.z = THREE.MathUtils.lerp(this.rightWingPivot.rotation.z, wingAngle, dt * 14);
      this.bodyPivot.position.y = 0.68 - beat * 0.08;
    } else {
      const glideAngle = 0.14 + Math.sin(elapsed * 2.4) * 0.06;
      this.leftWingPivot.rotation.z = THREE.MathUtils.lerp(this.leftWingPivot.rotation.z, -glideAngle, dt * 7);
      this.rightWingPivot.rotation.z = THREE.MathUtils.lerp(this.rightWingPivot.rotation.z, glideAngle, dt * 7);
      this.bodyPivot.position.y = THREE.MathUtils.lerp(this.bodyPivot.position.y, 0.68, dt * 7);
    }

    const legTarget = settling ? 0 : 1.05;
    for (const leg of this.legs) leg.rotation.x = THREE.MathUtils.lerp(leg.rotation.x, legTarget, dt * 10);
    this.headPivot.rotation.x = THREE.MathUtils.lerp(this.headPivot.rotation.x, -0.08 - pitch * 0.4, dt * 8);
    this.headPivot.rotation.y = THREE.MathUtils.lerp(this.headPivot.rotation.y, -roll * 0.55, dt * 8);
    const tailWave = Math.sin(elapsed * (4.5 + speedRatio * 4)) * 0.18;
    this.tailPivot.rotation.y = tailWave - roll * 0.35;
    this.tailTipPivot.rotation.y = tailWave * 1.4;
    this._updateFx(dt);
  }

  _updateFx(dt) {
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
  }

  update(dt, elapsed, player, nestWorldPos, colliders, allDragonEntities = [], hostiles = [], defensesFx = null, audio = null, onRaiderDefeated = null) {
    const r = this.record;
    if (r.breedCooldown > 0) r.breedCooldown = Math.max(0, r.breedCooldown - dt);
    if (this.abilityCooldown > 0) this.abilityCooldown = Math.max(0, this.abilityCooldown - dt);
    if (this.autoAttackCooldown > 0) this.autoAttackCooldown = Math.max(0, this.autoAttackCooldown - dt);
    if (this.isMounted) return;
    if (this.record.hibernatingNestId) {
      const nest = getHibernationNestById(this.record.hibernatingNestId);
      if (nest) {
        this.pos.set(nest.worldPos.x, nest.worldPos.y, nest.worldPos.z);
        this.group.position.copy(this.pos);
        const breath = 1 + Math.sin(elapsed * 1.4) * 0.035;
        this.bodyPivot.position.y = 0.28;
        this.bodyPivot.scale.set(1.04, 0.88 * breath, 1.04);
        if (this.wingLeft) this.wingLeft.rotation.z = -0.55;
        if (this.wingRight) this.wingRight.rotation.z = 0.55;
        if (this.headPivot) this.headPivot.rotation.x = 0.35 + Math.sin(elapsed * 1.4) * 0.04;
      }
      if (this.zzzSprites) {
        for (const z of this.zzzSprites) {
          const t = (elapsed * 0.42 + z.phase) % 1;
          z.sprite.visible = true;
          z.sprite.position.set(
            Math.sin(t * Math.PI * 2 + z.phase * 5) * 0.25,
            1.45 + t * 1.65,
            0.2
          );
          const sc = 0.28 + t * 0.38;
          z.sprite.scale.set(sc, sc, 1);
          z.sprite.material.opacity = Math.sin(t * Math.PI) * 0.95;
        }
      }
      // Stats stay 100% constant while hibernating!
      return;
    } else if (this.zzzSprites) {
      for (const z of this.zzzSprites) z.sprite.visible = false;
      this.bodyPivot.scale.set(1, 1, 1);
    }

    r.hunger = Math.max(10, r.hunger - (DRAGON.hungerDecayPerMin / 60) * dt);
    r.mood = Math.max(15, r.mood - (DRAGON.moodDecayPerMin / 60) * dt);

    // Gentle HP recovery (faster when resting or injured; dragons never die)
    const regenRate = r.injured || r.resting ? COMBAT.injuredRegenPerSec : 2.2;
    r.hp = Math.min(r.maxHp || 100, (r.hp ?? 100) + regenRate * dt);
    if (r.resting) r.stamina = Math.min(100, r.stamina + dt * 6);
    if (r.injured && r.hp >= 65) {
      r.injured = false;
      r.resting = false;
      this.animState = 'idle';
      this.restStars.visible = false;
      this.spawnReactionFx('#9be7f2');
    }
    if (this.restStars.visible) this.restStars.rotation.y = elapsed * 4.5;

    // Combat AI targeting based on Order (Attack / Guard / Follow)
    let combatTarget = null;
    if (!r.injured && !r.resting && hostiles.length > 0) {
      const anchor = r.order === 'Guard' && nestWorldPos ? nestWorldPos : player.pos;
      const detectRange = r.order === 'Attack' ? 54 : r.order === 'Guard' ? 28 : 16;
      let bestDist = detectRange;
      for (const h of hostiles) {
        const d = Math.hypot(h.pos.x - anchor.x, h.pos.z - anchor.z);
        if (d < bestDist) {
          bestDist = d;
          combatTarget = h;
        }
      }
    }

    let isMoving = false;
    if (this.actionTimer > 0) {
      this.actionTimer = Math.max(0, this.actionTimer - dt);
      if (this.actionTimer === 0 && !r.resting) this.animState = 'idle';
    } else if (r.resting || r.injured) {
      this.animState = 'sleep';
    } else if (combatTarget && defensesFx) {
      const dx = combatTarget.pos.x - this.pos.x;
      const dz = combatTarget.pos.z - this.pos.z;
      const dist = Math.hypot(dx, dz);
      const targetYaw = Math.atan2(dx, dz);
      let diff = targetYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * Math.min(1, dt * 10);

      if (dist > 6.5) {
        isMoving = true;
        this.animState = 'walk';
        this.pos.x += (dx / dist) * DRAGON.sprintSpeed * dt;
        this.pos.z += (dz / dist) * DRAGON.sprintSpeed * dt;
      } else {
        this.animState = 'idle';
      }

      if (dist < 11.5 && this.autoAttackCooldown <= 0) {
        this.autoAttackCooldown = COMBAT.dragonAttackCooldown;
        const stage = getGrowthStage(r.xp);
        const dmg = Math.round(COMBAT.dragonBaseDamage * (stage.id === 'elder' ? 1.5 : stage.id === 'adult' ? 1.25 : 0.9));
        const origin = this.pos.clone().add(new THREE.Vector3(0, 1.15, 0));
        defensesFx.spawnCartoonBolt(origin, combatTarget, r.element || 'fire', dmg, r.element === 'frost' ? 2.5 : 0.6);
        audio?.playDragonChirp(1.05);
      }
    } else {
      const slotAngle = this.followIndex * 1.35 + 0.6;
      // @fix-dragon-follow-dist
      const ringR = r.order === 'Guard' ? 4.2 : 5.2 + (this.followIndex % 3) * 1.4;
      const baseTarget = r.order === 'Guard' && nestWorldPos ? nestWorldPos : player.pos;
      const tx = baseTarget.x + Math.cos(slotAngle) * ringR;
      const tz = baseTarget.z + Math.sin(slotAngle) * ringR;

      const dx = tx - this.pos.x;
      const dz = tz - this.pos.z;
      const dist = Math.hypot(dx, dz);

      if (dist > 3.2 || (this.animState === 'walk' && dist > 2.2)) {
        isMoving = true;
        this.animState = 'walk';
        const spd = dist > 8.0 ? DRAGON.sprintSpeed : DRAGON.moveSpeed;
        this.pos.x += (dx / dist) * spd * dt;
        this.pos.z += (dz / dist) * spd * dt;
        const targetYaw = Math.atan2(dx, dz);
        let diff = targetYaw - this.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.yaw += diff * Math.min(1, dt * 8);
      } else {
        this.animState = 'idle';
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

    for (const other of allDragonEntities) {
      if (other === this || other.isMounted) continue;
      const dx = this.pos.x - other.pos.x;
      const dz = this.pos.z - other.pos.z;
      const d = Math.hypot(dx, dz);
      if (d < 1.65 && d > 0.001) {
        const push = ((1.65 - d) / d) * 0.5;
        this.pos.x += dx * push;
        this.pos.z += dz * push;
      }
    }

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

    const groundY = Math.max(WORLD.waterLevel + 0.08, getSupportHeight(this.pos.x, this.pos.z, this.pos.y));
    this.pos.y = THREE.MathUtils.lerp(this.pos.y, groundY, Math.min(1, dt * 12));
    r.pos = { x: Number(this.pos.x.toFixed(2)), z: Number(this.pos.z.toFixed(2)) };

    this._animate(dt, elapsed, isMoving);
    this._updateFx(dt);

    this.group.position.copy(this.pos);
    this.group.rotation.y = this.yaw;
  }

  _animate(dt, elapsed, isMoving) {
    this.blinkTimer -= dt;
    let eyeScaleY = 1;
    if (this.animState === 'sleep') eyeScaleY = 0.16;
    else if (this.animState === 'pet') eyeScaleY = 0.35;
    else if (this.blinkTimer < 0.12) {
      eyeScaleY = 0.15;
      if (this.blinkTimer <= 0) this.blinkTimer = 2.6 + Math.random() * 2.5;
    }
    for (const eye of this.eyes) eye.scale.y = THREE.MathUtils.lerp(eye.scale.y, eyeScaleY, dt * 18);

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
