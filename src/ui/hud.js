// @broodisle-phase4
import { GRAPHICS_PRESETS, LIMITS, NEST_BUILD_COST, WORLD } from '../config.js';
import { ELEMENTS, getGrowthStage, getNextGrowthStage } from '../data/dragons.js';
import { COLOR_PALETTES, HORN_STYLES, RARE_MUTATIONS, SIZE_GENES, TAIL_STYLES, WING_STYLES } from '../data/genes.js';
import { FLOATING_PLATFORMS, LANDMARKS, WEATHER_TYPES } from '../data/landmarks.js';
import { buildFamilyTree, previewOffspring } from '../systems/breeding.js';
import { getEggConditionMultiplier, isWildEggLocation } from '../entities/egg.js';
import { getTerrainHeight } from '../world/terrain.js';

const TUTORIAL_TEXT = [
  'Follow the golden light into the northwest meadow to find your first dragon egg.',
  'Carry the warm egg back to a Nest near your cottage or pond.',
  'Keep the egg cozy in the nest — tap Warm or use a Hearth Ember!',
  'Your hatchling is here! Feed, pet, play, or train it to help it grow.',
  'Press M (or Map) to explore all 10 island regions, discover 7 elemental eggs, swim, climb & soar!'
];

function formatTimeOfDay(t) {
  const hour24 = Math.floor(t * 24) % 24;
  if (hour24 >= 6 && hour24 < 11) return '🌅 Morning';
  if (hour24 >= 11 && hour24 < 17) return '☀️ Afternoon';
  if (hour24 >= 17 && hour24 < 20) return '🌇 Dusk';
  return '✨ Night';
}

export class HudManager {
  constructor(root, callbacks) {
    this.root = root;
    this.cb = callbacks;
    this.settingsOpen = false;
    this.sanctuaryOpen = false;
    this.mapOpen = false;
    this.sanctuaryTab = 'breed';
    this.parentAId = null;
    this.parentBId = null;
    this.treeDragonId = null;
    this.tutorialDismissed = false;
    this.touchControlsVisible = callbacks.isTouchDevice;
    this.resetArmed = false;
    this.mapBaseCanvas = null;

    this._buildDom();
    this._bindJoystick();
  }

