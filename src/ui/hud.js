import { GRAPHICS_PRESETS } from '../config.js';
import { ELEMENTS, getGrowthStage, getNextGrowthStage } from '../data/dragons.js';
import { COLOR_PALETTES, HORN_STYLES, WING_STYLES } from '../data/genes.js';

const TUTORIAL_TEXT = [
  'Follow the golden light into the northwest meadow to find your first dragon egg.',
  'Carry the warm egg back to the cozy Hearth Nest near your cottage.',
  'Keep the egg warm in the Hearth Nest — tap Warm or use a Hearth Ember!',
  'Your hatchling is here! Feed it a Sunberry, pet it, or play together.'
];

function formatTimeOfDay(t) {
  const hour24 = Math.floor(t * 24) % 24;
  if (hour24 >= 6 && hour24 < 11) return '🌅 Morning';
  if (hour24 >= 11 && hour24 < 17) return '☀️ Afternoon';
  if (hour24 >= 17 && hour24 < 20) return '🌇 Golden Dusk';
  return '🌙 Starlight';
}

export class HudManager {
  constructor(root, callbacks) {
    this.root = root;
    this.cb = callbacks;
    this.settingsOpen = false;
    this.tutorialDismissed = false;
    this.touchControlsVisible = callbacks.isTouchDevice;
    this.resetArmed = false;

    this._buildDom();
    this._bindJoystick();
  }

