// @broodisle-phase5
import * as THREE from 'three';
import { COMBAT, LIMITS, WORLD } from '../config.js';
import { DIFFICULTIES, RAID_APPROACHES, RAID_WAVES, RAIDER_COVE_CAMP } from '../data/raids.js';
import { RaiderEntity } from '../entities/raiders.js';
import { getTerrainHeight } from '../world/terrain.js';

export class InvasionManager {
  constructor(scene, shadowsEnabled) {
    this.scene = scene;
    this.shadowsEnabled = shadowsEnabled;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.phase = 'calm'; // 'calm' | 'warning' | 'active'
    this.warningTimer = 0;
    this.currentApproach = RAID_APPROACHES[0];
    this.currentWaveTitle = '';
    this.raiders = [];
    this.campGuards = [];
    this.totalInWave = 0;
  }

  getDifficulty(state) {
    return DIFFICULTIES[state.settings.difficulty] || DIFFICULTIES.normal;
  }

  startWarning(state, audio, onToast) {
    if (this.phase !== 'calm') return false;
    const diff = this.getDifficulty(state);
    this.phase = 'warning';
    const lhMul = state.world.upgrades?.includes('lighthouse') ? 2.0 : 1.0;
    this.warningTimer = diff.warningSeconds * lhMul;
    this.currentApproach = RAID_APPROACHES[Math.floor(Math.random() * RAID_APPROACHES.length)];
    const waveDef = RAID_WAVES[state.world.raid.waveNumber % RAID_WAVES.length];
    this.currentWaveTitle = waveDef.title;

    audio?.setRaidMode('warning');
    audio?.playRaidHorn();
    onToast?.(`⚠️ Raid Warning! ${waveDef.title} approaching from ${this.currentApproach.name} in ${Math.round(this.warningTimer)}s!`);
    return true;
  }

  _spawnWave(state, audio, onToast) {
    const diff = this.getDifficulty(state);
    const waveDef = RAID_WAVES[state.world.raid.waveNumber % RAID_WAVES.length];
    this.phase = 'active';
    this.clearActiveRaiders();

    let spawned = 0;
    for (const unit of waveDef.units) {
      const scaledCount = Math.max(1, Math.round(unit.count * diff.raiderCountMul));
      for (let i = 0; i < scaledCount; i++) {
        if (spawned >= LIMITS.maxRaidSize) break;
        const spreadA = (spawned / Math.max(1, LIMITS.maxRaidSize)) * Math.PI * 2;
        const sx = this.currentApproach.x + Math.cos(spreadA) * (4 + (i % 3) * 3.5);
        const sz = this.currentApproach.z + Math.sin(spreadA) * (4 + (i % 3) * 3.5);
        const sy = unit.type === 'sky_glider' ? 16 : Math.max(WORLD.waterLevel + 0.1, getTerrainHeight(sx, sz));
        const spawnVec = new THREE.Vector3(sx, sy, sz);
        const escapeVec = new THREE.Vector3(this.currentApproach.x * 1.15, sy, this.currentApproach.z * 1.15);

        const raider = new RaiderEntity(unit.type, spawnVec, escapeVec, diff, this.shadowsEnabled, false);
        this.group.add(raider.group);
        this.raiders.push(raider);
        spawned++;
      }
    }

    this.totalInWave = this.raiders.length;
    audio?.setRaidMode('raid');
    audio?.playRaidHorn();
    onToast?.(`⚔️ ${waveDef.title} arrived (${this.totalInWave} raiders)! Defend your nests & village!`);
  }

  syncRecoveryCamp(state) {
    const stolen = state.world.raid.stolenEggIds || [];
    if (stolen.length === 0) {
      this._clearCampGuards();
      return;
    }
    if (this.campGuards.length > 0) return;

    const diff = this.getDifficulty(state);
    const guardOffsets = [
      { type: 'skiff_scout', ox: -2.4, oz: 2.0 },
      { type: 'net_runner', ox: 2.6, oz: -1.8 },
      { type: 'sky_glider', ox: 0, oz: -3.2 }
    ];
    for (const g of guardOffsets) {
      const sx = RAIDER_COVE_CAMP.x + g.ox;
      const sz = RAIDER_COVE_CAMP.z + g.oz;
      const pos = new THREE.Vector3(sx, g.type === 'sky_glider' ? 4.5 : WORLD.waterLevel + 0.55, sz);
      const ent = new RaiderEntity(g.type, pos, pos, diff, this.shadowsEnabled, true);
      this.group.add(ent.group);
      this.campGuards.push(ent);
    }
  }