  _buildDom() {
    this.root.innerHTML = `
      <div class="top-bar">
        <div class="pill-group hud-interactive">
          <div class="pill" id="hud-day">Day 1 · ☀️ Morning</div>
          <div class="pill" id="hud-region">🏡 Home Village</div>
          <div class="pill" id="hud-inv">🍒 0 · ✨ 0 · 🪵 0 · 🪨 0</div>
        </div>
        <div class="pill-group hud-interactive">
          <button class="icon-btn" id="btn-map" title="Island Map (M)">🗺️ Map</button>
          <button class="icon-btn" id="btn-sanctuary" title="Breeding & Family Tree (B)">🥚 Sanctuary</button>
          <button class="icon-btn" id="btn-weather" title="Cycle Gentle Weather">☀️ Clear</button>
          <button class="icon-btn" id="btn-time-skip" title="Toggle Day / Fireflies Night">✨ Night</button>
          <button class="icon-btn" id="btn-mute" title="Toggle Audio">🔊</button>
          <button class="icon-btn" id="btn-settings" title="Settings">⚙️</button>
        </div>
      </div>

      <div class="tutorial-banner hud-interactive hidden" id="tutorial-banner">
        <span class="tutorial-badge">Guide</span>
        <span id="tutorial-text"></span>
        <button class="tutorial-close" id="tutorial-close" aria-label="Hide guide">×</button>
      </div>

      <div class="toast-stack" id="toast-stack"></div>

      <button class="interact-prompt hud-interactive hidden" id="interact-prompt">
        <span class="key-cap">E</span>
        <span id="interact-label">Interact</span>
      </button>

      <div class="flight-hud hud-interactive hidden" id="flight-hud">
        <div class="flight-hud-top">
          <span id="flight-mode">🪽 Soaring</span>
          <span id="flight-alt">Alt 0m</span>
        </div>
        <div class="meter-row" style="margin-bottom:8px;">
          <span>Stamina</span>
          <div class="meter-track"><div class="meter-fill fill-stamina" id="flight-stamina-fill" style="width:100%"></div></div>
          <span id="flight-stamina-val">100</span>
        </div>
        <button class="action-btn" id="btn-dismount-hud" style="width:100%;">⬇️ Land & Dismount (R)</button>
      </div>

      <div class="bottom-dock">
        <div class="left-dock-stack hud-interactive">
          <div id="roster-slot" class="roster-strip"></div>
          <div id="companion-slot"></div>
        </div>
        <div class="controls-hint" id="controls-hint">
          WASD Move · Space Jump · Drag Orbit · E Interact · R Ride · B Sanctuary · M Map
        </div>
      </div>

      <div class="touch-layer ${this.touchControlsVisible ? '' : 'hidden'}" id="touch-layer">
        <div class="joystick-zone" id="joy-zone">
          <div class="joystick-knob" id="joy-knob"></div>
        </div>
        <div class="touch-actions" id="touch-ground-actions">
          <button class="touch-circle accent" id="touch-act">Act</button>
          <button class="touch-circle" id="touch-jump">Jump</button>
        </div>
        <div class="touch-actions hidden" id="touch-flight-actions">
          <div class="touch-flight-grid">
            <button class="touch-circle flight-sm accent" id="touch-flight-up">Climb</button>
            <button class="touch-circle flight-sm accent" id="touch-flight-boost">Boost</button>
            <button class="touch-circle flight-sm" id="touch-flight-down">Dive</button>
            <button class="touch-circle flight-sm" id="touch-flight-land">Land</button>
          </div>
        </div>
      </div>

      <div class="modal-backdrop hud-interactive hidden" id="map-modal">
        <div class="modal-card modal-map">
          <div class="modal-header-row">
            <h3 class="modal-title" style="margin:0;">🗺️ Broodisle Atlas</h3>
            <span class="stage-pill" id="map-discovered-count">1 / 10 Discovered</span>
            <button class="icon-btn" id="btn-close-map" style="min-height:34px; padding:4px 12px;">Close</button>
          </div>
          <div class="map-layout">
            <div class="map-canvas-wrap">
              <canvas id="island-map-canvas" width="320" height="320"></canvas>
              <div class="map-legend">
                <span>▲ You</span>
                <span>🥚 Wild Egg</span>
                <span>🪺 Nest</span>
                <span>🐉 Dragon</span>
              </div>
            </div>
            <div class="landmark-list" id="landmark-list"></div>
          </div>
        </div>
      </div>

      <div class="modal-backdrop hud-interactive hidden" id="sanctuary-modal">
        <div class="modal-card modal-wide">
          <div class="modal-header-row">
            <h3 class="modal-title" style="margin:0;">🏛️ Brood Sanctuary</h3>
            <button class="icon-btn" id="btn-close-sanctuary" style="min-height:34px; padding:4px 12px;">Close</button>
          </div>
          <div class="tab-row">
            <button class="tab-btn active" data-tab="breed">💞 Breed & Preview</button>
            <button class="tab-btn" data-tab="tree">🌿 Family Tree</button>
            <button class="tab-btn" data-tab="nests">🪺 Nests</button>
          </div>
          <div id="sanctuary-body"></div>
        </div>
      </div>

      <div class="modal-backdrop hud-interactive hidden" id="settings-modal">
        <div class="modal-card">
          <h3 class="modal-title">Broodisle Settings</h3>

          <div class="setting-row">
            <span class="setting-label">Graphics Quality</span>
            <div class="preset-row" id="preset-row">
              ${Object.values(GRAPHICS_PRESETS)
                .map((p) => `<button class="preset-btn" data-preset="${p.id}">${p.label}</button>`)
                .join('')}
            </div>
          </div>

          <div class="setting-row">
            <button class="action-btn" id="btn-toggle-touch" style="width:100%;">
              Touch Controls: ${this.touchControlsVisible ? 'Shown' : 'Hidden'}
            </button>
          </div>

          <div class="setting-row" style="display:flex; gap:8px;">
            <button class="action-btn primary" id="btn-save-now" style="flex:1;">Save Island</button>
            <button class="action-btn danger-btn" id="btn-reset-save" style="flex:1;">Reset Save</button>
          </div>

          <button class="action-btn" id="btn-close-settings" style="width:100%;">Close</button>
        </div>
      </div>
    `;

    this.elDay = this.root.querySelector('#hud-day');
    this.elRegion = this.root.querySelector('#hud-region');
    this.elInv = this.root.querySelector('#hud-inv');
    this.elMute = this.root.querySelector('#btn-mute');
    this.elWeather = this.root.querySelector('#btn-weather');
    this.elTimeSkip = this.root.querySelector('#btn-time-skip');
    this.elTutorial = this.root.querySelector('#tutorial-banner');
    this.elTutorialText = this.root.querySelector('#tutorial-text');
    this.elPrompt = this.root.querySelector('#interact-prompt');
    this.elPromptLabel = this.root.querySelector('#interact-label');
    this.elRoster = this.root.querySelector('#roster-slot');
    this.elCompanion = this.root.querySelector('#companion-slot');
    this.elToastStack = this.root.querySelector('#toast-stack');
    this.elSettings = this.root.querySelector('#settings-modal');
    this.elSanctuary = this.root.querySelector('#sanctuary-modal');
    this.elSanctuaryBody = this.root.querySelector('#sanctuary-body');
    this.elMapModal = this.root.querySelector('#map-modal');
    this.elMapCanvas = this.root.querySelector('#island-map-canvas');
    this.elMapCount = this.root.querySelector('#map-discovered-count');
    this.elLandmarkList = this.root.querySelector('#landmark-list');
    this.elTouchLayer = this.root.querySelector('#touch-layer');
    this.elToggleTouch = this.root.querySelector('#btn-toggle-touch');
    this.elResetBtn = this.root.querySelector('#btn-reset-save');
    this.elFlightHud = this.root.querySelector('#flight-hud');
    this.elFlightMode = this.root.querySelector('#flight-mode');
    this.elFlightAlt = this.root.querySelector('#flight-alt');
    this.elFlightStaminaFill = this.root.querySelector('#flight-stamina-fill');
    this.elFlightStaminaVal = this.root.querySelector('#flight-stamina-val');
    this.elControlsHint = this.root.querySelector('#controls-hint');
    this.elTouchGround = this.root.querySelector('#touch-ground-actions');
    this.elTouchFlight = this.root.querySelector('#touch-flight-actions');

    this.elMute.addEventListener('click', () => this.cb.onToggleMute());
    this.elWeather.addEventListener('click', () => this.cb.onCycleWeather());
    this.elTimeSkip.addEventListener('click', () => this.cb.onToggleDayNight());
    this.root.querySelector('#btn-map').addEventListener('click', () => this.toggleMap(true));
    this.root.querySelector('#btn-close-map').addEventListener('click', () => this.toggleMap(false));
    this.elMapModal.addEventListener('click', (e) => {
      if (e.target === this.elMapModal) this.toggleMap(false);
    });

    this.root.querySelector('#btn-sanctuary').addEventListener('click', () => this.toggleSanctuary(true));
    this.root.querySelector('#btn-close-sanctuary').addEventListener('click', () => this.toggleSanctuary(false));
    this.elSanctuary.addEventListener('click', (e) => {
      if (e.target === this.elSanctuary) this.toggleSanctuary(false);
    });

    this.root.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.sanctuaryTab = btn.dataset.tab;
        this.cb.onRequestRender();
      });
    });

    this.root.querySelector('#btn-settings').addEventListener('click', () => this.toggleSettings(true));
    this.root.querySelector('#btn-close-settings').addEventListener('click', () => this.toggleSettings(false));
    this.elSettings.addEventListener('click', (e) => {
      if (e.target === this.elSettings) this.toggleSettings(false);
    });

    this.root.querySelector('#tutorial-close').addEventListener('click', () => {
      this.tutorialDismissed = true;
      this.elTutorial.classList.add('hidden');
    });

    this.elPrompt.addEventListener('click', () => this.cb.onInteract());
    this.root.querySelector('#touch-act').addEventListener('click', () => this.cb.onInteract());
    this.root.querySelector('#touch-jump').addEventListener('click', () => this.cb.onJump());
    this.root.querySelector('#btn-dismount-hud').addEventListener('click', () => this.cb.onToggleMount());
    this.root.querySelector('#touch-flight-land').addEventListener('click', () => this.cb.onToggleMount());

    const bindHold = (selector, setter) => {
      const btn = this.root.querySelector(selector);
      const down = (e) => { e.preventDefault(); e.stopPropagation(); setter(true); };
      const up = (e) => { e.preventDefault(); setter(false); };
      btn.addEventListener('pointerdown', down);
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
      btn.addEventListener('pointerleave', up);
    };
    bindHold('#touch-flight-up', (v) => this.cb.onFlightAscend?.(v));
    bindHold('#touch-flight-down', (v) => this.cb.onFlightDescend?.(v));
    bindHold('#touch-flight-boost', (v) => this.cb.onFlightBoost?.(v));

    this.root.querySelector('#preset-row').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-preset]');
      if (!btn) return;
      this.cb.onChangeGraphics(btn.dataset.preset);
    });

    this.elToggleTouch.addEventListener('click', () => {
      this.touchControlsVisible = !this.touchControlsVisible;
      this.elTouchLayer.classList.toggle('hidden', !this.touchControlsVisible);
      this.elToggleTouch.textContent = `Touch Controls: ${this.touchControlsVisible ? 'Shown' : 'Hidden'}`;
    });

    this.root.querySelector('#btn-save-now').addEventListener('click', () => this.cb.onSaveNow());
    this.elResetBtn.addEventListener('click', () => {
      if (!this.resetArmed) {
        this.resetArmed = true;
        this.elResetBtn.textContent = 'Tap Again to Reset';
        setTimeout(() => {
          this.resetArmed = false;
          this.elResetBtn.textContent = 'Reset Save';
        }, 4000);
        return;
      }
      this.resetArmed = false;
      this.elResetBtn.textContent = 'Reset Save';
      this.toggleSettings(false);
      this.toggleSanctuary(false);
      this.toggleMap(false);
      this.tutorialDismissed = false;
      this.cb.onResetSave();
    });
  }

  _bindJoystick() {
    const zone = this.root.querySelector('#joy-zone');
    const knob = this.root.querySelector('#joy-knob');
    const maxR = 38;
    let activeId = null;

    const updateStick = (clientX, clientY) => {
      const rect = zone.getBoundingClientRect();
      let dx = clientX - (rect.left + rect.width / 2);
      let dy = clientY - (rect.top + rect.height / 2);
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      this.cb.onJoystick(dx / maxR, dy / maxR);
    };

    zone.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      activeId = e.pointerId;
      zone.setPointerCapture?.(e.pointerId);
      updateStick(e.clientX, e.clientY);
    });
    zone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== activeId) return;
      e.stopPropagation();
      updateStick(e.clientX, e.clientY);
    });
    const release = (e) => {
      if (e.pointerId !== activeId) return;
      activeId = null;
      knob.style.transform = 'translate(0px, 0px)';
      this.cb.onJoystick(0, 0);
    };
    zone.addEventListener('pointerup', release);
    zone.addEventListener('pointercancel', release);
  }

  toggleSettings(open) {
    this.settingsOpen = open;
    this.elSettings.classList.toggle('hidden', !open);
  }

  toggleSanctuary(open) {
    this.sanctuaryOpen = open;
    this.elSanctuary.classList.toggle('hidden', !open);
    if (open) {
      this.toggleMap(false);
      this.cb.onRequestRender();
    }
  }

  toggleMap(open) {
    this.mapOpen = open;
    this.elMapModal.classList.toggle('hidden', !open);
    if (open) {
      this.toggleSanctuary(false);
      this.cb.onRequestRender();
    }
  }

  showToast(message) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    this.elToastStack.appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }

  setInteractPrompt(label) {
    if (!label) {
      this.elPrompt.classList.add('hidden');
      return;
    }
    this.elPromptLabel.textContent = label;
    this.elPrompt.classList.remove('hidden');
  }

  _buildCachedTerrainMap() {
    if (this.mapBaseCanvas) return this.mapBaseCanvas;
    const size = 320;
    const off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    const ctx = off.getContext('2d');
    const img = ctx.createImageData(size, size);
    const range = WORLD.islandRadius * 1.18;

    for (let py = 0; py < size; py++) {
      const wz = ((py / size) * 2 - 1) * range;
      for (let px = 0; px < size; px++) {
        const wx = ((px / size) * 2 - 1) * range;
        const h = getTerrainHeight(wx, wz);
        let r = 68, g = 178, b = 204;

        if (h >= WORLD.waterLevel) {
          if (h < WORLD.waterLevel + 0.85 || (wz > 80 && h < 2.2)) {
            r = 240; g = 216; b = 158; // Beach sand
          } else if (Math.hypot(wx - 68, wz + 74) < 34 && h > 5) {
            r = 112; g = 88; b = 84; // Volcano basalt
            if (Math.hypot(wx - 68, wz + 74) < 9.5) { r = 242; g = 118; b = 62; }
          } else if (Math.hypot(wx + 8, wz + 94) < 38 && h > 9) {
            r = 236; g = 246; b = 255; // Snowy peak
          } else if (Math.hypot(wx + 54, wz + 40) < 34) {
            r = 82; g = 148; b = 84; // Whispering Forest
          } else {
            r = 134; g = 194; b = 100; // Lush meadow
          }
          // Subtle topographic contour shading
          const band = Math.floor(h / 4) * 5;
          r = Math.min(255, r + band);
          g = Math.min(255, g + band);
          b = Math.min(255, b + band);
        } else if (h > WORLD.waterLevel - 1.2) {
          r = 98; g = 202; b = 218; // Shallow turquoise surf
        }

        const idx = (py * size + px) * 4;
        img.data[idx] = r;
        img.data[idx + 1] = g;
        img.data[idx + 2] = b;
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);

    // Draw subtle outlines of Floating Sky Rocks on map
    const toMap = (v) => ((v / range) * 0.5 + 0.5) * size;
    ctx.fillStyle = 'rgba(255, 245, 200, 0.72)';
    ctx.strokeStyle = '#d99a3c';
    ctx.lineWidth = 1.5;
    for (const plat of FLOATING_PLATFORMS) {
      ctx.beginPath();
      ctx.arc(toMap(plat.x), toMap(plat.z), Math.max(4, (plat.radius / range) * size * 0.5), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    this.mapBaseCanvas = off;
    return off;
  }

  _renderMapModal(state, worldMeta) {
    const discovered = new Set(state.world.discoveredLandmarks || ['home_village']);
    this.elMapCount.textContent = `${discovered.size} / ${LANDMARKS.length} Discovered`;

    const canvas = this.elMapCanvas;
    const ctx = canvas.getContext('2d');
    const size = canvas.width;
    const range = WORLD.islandRadius * 1.18;
    const toMap = (v) => ((v / range) * 0.5 + 0.5) * size;

    ctx.drawImage(this._buildCachedTerrainMap(), 0, 0);

    // Compass letters
    ctx.fillStyle = 'rgba(67, 47, 33, 0.72)';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('N', size / 2, 14);
    ctx.fillText('S', size / 2, size - 6);
    ctx.fillText('W', 12, size / 2 + 4);
    ctx.fillText('E', size - 12, size / 2 + 4);

    // Nests
    for (const nest of state.world.nests || []) {
      const nx = toMap(nest.x);
      const nz = toMap(nest.z);
      ctx.fillStyle = '#fff5d6';
      ctx.strokeStyle = '#9e6a38';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(nx, nz, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Uncollected wild eggs
    for (const egg of state.eggs || []) {
      if (egg.hatched || !isWildEggLocation(egg.location)) continue;
      let ex = WORLD.eggSpawnPosition.x;
      let ez = WORLD.eggSpawnPosition.z;
      if (egg.location === 'pond') {
        ex = WORLD.pondEggSpawnPosition.x;
        ez = WORLD.pondEggSpawnPosition.z;
      } else if (egg.spawnPos) {
        ex = egg.spawnPos.x;
        ez = egg.spawnPos.z;
      }
      const mx = toMap(ex);
      const mz = toMap(ez);
      ctx.fillStyle = ELEMENTS[egg.element]?.accent || '#ffe066';
      ctx.strokeStyle = '#5c3c28';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(mx, mz, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Landmarks
    for (const lm of LANDMARKS) {
      const lx = toMap(lm.x);
      const lz = toMap(lm.z);
      const isDisc = discovered.has(lm.id);
      ctx.fillStyle = isDisc ? lm.color : 'rgba(67, 47, 33, 0.55)';
      ctx.strokeStyle = '#fffdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(lx, lz, isDisc ? 6.5 : 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Dragons
    for (const d of state.dragons || []) {
      if (!d.pos) continue;
      const dx = toMap(d.pos.x);
      const dz = toMap(d.pos.z);
      ctx.fillStyle = COLOR_PALETTES[d.genes?.paletteId]?.primary || '#ef6a42';
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(dx, dz, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Player heading arrow
    const px = toMap(worldMeta?.playerX ?? state.player.pos.x);
    const pz = toMap(worldMeta?.playerZ ?? state.player.pos.z);
    const yaw = worldMeta?.playerYaw ?? state.player.yaw ?? 0;
    ctx.save();
    ctx.translate(px, pz);
    ctx.rotate(-yaw + Math.PI);
    ctx.fillStyle = '#e75a3e';
    ctx.strokeStyle = '#fffdf8';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(6, 6);
    ctx.lineTo(0, 3);
    ctx.lineTo(-6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Landmark list with one-tap Fast Travel for discovered regions
    this.elLandmarkList.innerHTML = LANDMARKS.map((lm) => {
      const isDisc = discovered.has(lm.id);
      const isHere = worldMeta?.biomeId === lm.id;
      return `<div class="landmark-row ${isHere ? 'here' : ''}">
        <div>
          <div class="landmark-name">${lm.icon} ${isDisc ? lm.name : 'Undiscovered Region'} ${isHere ? '<span class="stage-pill">Here</span>' : ''}</div>
          <div class="tree-sub">${isDisc ? lm.description : 'Explore Broodisle to reveal this landmark.'}</div>
        </div>
        ${isDisc ? `<button class="order-toggle" data-travel="${lm.id}">Travel</button>` : '<span class="tree-sub">🔒</span>'}
      </div>`;
    }).join('');

    this.elLandmarkList.querySelectorAll('[data-travel]').forEach((btn) => {
      btn.addEventListener('click', () => this.cb.onFastTravel(btn.dataset.travel));
    });
  }

  render(state, flightInfo = null, nightFactor = 0, worldMeta = null) {
    const isFlying = Boolean(flightInfo && flightInfo.active);
    this.elFlightHud.classList.toggle('hidden', !isFlying);
    this.elTouchGround.classList.toggle('hidden', isFlying);
    this.elTouchFlight.classList.toggle('hidden', !isFlying);

    if (isFlying) {
      this.elFlightMode.textContent = `🪽 ${flightInfo.mode}`;
      this.elFlightAlt.textContent = `Alt ${flightInfo.altitude}m`;
      this.elFlightStaminaFill.style.width = `${flightInfo.stamina}%`;
      this.elFlightStaminaVal.textContent = String(flightInfo.stamina);
      this.elControlsHint.textContent = 'WASD Steer · Space Climb · C Descend · Shift Boost · Drag Look · R Land · M Map';
    } else {
      this.elControlsHint.textContent = 'WASD Move · Space Jump · Drag Orbit · E Interact · R Ride · B Sanctuary · M Map';
    }

    this.elDay.textContent = `Day ${state.world.day} · ${formatTimeOfDay(state.world.timeOfDay)}`;
    this.elTimeSkip.textContent = nightFactor > 0.35 ? '☀️ Day' : '✨ Night';

    const wSpec = WEATHER_TYPES.find((w) => w.id === state.world.weather) || WEATHER_TYPES[0];
    this.elWeather.textContent = `${nightFactor > 0.35 ? wSpec.nightIcon : wSpec.icon} ${nightFactor > 0.35 ? wSpec.nightName : wSpec.name}`;

    const lm = LANDMARKS.find((l) => l.id === (worldMeta?.biomeId || 'home_village')) || LANDMARKS[0];
    const modeTag = worldMeta?.moveMode && worldMeta.moveMode !== 'Walking' ? ` · ${worldMeta.moveMode}` : '';
    this.elRegion.textContent = `${lm.icon} ${lm.name}${modeTag}`;

    const inv = state.player.inventory;
    this.elInv.textContent = `🍒 ${inv.sunberry || 0} · ✨ ${inv.warm_ember || 0} · 🪵 ${inv.driftwood || 0} · 🪨 ${inv.meadow_stone || 0}`;
    this.elMute.textContent = state.settings.muted ? '🔇' : '🔊';

    this.root.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.preset === state.settings.graphics);
    });

    if (!this.tutorialDismissed && state.tutorialStep < TUTORIAL_TEXT.length) {
      this.elTutorialText.textContent = TUTORIAL_TEXT[state.tutorialStep];
      this.elTutorial.classList.remove('hidden');
    } else {
      this.elTutorial.classList.add('hidden');
    }

    if (state.dragons.length > 0) {
      this.elRoster.innerHTML = state.dragons
        .map((d) => {
          const active = d.id === state.selectedDragonId || (!state.selectedDragonId && d === state.dragons[0]);
          const pal = COLOR_PALETTES[d.genes.paletteId]?.primary || '#eb744c';
          return `<button class="roster-chip ${active ? 'active' : ''}" data-select-dragon="${d.id}">
            <span class="swatch-dot" style="background:${pal}"></span>${d.name}
          </button>`;
        })
        .join('');
      this.elRoster.querySelectorAll('[data-select-dragon]').forEach((btn) => {
        btn.addEventListener('click', () => this.cb.onSelectDragon(btn.dataset.selectDragon));
      });
    } else {
      this.elRoster.innerHTML = '';
    }

    const activeDragon = state.dragons.find((d) => d.id === state.selectedDragonId) || state.dragons[0] || null;
    const nestingEggs = state.eggs.filter((e) => !e.hatched && e.location === 'nest');

    if (activeDragon) {
      this._renderDragonCard(activeDragon, inv, isFlying, nestingEggs, state.world.nests, nightFactor);
    } else if (nestingEggs.length > 0) {
      this._renderEggCard(nestingEggs[0], inv, state.world.nests, nightFactor);
    } else {
      this.elCompanion.innerHTML = '';
    }

    if (this.sanctuaryOpen) this._renderSanctuary(state, nightFactor);
    if (this.mapOpen) this._renderMapModal(state, worldMeta);
  }

  _renderEggCard(egg, inv, nests, nightFactor) {
    const pct = Math.round(egg.progress * 100);
    const embers = inv.warm_ember || 0;
    const elem = ELEMENTS[egg.element] || ELEMENTS.fire;
    const nest = nests.find((n) => n.id === (egg.nestId || 'nest_hearth'));
    const cond = getEggConditionMultiplier(egg, nest, nightFactor);

    this.elCompanion.innerHTML = `
      <div class="companion-card">
        <div class="card-header">
          <div class="card-title">🥚 ${egg.name}</div>
          <span class="stage-pill">${elem.name}</span>
        </div>
        <div class="card-meta">${nest?.name || 'Hearth Nest'} · ${cond.label}</div>
        <div class="meter-row">
          <span>Hatch</span>
          <div class="meter-track"><div class="meter-fill fill-warm" style="width:${pct}%"></div></div>
          <span>${pct}%</span>
        </div>
        <div class="action-grid">
          <button class="action-btn primary" id="btn-warm-egg">🔥 Warm Gently</button>
          <button class="action-btn" id="btn-use-ember" ${embers < 1 ? 'disabled' : ''}>✨ Ember (${embers})</button>
        </div>
      </div>
    `;

    this.elCompanion.querySelector('#btn-warm-egg')?.addEventListener('click', () => this.cb.onWarmEgg(egg.id, false));
    this.elCompanion.querySelector('#btn-use-ember')?.addEventListener('click', () => this.cb.onWarmEgg(egg.id, true));
  }

  _renderDragonCard(dragon, inv, isFlying, nestingEggs, nests, nightFactor) {
    const stage = getGrowthStage(dragon.xp);
    const nextStage = getNextGrowthStage(dragon.xp);
    const elem = ELEMENTS[dragon.element] || ELEMENTS.fire;
    const pal = COLOR_PALETTES[dragon.genes.paletteId]?.name || 'Warm';
    const wings = WING_STYLES[dragon.genes.wingStyle]?.name || 'Leaf';
    const horns = HORN_STYLES[dragon.genes.hornStyle]?.name || 'Nubs';
    const mut = dragon.genes.mutation ? ` · ⭐ ${RARE_MUTATIONS[dragon.genes.mutation]?.name}` : '';
    const berries = inv.sunberry || 0;
    const xpLabel = nextStage ? `${dragon.xp}/${nextStage.minXp} XP` : 'Max Stage';
    const rideLabel = isFlying
      ? `⬇️ Dismount ${dragon.name} (R)`
      : stage.canRide
      ? `🪽 Ride ${dragon.name} (R)`
      : `🔒 Ride at Adult (${dragon.xp}/260 XP)`;

    let eggStrip = '';
    if (nestingEggs.length > 0) {
      const e0 = nestingEggs[0];
      const nest = nests.find((n) => n.id === e0.nestId);
      const cond = getEggConditionMultiplier(e0, nest, nightFactor);
      eggStrip = `
        <div class="mini-egg-strip">
          <span>🥚 ${e0.name} (${Math.round(e0.progress * 100)}% · ${cond.label})</span>
          <button class="order-toggle" id="btn-mini-warm">Warm</button>
        </div>
      `;
    }

    this.elCompanion.innerHTML = `
      <div class="companion-card">
        <div class="card-header">
          <div class="card-title">🐉 ${dragon.name}</div>
          <span class="stage-pill">${stage.name} · ${xpLabel}</span>
        </div>
        <div class="card-meta">${elem.name} · ${dragon.temperament} · ${pal}, ${wings}, ${horns}${mut}</div>
        <div class="meter-row">
          <span>Hunger</span>
          <div class="meter-track"><div class="meter-fill fill-hunger" style="width:${Math.round(dragon.hunger)}%"></div></div>
          <span>${Math.round(dragon.hunger)}</span>
        </div>
        <div class="meter-row">
          <span>Mood</span>
          <div class="meter-track"><div class="meter-fill fill-mood" style="width:${Math.round(dragon.mood)}%"></div></div>
          <span>${Math.round(dragon.mood)}</span>
        </div>
        <div class="meter-row">
          <span>Bond</span>
          <div class="meter-track"><div class="meter-fill fill-bond" style="width:${Math.round(dragon.bond)}%"></div></div>
          <span>${Math.round(dragon.bond)}</span>
        </div>
        <div class="action-grid">
          <button class="action-btn primary" id="btn-feed" ${berries < 1 || isFlying ? 'disabled' : ''}>🍒 Feed (${berries})</button>
          <button class="action-btn" id="btn-pet" ${isFlying ? 'disabled' : ''}>💛 Pet</button>
          <button class="action-btn" id="btn-play" ${isFlying ? 'disabled' : ''}>✨ Play</button>
          <button class="action-btn" id="btn-train" ${isFlying ? 'disabled' : ''}>🎯 Train</button>
        </div>
        <div class="ride-btn-row">
          <button class="action-btn ride-btn-full" id="btn-ride" ${!stage.canRide && !isFlying ? 'disabled' : ''}>${rideLabel}</button>
        </div>
        <div class="order-row">
          <button class="order-toggle" id="btn-sleep" ${isFlying ? 'disabled' : ''}>${dragon.resting ? '☀️ Wake' : '💤 Rest'}</button>
          <button class="order-toggle" id="btn-order" ${isFlying ? 'disabled' : ''}>Order: ${dragon.order}</button>
        </div>
        ${eggStrip}
      </div>
    `;

    this.elCompanion.querySelector('#btn-feed')?.addEventListener('click', () => this.cb.onDragonAction('eat'));
    this.elCompanion.querySelector('#btn-pet')?.addEventListener('click', () => this.cb.onDragonAction('pet'));
    this.elCompanion.querySelector('#btn-play')?.addEventListener('click', () => this.cb.onDragonAction('play'));
    this.elCompanion.querySelector('#btn-train')?.addEventListener('click', () => this.cb.onDragonAction('train'));
    this.elCompanion.querySelector('#btn-ride')?.addEventListener('click', () => this.cb.onToggleMount());
    this.elCompanion.querySelector('#btn-sleep')?.addEventListener('click', () => this.cb.onDragonAction('toggleSleep'));
    this.elCompanion.querySelector('#btn-order')?.addEventListener('click', () => this.cb.onToggleOrder());
    if (nestingEggs.length > 0) {
      this.elCompanion.querySelector('#btn-mini-warm')?.addEventListener('click', () => this.cb.onWarmEgg(nestingEggs[0].id, false));
    }
  }

  _renderSanctuary(state, nightFactor) {
    this.root.querySelectorAll('[data-tab]').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === this.sanctuaryTab);
    });

    const dragons = state.dragons;
    if (this.sanctuaryTab === 'breed') {
      if (dragons.length < 2) {
        this.elSanctuaryBody.innerHTML = `
          <div class="empty-note">
            Hatch at least <strong>2 dragons</strong> and train them to <strong>Adult (260 XP)</strong> to breed!<br/>
            Tip: Open <strong>🗺️ Map</strong> to find wild elemental eggs across the pond, forest, cliffs, caves, snowy peak &amp; floating sky rocks!
          </div>
        `;
        return;
      }

      if (!this.parentAId || !dragons.some((d) => d.id === this.parentAId)) this.parentAId = dragons[0].id;
      if (!this.parentBId || !dragons.some((d) => d.id === this.parentBId) || this.parentBId === this.parentAId) {
        this.parentBId = (dragons.find((d) => d.id !== this.parentAId) || dragons[0]).id;
      }

      const pA = dragons.find((d) => d.id === this.parentAId);
      const pB = dragons.find((d) => d.id === this.parentBId);
      const preview = previewOffspring(pA, pB, dragons);

      const occupiedNests = new Set(state.eggs.filter((e) => !e.hatched && e.location === 'nest').map((e) => e.nestId));
      const freeNest = state.world.nests.find((n) => !occupiedNests.has(n.id));
      const atDragonCap = dragons.length + state.eggs.filter((e) => !e.hatched).length >= LIMITS.maxDragons;

      const makeOptions = (selectedId) =>
        dragons
          .map((d) => `<option value="${d.id}" ${d.id === selectedId ? 'selected' : ''}>${d.name} (${ELEMENTS[d.element]?.name || d.element} · ${getGrowthStage(d.xp).name} · Gen ${d.generation || 1})</option>`)
          .join('');

      const renderChips = (list, limit = 3) =>
        list
          .slice(0, limit)
          .map(
            (item) => `<span class="trait-chip">${item.color ? `<span class="swatch-dot" style="background:${item.color}"></span>` : ''}${item.name} <strong>${item.pct}%</strong></span>`
          )
          .join('');

      let statusBanner = '';
      if (!preview.valid) statusBanner = `<div class="warn-box">⚠️ ${preview.reason}</div>`;
      else if (!freeNest) statusBanner = `<div class="warn-box">🪺 All nests are occupied! Hatch an egg or build a new nest.</div>`;
      else if (atDragonCap) statusBanner = `<div class="warn-box">🐉 Island dragon cap (${LIMITS.maxDragons}) reached (editable in src/config.js).</div>`;
      else statusBanner = `<div class="ok-box">✨ Compatible pair! Egg will be placed in <strong>${freeNest.name}</strong>.</div>`;

      this.elSanctuaryBody.innerHTML = `
        <div class="breed-selectors">
          <div><label class="setting-label">Parent 1</label><select id="sel-parent-a" class="warm-select">${makeOptions(this.parentAId)}</select></div>
          <div><label class="setting-label">Parent 2</label><select id="sel-parent-b" class="warm-select">${makeOptions(this.parentBId)}</select></div>
        </div>
        ${statusBanner}
        <div class="preview-card">
          <div class="preview-title">Likely Offspring Preview</div>
          <div class="preview-row"><span>Element</span><div class="chip-wrap">${renderChips(preview.elements)}</div></div>
          <div class="preview-row"><span>Colors</span><div class="chip-wrap">${renderChips(preview.palettes)}</div></div>
          <div class="preview-row"><span>Wings</span><div class="chip-wrap">${renderChips(preview.wings, 2)}</div></div>
          <div class="preview-row"><span>Horns</span><div class="chip-wrap">${renderChips(preview.horns, 2)}</div></div>
          <div class="preview-row"><span>Tail & Size</span><div class="chip-wrap">${renderChips(preview.tails, 2)} ${renderChips(preview.sizes, 2)}</div></div>
          <div class="preview-row"><span>Rare Mutation</span><div class="chip-wrap"><span class="trait-chip">⭐ ${preview.mutationPct}% chance</span></div></div>
        </div>
        <button class="action-btn primary" id="btn-confirm-breed" style="width:100%; margin-top:10px;" ${!preview.valid || !freeNest || atDragonCap ? 'disabled' : ''}>
          💞 Breed Pair & Lay Egg
        </button>
      `;

      this.elSanctuaryBody.querySelector('#sel-parent-a')?.addEventListener('change', (e) => {
        this.parentAId = e.target.value;
        this._renderSanctuary(state, nightFactor);
      });
      this.elSanctuaryBody.querySelector('#sel-parent-b')?.addEventListener('change', (e) => {
        this.parentBId = e.target.value;
        this._renderSanctuary(state, nightFactor);
      });
      this.elSanctuaryBody.querySelector('#btn-confirm-breed')?.addEventListener('click', () => {
        if (freeNest) this.cb.onBreedPair(this.parentAId, this.parentBId, freeNest.id);
      });
    } else if (this.sanctuaryTab === 'tree') {
      if (!dragons.length) {
        this.elSanctuaryBody.innerHTML = '<div class="empty-note">Hatch your first dragon to begin your island family tree!</div>';
        return;
      }
      if (!this.treeDragonId || !dragons.some((d) => d.id === this.treeDragonId)) {
        this.treeDragonId = state.selectedDragonId || dragons[0].id;
      }
      const focus = dragons.find((d) => d.id === this.treeDragonId) || dragons[0];
      const tree = buildFamilyTree(focus, dragons);

      const nodeCard = (d, label) => {
        if (!d) return `<div class="tree-node muted"><small>${label}</small><div>Wild Origin</div></div>`;
        const pal = d.genes ? COLOR_PALETTES[d.genes.paletteId]?.primary : '#c9b79c';
        const el = ELEMENTS[d.element]?.name || 'Wild';
        return `<div class="tree-node"><small>${label}</small><div><span class="swatch-dot" style="background:${pal}"></span><strong>${d.name}</strong></div><div class="tree-sub">${el}${d.genes?.mutation ? ' · ⭐' : ''}</div></div>`;
      };

      const gpList = [...(tree.grandparents[0] || []), ...(tree.grandparents[1] || [])];
      this.elSanctuaryBody.innerHTML = `
        <div style="margin-bottom:10px;">
          <label class="setting-label">Inspect Lineage</label>
          <select id="sel-tree-dragon" class="warm-select">
            ${dragons.map((d) => `<option value="${d.id}" ${d.id === focus.id ? 'selected' : ''}>${d.name} (Gen ${d.generation || 1})</option>`).join('')}
          </select>
        </div>
        <div class="tree-grid">
          <div class="tree-row">${gpList.length ? gpList.map((g) => nodeCard(g, 'Grandparent')).join('') : '<div class="tree-node muted">No known grandparents</div>'}</div>
          <div class="tree-row">${tree.parents.length ? tree.parents.map((p, i) => nodeCard(p, `Parent ${i + 1}`)).join('') : nodeCard(null, 'Origin')}</div>
          <div class="tree-row">${nodeCard(focus, `Selected · Gen ${focus.generation || 1}`)}</div>
          <div class="tree-row">${tree.children.length ? tree.children.map((c) => nodeCard(c, 'Offspring')).join('') : '<div class="tree-node muted">No offspring yet</div>'}</div>
        </div>
      `;

      this.elSanctuaryBody.querySelector('#sel-tree-dragon')?.addEventListener('change', (e) => {
        this.treeDragonId = e.target.value;
        this._renderSanctuary(state, nightFactor);
      });
    } else if (this.sanctuaryTab === 'nests') {
      const inv = state.player.inventory;
      const canAfford =
        (inv.driftwood || 0) >= NEST_BUILD_COST.driftwood &&
        (inv.meadow_stone || 0) >= NEST_BUILD_COST.meadow_stone;
      const canBuildMore = state.world.nests.length < LIMITS.maxNests;

      const listHtml = state.world.nests
        .map((n) => {
          const egg = state.eggs.find((e) => !e.hatched && e.location === 'nest' && e.nestId === n.id);
          const status = egg ? `🥚 ${egg.name} (${Math.round(egg.progress * 100)}%)` : 'Empty & Ready';
          return `<div class="nest-row"><div><strong>${n.name}</strong> <span class="stage-pill">${n.kind}</span></div><div class="tree-sub">${status}</div></div>`;
        })
        .join('');

      this.elSanctuaryBody.innerHTML = `
        <div class="nest-list">${listHtml}</div>
        <div class="empty-note" style="margin-top:10px;">
          Nests: <strong>${state.world.nests.length}/${LIMITS.maxNests}</strong> ·
          Build Cost: 🪵 ${NEST_BUILD_COST.driftwood} Driftwood + 🪨 ${NEST_BUILD_COST.meadow_stone} Stone
        </div>
        <div class="action-grid" style="margin-top:8px;">
          <button class="action-btn primary" id="btn-build-warmth" ${!canAfford || !canBuildMore ? 'disabled' : ''}>+ Warmth Nest</button>
          <button class="action-btn" id="btn-build-moon" ${!canAfford || !canBuildMore ? 'disabled' : ''}>+ Moonlight Nest</button>
        </div>
      `;

      this.elSanctuaryBody.querySelector('#btn-build-warmth')?.addEventListener('click', () => this.cb.onBuildNest('warmth'));
      this.elSanctuaryBody.querySelector('#btn-build-moon')?.addEventListener('click', () => this.cb.onBuildNest('moonlight'));
    }
  }
}