  _buildDom() {
    this.root.innerHTML = `
      <div class="top-bar">
        <div class="pill-group hud-interactive">
          <div class="pill" id="hud-day">Day 1 · ☀️ Morning</div>
          <div class="pill" id="hud-inv">🍒 0 · ✨ 0 · 🪵 0 · 🪨 0</div>
        </div>
        <div class="pill-group hud-interactive">
          <button class="icon-btn" id="btn-mute" title="Toggle Audio">🔊 Sound</button>
          <button class="icon-btn" id="btn-settings" title="Settings">⚙️ Settings</button>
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

      <div class="bottom-dock">
        <div id="companion-slot" class="hud-interactive"></div>
        <div class="controls-hint">
          WASD Move · Space Jump · Drag Orbit · Scroll Zoom · E Interact
        </div>
      </div>

      <div class="touch-layer ${this.touchControlsVisible ? '' : 'hidden'}" id="touch-layer">
        <div class="joystick-zone" id="joy-zone">
          <div class="joystick-knob" id="joy-knob"></div>
        </div>
        <div class="touch-actions">
          <button class="touch-circle accent" id="touch-act">Act</button>
          <button class="touch-circle" id="touch-jump">Jump</button>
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
    this.elInv = this.root.querySelector('#hud-inv');
    this.elMute = this.root.querySelector('#btn-mute');
    this.elTutorial = this.root.querySelector('#tutorial-banner');
    this.elTutorialText = this.root.querySelector('#tutorial-text');
    this.elPrompt = this.root.querySelector('#interact-prompt');
    this.elPromptLabel = this.root.querySelector('#interact-label');
    this.elCompanion = this.root.querySelector('#companion-slot');
    this.elToastStack = this.root.querySelector('#toast-stack');
    this.elSettings = this.root.querySelector('#settings-modal');
    this.elTouchLayer = this.root.querySelector('#touch-layer');
    this.elToggleTouch = this.root.querySelector('#btn-toggle-touch');
    this.elResetBtn = this.root.querySelector('#btn-reset-save');

    this.elMute.addEventListener('click', () => this.cb.onToggleMute());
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

    this.root.querySelector('#btn-save-now').addEventListener('click', () => {
      this.cb.onSaveNow();
    });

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
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = clientX - cx;
      let dy = clientY - cy;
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

  showToast(message) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    this.elToastStack.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 3200);
  }

  setInteractPrompt(label) {
    if (!label) {
      this.elPrompt.classList.add('hidden');
      return;
    }
    this.elPromptLabel.textContent = label;
    this.elPrompt.classList.remove('hidden');
  }

  render(state) {
    // Top status
    this.elDay.textContent = `Day ${state.world.day} · ${formatTimeOfDay(state.world.timeOfDay)}`;
    const inv = state.player.inventory;
    this.elInv.textContent = `🍒 ${inv.sunberry || 0} · ✨ ${inv.warm_ember || 0} · 🪵 ${inv.driftwood || 0} · 🪨 ${inv.meadow_stone || 0}`;
    this.elMute.textContent = state.settings.muted ? '🔇 Muted' : '🔊 Sound';

    // Settings active preset highlight
    this.root.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.preset === state.settings.graphics);
    });

    // Gentle tutorial banner
    if (!this.tutorialDismissed && state.tutorialStep < TUTORIAL_TEXT.length) {
      this.elTutorialText.textContent = TUTORIAL_TEXT[state.tutorialStep];
      this.elTutorial.classList.remove('hidden');
    } else {
      this.elTutorial.classList.add('hidden');
    }

    // Companion slot: either active dragon card OR warming egg card
    const dragon = state.dragons[0];
    const egg = state.eggs[0];

    if (dragon) {
      this._renderDragonCard(dragon, inv);
    } else if (egg && !egg.hatched && egg.location === 'nest') {
      this._renderEggCard(egg, inv);
    } else {
      this.elCompanion.innerHTML = '';
    }
  }

  _renderEggCard(egg, inv) {
    const pct = Math.round(egg.progress * 100);
    const embers = inv.warm_ember || 0;
    const elem = ELEMENTS[egg.element] || ELEMENTS.fire;

    this.elCompanion.innerHTML = `
      <div class="companion-card">
        <div class="card-header">
          <div class="card-title">🥚 ${egg.name}</div>
          <span class="stage-pill">${elem.name}</span>
        </div>
        <div class="card-meta">Warming gently in the Hearth Nest...</div>
        <div class="meter-row">
          <span>Warmth</span>
          <div class="meter-track"><div class="meter-fill fill-warm" style="width:${pct}%"></div></div>
          <span>${pct}%</span>
        </div>
        <div class="action-grid">
          <button class="action-btn primary" id="btn-warm-egg">🔥 Warm Gently</button>
          <button class="action-btn" id="btn-use-ember" ${embers < 1 ? 'disabled' : ''}>
            ✨ Ember (${embers})
          </button>
        </div>
      </div>
    `;

    this.elCompanion.querySelector('#btn-warm-egg')?.addEventListener('click', () => this.cb.onWarmEgg(false));
    this.elCompanion.querySelector('#btn-use-ember')?.addEventListener('click', () => this.cb.onWarmEgg(true));
  }

  _renderDragonCard(dragon, inv) {
    const stage = getGrowthStage(dragon.xp);
    const nextStage = getNextGrowthStage(dragon.xp);
    const elem = ELEMENTS[dragon.element] || ELEMENTS.fire;
    const pal = COLOR_PALETTES[dragon.genes.paletteId]?.name || 'Warm';
    const wings = WING_STYLES[dragon.genes.wingStyle]?.name || 'Leaf';
    const horns = HORN_STYLES[dragon.genes.hornStyle]?.name || 'Nubs';
    const berries = inv.sunberry || 0;

    const xpLabel = nextStage ? `${dragon.xp}/${nextStage.minXp} XP` : 'Max Stage';

    this.elCompanion.innerHTML = `
      <div class="companion-card">
        <div class="card-header">
          <div class="card-title">🐉 ${dragon.name}</div>
          <span class="stage-pill">${stage.name} · ${xpLabel}</span>
        </div>
        <div class="card-meta">
          ${elem.name} · ${dragon.temperament} · ${pal}, ${wings}, ${horns}
        </div>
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
          <button class="action-btn primary" id="btn-feed" ${berries < 1 ? 'disabled' : ''}>
            🍒 Feed (${berries})
          </button>
          <button class="action-btn" id="btn-pet">💛 Pet</button>
          <button class="action-btn" id="btn-play">✨ Play</button>
          <button class="action-btn" id="btn-sleep">${dragon.resting ? '☀️ Wake' : '💤 Rest'}</button>
        </div>
        <div class="order-row">
          <span>Order: ${dragon.order}</span>
          <button class="order-toggle" id="btn-order">
            Switch to ${dragon.order === 'Follow' ? 'Guard Nest' : 'Follow Me'}
          </button>
        </div>
      </div>
    `;

    this.elCompanion.querySelector('#btn-feed')?.addEventListener('click', () => this.cb.onDragonAction('eat'));
    this.elCompanion.querySelector('#btn-pet')?.addEventListener('click', () => this.cb.onDragonAction('pet'));
    this.elCompanion.querySelector('#btn-play')?.addEventListener('click', () => this.cb.onDragonAction('play'));
    this.elCompanion.querySelector('#btn-sleep')?.addEventListener('click', () => this.cb.onDragonAction('toggleSleep'));
    this.elCompanion.querySelector('#btn-order')?.addEventListener('click', () => this.cb.onToggleOrder());
  }
}