  _clearCampGuards() {
    for (const g of this.campGuards) this.group.remove(g.group);
    this.campGuards = [];
  }

  clearActiveRaiders() {
    for (const r of this.raiders) this.group.remove(r.group);
    this.raiders = [];
  }

  getAllHostiles() {
    return [...this.raiders, ...this.campGuards].filter((r) => r.state !== 'done' && r.state !== 'retreat_puff');
  }

  handleRaiderDefeated(raider, state, onEggSaved) {
    if (raider.carryingEggId) {
      const egg = state.eggs.find((e) => e.id === raider.carryingEggId);
      if (egg) {
        egg.location = 'nest';
        egg.nestId = egg.previousNestId || 'nest_hearth';
        onEggSaved?.(egg);
      }
      raider.setCarryingEgg(null);
    }
  }

  update(dt, elapsed, state, camera, village, dragonEntities, defensesFx, audio, callbacks) {
    const raidState = state.world.raid;
    const hasDragonsOrEggs = state.dragons.length > 0 || state.eggs.some((e) => e.location === 'nest');

    // Keep Raider Cove recovery camp synced when any egg is stolen
    const stolenList = raidState.stolenEggIds || [];
    defensesFx.setCoveEggVisible(stolenList.length > 0);
    if (stolenList.length > 0) {
      this.syncRecoveryCamp(state);
    }

    // Automatic scheduled raid on raid days (only after player has started hatching/raising)
    if (this.phase === 'calm' && hasDragonsOrEggs && state.world.day >= raidState.nextRaidDay) {
      this.startWarning(state, audio, callbacks.onToast);
    }

    if (this.phase === 'warning') {
      this.warningTimer -= dt;
      if (this.warningTimer <= 0) {
        this._spawnWave(state, audio, callbacks.onToast);
      }
    }

    // Update active invasion raiders
    if (this.phase === 'active') {
      const villageCenter = new THREE.Vector3(0, 1.3, 0);
      const nestEggs = state.eggs.filter((e) => !e.hatched && e.location === 'nest');
      const wallReduction = Math.min(0.55, (state.world.defenses.walls?.length || 0) * 0.12);

      for (const r of this.raiders) {
        if (r.state === 'done') continue;

        let targetPos = villageCenter;
        let targetEgg = null;

        if (r.state === 'flee_with_egg') {
          targetPos = r.escapePos;
          if (Math.hypot(r.pos.x - r.escapePos.x, r.pos.z - r.escapePos.z) < 5.5) {
            // Raider escaped with the stolen egg -> move egg to Raider Cove for recovery raid!
            const stolenId = r.carryingEggId;
            const egg = state.eggs.find((e) => e.id === stolenId);
            if (egg) {
              egg.location = 'stolen';
              if (!raidState.stolenEggIds.includes(stolenId)) {
                raidState.stolenEggIds.push(stolenId);
              }
              callbacks.onEggStolenToCove?.(egg);
            }
            r.state = 'done';
            r.group.visible = false;
            continue;
          }
        } else {
          // Prefer stealing an unhatched egg from a nest if unit stealsEggs
          if (r.spec.stealsEggs && nestEggs.length > 0) {
            let bestDist = Infinity;
            for (const ne of nestEggs) {
              const nPos = village.getNestWorldPos(ne.nestId || 'nest_hearth');
              if (!nPos) continue;
              const d = Math.hypot(r.pos.x - nPos.x, r.pos.z - nPos.z);
              if (d < bestDist) {
                bestDist = d;
                targetPos = nPos;
                targetEgg = ne;
              }
            }
          }

          // Check reaching nest egg to snatch it
          if (targetEgg && Math.hypot(r.pos.x - targetPos.x, r.pos.z - targetPos.z) < 2.15) {
            targetEgg.previousNestId = targetEgg.nestId || 'nest_hearth';
            targetEgg.location = 'raider_carried';
            r.setCarryingEgg(targetEgg.id);
            callbacks.onEggGrabbed?.(targetEgg, r);
          } else if (!targetEgg && Math.hypot(r.pos.x - villageCenter.x, r.pos.z - villageCenter.z) < 7.2) {
            // Bonk village defenses
            if (r.attackCooldown <= 0) {
              r.attackCooldown = 2.6;
              const dmg = Math.max(1, Math.round(r.villageDamage * (1 - wallReduction)));
              state.world.defenses.villageHp = Math.max(10, state.world.defenses.villageHp - dmg);
              defensesFx.spawnElementalBurst(r.pos, 'fire', 1.6);
              audio?.playCartoonBoing();
            }
          }

          // Bonk nearby defending dragons (dragons never die — they rest & recover!)
          if (r.attackCooldown <= 0) {
            for (const dEnt of dragonEntities.values()) {
              if (dEnt.isMounted || dEnt.record.injured) continue;
              if (Math.hypot(r.pos.x - dEnt.pos.x, r.pos.z - dEnt.pos.z) < 2.6) {
                r.attackCooldown = 2.1;
                const rested = dEnt.takeCartoonBonk(r.damage, audio);
                if (rested) callbacks.onDragonResting?.(dEnt.record);
                break;
              }
            }
          }
        }

        r.update(dt, elapsed, camera, targetPos);
      }

      // Check raid wave completion
      const aliveCount = this.raiders.filter((r) => r.state !== 'done').length;
      if (aliveCount === 0) {
        const diff = this.getDifficulty(state);
        this.phase = 'calm';
        this.clearActiveRaiders();
        raidState.waveNumber += 1;
        raidState.raidsRepelled += 1;
        raidState.nextRaidDay = state.world.day + diff.calmDaysBetweenRaids;
        audio?.setRaidMode('calm');
        audio?.playVictoryFanfare();
        callbacks.onRaidVictory?.();
      }
    }

    // Update Raider Cove guards (for stolen egg recovery raids)
    if (this.campGuards.length > 0) {
      const campPos = new THREE.Vector3(RAIDER_COVE_CAMP.x, WORLD.waterLevel + 0.5, RAIDER_COVE_CAMP.z);
      for (const g of this.campGuards) {
        if (g.state === 'done') continue;
        // Patrol near the raft or chase nearby dragons
        let target = g.homeCampPos;
        for (const dEnt of dragonEntities.values()) {
          if (dEnt.record.injured) continue;
          if (Math.hypot(dEnt.pos.x - campPos.x, dEnt.pos.z - campPos.z) < 22) {
            target = dEnt.pos;
            if (g.attackCooldown <= 0 && !dEnt.isMounted && Math.hypot(g.pos.x - dEnt.pos.x, g.pos.z - dEnt.pos.z) < 2.7) {
              g.attackCooldown = 2.2;
              const rested = dEnt.takeCartoonBonk(g.damage, audio);
              if (rested) callbacks.onDragonResting?.(dEnt.record);
            }
            break;
          }
        }
        g.update(dt, elapsed, camera, target);
      }

      // Clean up completed camp guards
      const activeGuards = this.campGuards.filter((g) => g.state !== 'done');
      if (activeGuards.length === 0 && stolenList.length > 0) {
        this._clearCampGuards();
        callbacks.onCoveCleared?.();
      }
    }
  }

  getHudState(state) {
    const alive = this.raiders.filter((r) => r.state !== 'done' && r.state !== 'retreat_puff').length;
    const stolenCount = (state.world.raid.stolenEggIds || []).length;
    return {
      phase: this.phase,
      warningSeconds: Math.ceil(this.warningTimer),
      approachName: this.currentApproach?.name || 'Coastline',
      waveTitle: this.currentWaveTitle,
      aliveCount: alive,
      totalInWave: this.totalInWave,
      stolenCount,
      campGuardsAlive: this.campGuards.filter((g) => g.state !== 'done' && g.state !== 'retreat_puff').length
    };
  }

  dispose() {
    this.clearActiveRaiders();
    this._clearCampGuards();
    this.scene.remove(this.group);
  }
}
