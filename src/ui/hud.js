// @broodisle-phase6
import { DEFENSE_COSTS, GRAPHICS_PRESETS, LIMITS, NEST_BUILD_COST, WORLD } from '../config.js';
import { ELEMENTS, getGrowthStage, getNextGrowthStage } from '../data/dragons.js';
import { CATALYST_IDS, ITEMS, TREAT_PRIORITY } from '../data/items.js';
import {
  BREEDING_CONTRACTS,
  DRAGON_ACCESSORIES,
  ELEMENTAL_BEACONS,
  STORY_CHAPTERS,
  TRADING_OFFERS,
  VILLAGE_NPCS,
  VILLAGE_UPGRADES
} from '../data/quests.js';
import { getActiveChapter, getCodexSummary, getNextOpenContract, hasUpgrade } from '../systems/progression.js';
import { MAX_TREE_EGGS } from '../world/eggTree.js';
import { GARDEN_CROPS } from '../world/sporeglowMarsh.js';
import { TEA_RECIPES } from '../world/blossomTerraces.js';
import { OUTER_ISLE_CONTRACTS, OUTER_CODEX_LORE } from '../data/outerObjectives.js';
import { FOREST_BLESSINGS } from '../world/magicalForest.js';
import { COLOR_PALETTES, HORN_STYLES, RARE_MUTATIONS, WING_STYLES } from '../data/genes.js';
import { FLOATING_PLATFORMS, LANDMARKS, WEATHER_TYPES } from '../data/landmarks.js';
import { DIFFICULTIES, RAIDER_COVE_CAMP } from '../data/raids.js';
import { buildFamilyTree, previewOffspring } from '../systems/breeding.js';
import { getEggConditionMultiplier, isWildEggLocation } from '../entities/egg.js';
import { getTerrainHeight } from '../world/terrain.js';

const TUTORIAL_TEXT = [
  'Follow the golden light into the northwest meadow to find your first dragon egg.',
  'Carry the warm egg back to a Nest near your cottage or pond.',
  'Keep the egg cozy in the nest — tap Warm or use a Hearth Ember!',
  'Your hatchling is here! Feed, pet, play, or train it to help it grow.',
  'Build towers & walls in 🛡️ Defend (V), press X for dragon abilities, and use 🗺️ Map (M) to explore!'
];

function formatTimeOfDay(t) {
  const hour24 = Math.floor(t * 24) % 24;
  if (hour24 >= 6 && hour24 < 11) return '🌅 Morning';
  if (hour24 >= 11 && hour24 < 17) return '☀️ Afternoon';
  if (hour24 >= 17 && hour24 < 20) return '🌇 Dusk';
  return '✨ Night';
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class HudManager {
  constructor(root, callbacks) {
    this.root = root;
    this.cb = callbacks;
    this.settingsOpen = false;
    this.sanctuaryOpen = false;
    this.mapOpen = false;
    this.defenseOpen = false;
    this.codexOpen = false;
    this.codexTab = 'story';
    this.npcOpen = false;
    this.activeNpcId = null;
    this.eggInspectOpen = false;
    this.eggTreeOpen = false;
    this.gardenOpen = false;
    this.activePlotId = null;
    this.teaOpen = false;
    this.altarOpen = false;
    this._lastCodexKey = '';
    this.sanctuaryTab = 'breed';
    this.parentAId = null;
    this.parentBId = null;
    this.treeDragonId = null;
    this.renamingDragonId = null;
    this.tutorialDismissed = false;
    this.touchControlsVisible = callbacks.isTouchDevice;
    this.cardCollapsed =
      typeof window !== 'undefined' && (window.innerWidth < 760 || window.innerHeight < 500);
    this.showFps = false;
    this.resetArmed = false;
    this.mobileGateActive = false;
    this.mobileGateDismissedFs = false;
    this.mapBaseCanvas = null;

    // Smart render fingerprints to prevent innerHTML clobbering during clicks & selects
    this._lastRosterKey = '';
    this._lastCompanionKey = '';
    this._lastSanctuaryKey = '';
    this._lastDefenseKey = '';
    this._lastLandmarkKey = '';

    this._buildDom();
    this._bindJoystick();
  }

  _buildDom() {
    const canFullscreen = Boolean(document.documentElement.requestFullscreen);

    this.root.innerHTML = `
      <div class="top-bar">
        <div class="pill-group hud-interactive">
          <div class="pill" id="hud-day">Day 1 · ☀️ Morning</div>
          <div class="pill" id="hud-region">🏡 Home Village</div>
          <div class="pill" id="hud-village-hp">🏘️ 100%</div>
          <div class="pill" id="hud-inv">🍒 0 · 🍎 0 · ✨ 0 · 🪵 0 · 🪨 0</div>
          <div class="pill hidden" id="hud-fps">60 FPS</div>
        </div>
        <div class="pill-group hud-interactive">
          <button class="icon-btn" id="btn-codex" title="Story, Codex & Upgrades (J)">📖 Journal</button>
          <button class="icon-btn" id="btn-defense" title="Village Defense & Build (V)">🛡️ Defend</button>
          <button class="icon-btn" id="btn-map" title="Island Map (M)">🗺️ Map</button>
          <button class="icon-btn" id="btn-sanctuary" title="Breeding & Family Tree (B)">🥚 Sanctuary</button>
          <button class="icon-btn" id="btn-weather" title="Cycle Gentle Weather">☀️ Clear</button>
          <button class="icon-btn" id="btn-time-skip" title="Toggle Day / Fireflies Night">✨ Night</button>
          ${canFullscreen ? '<button class="icon-btn" id="btn-fullscreen" title="Toggle Fullscreen">⛶</button>' : ''}
          <button class="icon-btn" id="btn-mute" title="Toggle Audio">🔊</button>
          <button class="icon-btn" id="btn-settings" title="Settings">⚙️</button>
        </div>
      </div>

      <div class="quest-tracker hud-interactive" id="quest-tracker" title="Click to open Journal & Codex">
        <div class="quest-tracker-title">
          <span id="qt-title">📜 Chapter 1</span>
          <span id="qt-beacons">🔥 0/7</span>
        </div>
        <div id="qt-desc">Find and hatch your first dragon egg.</div>
      </div>

      <div class="raid-banner hud-interactive hidden" id="raid-banner">
        <span class="raid-badge" id="raid-badge">⚠️ Warning</span>
        <span id="raid-banner-text"></span>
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
        <div style="display:flex; gap:6px;">
          <button class="action-btn primary" id="btn-flight-ability" style="flex:1;">✨ Power (X)</button>
          <button class="action-btn" id="btn-dismount-hud" style="flex:1;">⬇️ Land (R)</button>
        </div>
      </div>

      <div class="bottom-dock">
        <div class="left-dock-stack hud-interactive">
          <div id="roster-slot" class="roster-strip"></div>
          <div id="companion-slot"></div>
        </div>
        <div class="controls-hint" id="controls-hint">
          WASD Move · Space Jump · E Interact · X Ability · R Ride · V Defend · B Sanctuary · M Map
        </div>
      </div>

      <div class="touch-layer ${this.touchControlsVisible ? '' : 'hidden'}" id="touch-layer">
        <div class="joystick-zone" id="joy-zone">
          <div class="joystick-knob" id="joy-knob"></div>
        </div>
        <div class="touch-actions" id="touch-ground-actions">
          <button class="touch-circle accent" id="touch-ability">✨</button>
          <button class="touch-circle accent" id="touch-act">Act</button>
          <button class="touch-circle" id="touch-jump">Jump</button>
        </div>
        <div class="touch-actions hidden" id="touch-flight-actions">
          <div class="touch-flight-grid">
            <button class="touch-circle flight-sm accent" id="touch-flight-up">Climb</button>
            <button class="touch-circle flight-sm accent" id="touch-flight-boost">Boost</button>
            <button class="touch-circle flight-sm" id="touch-flight-down">Dive</button>
            <button class="touch-circle flight-sm accent" id="touch-flight-power">✨</button>
            <button class="touch-circle flight-sm" id="touch-flight-land" style="grid-column: span 2; width:100%; border-radius:999px; height:44px;">Land</button>
          </div>
        </div>
      </div>

      <div class="modal-backdrop hud-interactive hidden" id="defense-modal">
        <div class="modal-card modal-wide">
          <div class="modal-header-row">
            <h3 class="modal-title" style="margin:0;">🛡️ Village Defenses &amp; Raids</h3>
            <span class="pause-pill">⏸ Paused</span>
            <button class="icon-btn" id="btn-close-defense" style="min-height:34px; padding:4px 12px;">Close</button>
          </div>
          <div id="defense-body"></div>
        </div>
      </div>

      <div class="modal-backdrop hud-interactive hidden" id="map-modal">
        <div class="modal-card modal-map">
          <div class="modal-header-row">
            <h3 class="modal-title" style="margin:0;">🗺️ Broodisle Atlas</h3>
            <span class="stage-pill" id="map-discovered-count">1 / 10 Regions</span>
            <span class="stage-pill" id="map-eggs-count">🥚 0 / 7 Wild Eggs</span>
            <button class="icon-btn" id="btn-close-map" style="min-height:34px; padding:4px 12px;">Close</button>
          </div>
          <div class="map-layout">
            <div class="map-canvas-wrap">
              <canvas id="island-map-canvas" width="320" height="320"></canvas>
              <div class="map-legend">
                <span>▲ You</span>
                <span>🥚 Egg</span>
                <span>🐉 Dragon</span>
                <span>🔴 Raider</span>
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
            <span class="pause-pill">⏸ Paused</span>
            <button class="icon-btn" id="btn-close-sanctuary" style="min-height:34px; padding:4px 12px;">Close</button>
          </div>
          <div class="tab-row">
            <button class="tab-btn active" data-tab="breed">💞 Breed &amp; Preview</button>
            <button class="tab-btn" data-tab="tree">🌿 Family Tree</button>
            <button class="tab-btn" data-tab="nests">🪺 Nests</button>
          </div>
          <div id="sanctuary-body"></div>
        </div>
      </div>

      <div class="modal-backdrop hud-interactive hidden" id="settings-modal">
        <div class="modal-card">
          <div class="modal-header-row">
            <h3 class="modal-title" style="margin:0;">Broodisle Settings</h3>
            <span class="pause-pill">⏸ Paused</span>
          </div>

          <div class="setting-row">
            <span class="setting-label">Raid Difficulty</span>
            <div class="preset-row" id="difficulty-row">
              ${Object.values(DIFFICULTIES)
                .map((d) => `<button class="preset-btn" data-difficulty="${d.id}">${d.name}</button>`)
                .join('')}
            </div>
          </div>

          <div class="setting-row">
            <span class="setting-label">Graphics Quality</span>
            <div class="preset-row" id="preset-row">
              ${Object.values(GRAPHICS_PRESETS)
                .map((p) => `<button class="preset-btn" data-preset="${p.id}">${p.label}</button>`)
                .join('')}
            </div>
          </div>

          <div class="setting-row" style="display:flex; gap:8px;">
            <button class="action-btn" id="btn-toggle-touch" style="flex:1;">
              Touch: ${this.touchControlsVisible ? 'Shown' : 'Hidden'}
            </button>
            <button class="action-btn" id="btn-toggle-fps" style="flex:1;">
              FPS: Off
            </button>
          </div>

          <div class="setting-row">
            <button class="action-btn" id="btn-toggle-arrow-alt" style="width:100%;">
              Flight ↑/↓ Arrows: Climb / Dive
            </button>
          </div>

          <div class="setting-row">
            <button class="action-btn" id="btn-unstuck" style="width:100%;">
              🏡 Return to Home Village (Unstuck)
            </button>
          </div>

          <div class="setting-row" style="display:flex; gap:8px;">
            <button class="action-btn primary" id="btn-save-now" style="flex:1;">Save Island</button>
            <button class="action-btn danger-btn" id="btn-reset-save" style="flex:1;">Reset Save</button>
          </div>

          <button class="action-btn" id="btn-close-settings" style="width:100%;">Close (Esc)</button>
        </div>
      </div>

      <div class="modal-backdrop hud-interactive hidden" id="codex-modal">
        <div class="modal-card modal-wide">
          <div class="modal-header-row">
            <h3 class="modal-title" style="margin:0;">📖 Broodisle Journal &amp; Codex</h3>
            <span class="pause-pill">⏸ Paused</span>
            <button class="icon-btn" id="btn-close-codex" style="min-height:34px; padding:4px 12px;">Close</button>
          </div>
          <div class="tab-row" style="grid-template-columns: repeat(4, 1fr);">
            <button class="tab-btn active" data-ctab="story">📜 Story</button>
            <button class="tab-btn" data-ctab="codex">🧭 Codex</button>
            <button class="tab-btn" data-ctab="upgrades">🏘️ Village</button>
            <button class="tab-btn" data-ctab="trade">⛺ Trade</button>
          </div>
          <div id="codex-body"></div>
        </div>
      </div>

      <div class="modal-backdrop hud-interactive hidden" id="garden-modal">
        <div class="modal-card">
          <div class="modal-header-row">
            <h3 class="modal-title" style="margin:0;">🍄 Sporeglow Treat Garden</h3>
            <button class="icon-btn" id="btn-close-garden" style="min-height:34px; padding:4px 12px;">Close</button>
          </div>
          <div id="garden-body"></div>
        </div>
      </div>

      <div class="modal-backdrop hud-interactive hidden" id="altar-modal">
        <div class="modal-card modal-wide">
          <div class="modal-header-row">
            <h3 class="modal-title" style="margin:0;">🔮 Arcane Enchantment Altar</h3>
            <span class="pause-pill">⏸ Paused</span>
            <button class="icon-btn" id="btn-close-altar" style="min-height:34px; padding:4px 12px;">Close</button>
          </div>
          <div id="altar-body"></div>
        </div>
      </div>

      <div class="modal-backdrop hud-interactive hidden" id="tea-modal">
        <div class="modal-card modal-wide">
          <div class="modal-header-row">
            <h3 class="modal-title" style="margin:0;">🌸 Blossom Tea Pavilion</h3>
            <span class="pause-pill">⏸ Paused</span>
            <button class="icon-btn" id="btn-close-tea" style="min-height:34px; padding:4px 12px;">Close</button>
          </div>
          <div id="tea-body"></div>
        </div>
      </div>

      <div class="modal-backdrop hud-interactive hidden" id="egg-inspect-modal">
        <div class="modal-card">
          <div class="modal-header-row">
            <h3 class="modal-title" style="margin:0;">🔮 Mystery Bred Egg</h3>
            <button class="icon-btn" id="btn-close-egg-inspect" style="min-height:34px; padding:4px 12px;">Close</button>
          </div>
          <div id="egg-inspect-body"></div>
        </div>
      </div>

      <div class="modal-backdrop hud-interactive hidden" id="egg-tree-modal">
        <div class="modal-card modal-wide">
          <div class="modal-header-row">
            <h3 class="modal-title" style="margin:0;">🌳 Egg Cradle Tree</h3>
            <span class="pause-pill">⏸ Paused</span>
            <button class="icon-btn" id="btn-close-egg-tree" style="min-height:34px; padding:4px 12px;">Close</button>
          </div>
          <div id="egg-tree-body"></div>
        </div>
      </div>

      <div class="modal-backdrop hud-interactive hidden" id="npc-modal">
        <div class="modal-card">
          <div class="modal-header-row">
            <h3 class="modal-title" id="npc-modal-title" style="margin:0;">Villager</h3>
            <button class="icon-btn" id="btn-close-npc" style="min-height:34px; padding:4px 12px;">Close</button>
          </div>
          <div id="npc-modal-body"></div>
        </div>
      </div>

      <div class="mobile-gate hidden" id="mobile-gate-overlay">
        <div class="mobile-gate-card">
          <div class="rotate-ring" aria-hidden="true">↻</div>
          <h3 class="mobile-gate-title" id="mobile-gate-title">Play in Landscape &amp; Fullscreen</h3>
          <p class="mobile-gate-desc" id="mobile-gate-desc">
            Rotate your device sideways and tap below to lock landscape fullscreen for the best Broodisle experience.
          </p>
          <button class="action-btn primary" id="btn-enter-landscape-fs" style="width:100%; min-height:44px;">
            ⛶ Enter Landscape Fullscreen
          </button>
          <button class="mobile-gate-skip hidden" id="btn-skip-fs">
            Continue in landscape without fullscreen
          </button>
        </div>
      </div>
    `;

    this.elDay = this.root.querySelector('#hud-day');
    this.elRegion = this.root.querySelector('#hud-region');
    this.elVillageHp = this.root.querySelector('#hud-village-hp');
    this.elInv = this.root.querySelector('#hud-inv');
    this.elFps = this.root.querySelector('#hud-fps');
    this.elMute = this.root.querySelector('#btn-mute');
    this.elWeather = this.root.querySelector('#btn-weather');
    this.elTimeSkip = this.root.querySelector('#btn-time-skip');
    this.elRaidBanner = this.root.querySelector('#raid-banner');
    this.elRaidBadge = this.root.querySelector('#raid-badge');
    this.elRaidText = this.root.querySelector('#raid-banner-text');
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
    this.elDefenseModal = this.root.querySelector('#defense-modal');
    this.elDefenseBody = this.root.querySelector('#defense-body');
    this.elCodexModal = this.root.querySelector('#codex-modal');
    this.elCodexBody = this.root.querySelector('#codex-body');
    this.elGardenModal = this.root.querySelector('#garden-modal');
    this.elGardenBody = this.root.querySelector('#garden-body');
    this.elAltarModal = this.root.querySelector('#altar-modal');
    this.elAltarBody = this.root.querySelector('#altar-body');
    this.elTeaModal = this.root.querySelector('#tea-modal');
    this.elTeaBody = this.root.querySelector('#tea-body');
    this.elEggInspectModal = this.root.querySelector('#egg-inspect-modal');
    this.elEggInspectBody = this.root.querySelector('#egg-inspect-body');
    this.elEggTreeModal = this.root.querySelector('#egg-tree-modal');
    this.elEggTreeBody = this.root.querySelector('#egg-tree-body');
    this.elNpcModal = this.root.querySelector('#npc-modal');
    this.elNpcTitle = this.root.querySelector('#npc-modal-title');
    this.elNpcBody = this.root.querySelector('#npc-modal-body');
    this.elQtTitle = this.root.querySelector('#qt-title');
    this.elQtBeacons = this.root.querySelector('#qt-beacons');
    this.elQtDesc = this.root.querySelector('#qt-desc');
    this.elMapModal = this.root.querySelector('#map-modal');
    this.elMapCanvas = this.root.querySelector('#island-map-canvas');
    this.elMapCount = this.root.querySelector('#map-discovered-count');
    this.elMapEggsCount = this.root.querySelector('#map-eggs-count');
    this.elLandmarkList = this.root.querySelector('#landmark-list');
    this.elTouchLayer = this.root.querySelector('#touch-layer');
    this.elToggleTouch = this.root.querySelector('#btn-toggle-touch');
    this.elToggleFps = this.root.querySelector('#btn-toggle-fps');
    this.elMobileGate = this.root.querySelector('#mobile-gate-overlay');
    this.elMobileGateTitle = this.root.querySelector('#mobile-gate-title');
    this.elMobileGateDesc = this.root.querySelector('#mobile-gate-desc');
    this.elMobileGateBtn = this.root.querySelector('#btn-enter-landscape-fs');
    this.elMobileGateSkip = this.root.querySelector('#btn-skip-fs');
    this.elToggleArrowAlt = this.root.querySelector('#btn-toggle-arrow-alt');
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
    this.root.querySelector('#btn-fullscreen')?.addEventListener('click', () => this.cb.onToggleFullscreen?.());

    this.root.querySelector('#btn-codex').addEventListener('click', () => this.toggleCodex(true));
    this.root.querySelector('#quest-tracker').addEventListener('click', () => this.toggleCodex(true));
    this.root.querySelector('#btn-close-codex').addEventListener('click', () => this.toggleCodex(false));
    this.elCodexModal.addEventListener('click', (e) => {
      if (e.target === this.elCodexModal) this.toggleCodex(false);
    });
    this.root.querySelectorAll('[data-ctab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.codexTab = btn.dataset.ctab;
        this._lastCodexKey = '';
        this.cb.onRequestRender();
      });
    });
    this.root.querySelector('#btn-close-garden').addEventListener('click', () => this.toggleGarden(false));
    this.elGardenModal.addEventListener('click', (e) => {
      if (e.target === this.elGardenModal) this.toggleGarden(false);
    });
    this.root.querySelector('#btn-close-altar').addEventListener('click', () => this.toggleAltar(false));
    this.elAltarModal.addEventListener('click', (e) => {
      if (e.target === this.elAltarModal) this.toggleAltar(false);
    });
    this.root.querySelector('#btn-close-tea').addEventListener('click', () => this.toggleTea(false));
    this.elTeaModal.addEventListener('click', (e) => {
      if (e.target === this.elTeaModal) this.toggleTea(false);
    });
    this.root.querySelector('#btn-close-egg-inspect').addEventListener('click', () => this.toggleEggInspect(false));
    this.elEggInspectModal.addEventListener('click', (e) => {
      if (e.target === this.elEggInspectModal) this.toggleEggInspect(false);
    });
    this.root.querySelector('#btn-close-egg-tree').addEventListener('click', () => this.toggleEggTree(false));
    this.elEggTreeModal.addEventListener('click', (e) => {
      if (e.target === this.elEggTreeModal) this.toggleEggTree(false);
    });
    this.root.querySelector('#btn-close-npc').addEventListener('click', () => this.toggleNpc(false));
    this.elNpcModal.addEventListener('click', (e) => {
      if (e.target === this.elNpcModal) this.toggleNpc(false);
    });
    this.root.querySelector('#btn-defense').addEventListener('click', () => this.toggleDefense(true));
    this.root.querySelector('#btn-close-defense').addEventListener('click', () => this.toggleDefense(false));
    this.elDefenseModal.addEventListener('click', (e) => {
      if (e.target === this.elDefenseModal) this.toggleDefense(false);
    });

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
        this._lastSanctuaryKey = '';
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
    this.root.querySelector('#touch-ability').addEventListener('click', () => this.cb.onCastAbility());
    this.root.querySelector('#touch-flight-power').addEventListener('click', () => this.cb.onCastAbility());
    this.root.querySelector('#btn-flight-ability').addEventListener('click', () => this.cb.onCastAbility());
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
      if (btn) this.cb.onChangeGraphics(btn.dataset.preset);
    });
    this.root.querySelector('#difficulty-row').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-difficulty]');
      if (btn) this.cb.onChangeDifficulty(btn.dataset.difficulty);
    });

    this.elToggleTouch.addEventListener('click', () => {
      this.touchControlsVisible = !this.touchControlsVisible;
      this.elTouchLayer.classList.toggle('hidden', !this.touchControlsVisible);
      this.elToggleTouch.textContent = `Touch: ${this.touchControlsVisible ? 'Shown' : 'Hidden'}`;
    });

    this.elToggleFps.addEventListener('click', () => {
      this.showFps = !this.showFps;
      this.elFps.classList.toggle('hidden', !this.showFps);
      this.elToggleFps.textContent = `FPS: ${this.showFps ? 'On' : 'Off'}`;
      this.cb.onToggleFps?.(this.showFps);
    });

    this.elToggleArrowAlt?.addEventListener('click', () => {
      this.cb.onToggleArrowAltitude?.();
    });

    this.root.querySelector('#btn-unstuck').addEventListener('click', () => {
      this.closeAllModals();
      this.cb.onUnstuckToVillage?.();
    });

    this.elMobileGateBtn?.addEventListener('click', async () => {
      const el = document.documentElement;
      const reqFs = el.requestFullscreen || el.webkitRequestFullscreen;
      if (reqFs) {
        try {
          await reqFs.call(el);
        } catch {
          // Browser blocked or unsupported; continue to orientation attempt
        }
      }
      try {
        await screen.orientation?.lock?.('landscape');
      } catch {
        // iOS Safari and some browsers require manual rotation
      }
      this.updateMobileGate();
    });

    this.elMobileGateSkip?.addEventListener('click', () => {
      this.mobileGateDismissedFs = true;
      this.updateMobileGate();
    });

    this.updateMobileGate();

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
      this.closeAllModals();
      this.tutorialDismissed = false;
      this.invalidateCache();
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

  invalidateCache() {
    this._lastRosterKey = '';
    this._lastCompanionKey = '';
    this._lastSanctuaryKey = '';
    this._lastDefenseKey = '';
    this._lastLandmarkKey = '';
  }

  updateMobileGate() {
    if (!this.elMobileGate) return false;
    const isMobileTouch = this.cb.isTouchDevice && Math.min(window.innerWidth, window.innerHeight) < 900;
    if (!isMobileTouch) {
      this.mobileGateActive = false;
      this.elMobileGate.classList.add('hidden');
      return false;
    }

    const isPortrait = window.innerHeight > window.innerWidth;
    const supportsFs = Boolean(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
    const inFullscreen = Boolean(document.fullscreenElement || document.webkitFullscreenElement);

    if (isPortrait) {
      this.mobileGateActive = true;
      this.elMobileGateTitle.textContent = 'Rotate to Landscape';
      this.elMobileGateDesc.textContent =
        'Broodisle is designed for horizontal play. Rotate your phone sideways or tap below to lock landscape fullscreen.';
      this.elMobileGateBtn.textContent = '⛶ Lock Landscape Fullscreen';
      this.elMobileGateSkip.classList.add('hidden');
      this.elMobileGate.classList.remove('hidden');
      return true;
    }

    if (supportsFs && !inFullscreen && !this.mobileGateDismissedFs) {
      this.mobileGateActive = true;
      this.elMobileGateTitle.textContent = 'Enter Fullscreen Mode';
      this.elMobileGateDesc.textContent =
        'Tap below to hide the browser bar and play Broodisle in full landscape view.';
      this.elMobileGateBtn.textContent = '⛶ Enter Fullscreen';
      this.elMobileGateSkip.classList.remove('hidden');
      this.elMobileGate.classList.remove('hidden');
      return true;
    }

    this.mobileGateActive = false;
    this.elMobileGate.classList.add('hidden');
    return false;
  }

  isAnyModalOpen() {
    return this.mobileGateActive || this.settingsOpen || this.sanctuaryOpen || this.mapOpen || this.defenseOpen || this.codexOpen || this.npcOpen || this.eggInspectOpen || this.eggTreeOpen || this.gardenOpen || this.teaOpen || this.altarOpen;
  }

  closeAllModals() {
    this.settingsOpen = false;
    this.sanctuaryOpen = false;
    this.mapOpen = false;
    this.defenseOpen = false;
    this.codexOpen = false;
    this.npcOpen = false;
    this.eggInspectOpen = false;
    this.eggTreeOpen = false;
    this.elSettings.classList.add('hidden');
    this.elSanctuary.classList.add('hidden');
    this.elMapModal.classList.add('hidden');
    this.elDefenseModal.classList.add('hidden');
    this.elCodexModal.classList.add('hidden');
    this.elNpcModal.classList.add('hidden');
    this.elEggInspectModal.classList.add('hidden');
    this.elEggTreeModal.classList.add('hidden');
    this.gardenOpen = false;
    this.teaOpen = false;
    this.elGardenModal.classList.add('hidden');
    this.elTeaModal.classList.add('hidden');
    this.altarOpen = false;
    this.elAltarModal.classList.add('hidden');
  }

  toggleAltar(open) {
    if (open) this.closeAllModals();
    this.altarOpen = open;
    this.elAltarModal.classList.toggle('hidden', !open);
    if (open) this.cb.onRequestRender();
  }

  toggleGarden(open, plotId = null) {
    if (open) this.closeAllModals();
    this.gardenOpen = open;
    if (plotId) this.activePlotId = plotId;
    this.elGardenModal.classList.toggle('hidden', !open);
    if (open) this.cb.onRequestRender();
  }

  toggleTea(open) {
    if (open) this.closeAllModals();
    this.teaOpen = open;
    this.elTeaModal.classList.toggle('hidden', !open);
    if (open) this.cb.onRequestRender();
  }

  toggleEggInspect(open) {
    if (open) this.closeAllModals();
    this.eggInspectOpen = open;
    this.elEggInspectModal.classList.toggle('hidden', !open);
    if (open) this.cb.onRequestRender();
  }

  toggleEggTree(open) {
    if (open) this.closeAllModals();
    this.eggTreeOpen = open;
    this.elEggTreeModal.classList.toggle('hidden', !open);
    if (open) this.cb.onRequestRender();
  }

  toggleCodex(open, tab = null) {
    if (open) this.closeAllModals();
    if (tab) this.codexTab = tab;
    this.codexOpen = open;
    this.elCodexModal.classList.toggle('hidden', !open);
    if (open) {
      this._lastCodexKey = '';
      this.cb.onRequestRender();
    }
  }

  toggleNpc(open, npcId = null) {
    if (open) this.closeAllModals();
    this.npcOpen = open;
    this.activeNpcId = npcId;
    this.elNpcModal.classList.toggle('hidden', !open);
    if (open) this.cb.onRequestRender();
  }

  toggleSettings(open) {
    if (open) this.closeAllModals();
    this.settingsOpen = open;
    this.elSettings.classList.toggle('hidden', !open);
  }

  toggleSanctuary(open) {
    if (open) this.closeAllModals();
    this.sanctuaryOpen = open;
    this.elSanctuary.classList.toggle('hidden', !open);
    if (open) {
      this._lastSanctuaryKey = '';
      this.cb.onRequestRender();
    }
  }

  toggleMap(open) {
    if (open) this.closeAllModals();
    this.mapOpen = open;
    this.elMapModal.classList.toggle('hidden', !open);
    if (open) {
      this._lastLandmarkKey = '';
      this.cb.onRequestRender();
    }
  }

  toggleDefense(open) {
    if (open) this.closeAllModals();
    this.defenseOpen = open;
    this.elDefenseModal.classList.toggle('hidden', !open);
    if (open) {
      this._lastDefenseKey = '';
      this.cb.onRequestRender();
    }
  }

  showToast(message) {
    // Keep toast stack tidy (max 3 simultaneous)
    while (this.elToastStack.children.length >= 3) {
      this.elToastStack.firstElementChild?.remove();
    }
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
    if (this.elPromptLabel.textContent !== label) {
      this.elPromptLabel.textContent = label;
    }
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
            r = 240; g = 216; b = 158;
          } else if (Math.hypot(wx - 68, wz + 74) < 34 && h > 5) {
            r = 112; g = 88; b = 84;
            if (Math.hypot(wx - 68, wz + 74) < 9.5) { r = 242; g = 118; b = 62; }
          } else if (Math.hypot(wx + 8, wz + 94) < 38 && h > 9) {
            r = 236; g = 246; b = 255;
          } else if (Math.hypot(wx + 54, wz + 40) < 34) {
            r = 82; g = 148; b = 84;
          } else {
            r = 134; g = 194; b = 100;
          }
          const band = Math.floor(h / 4) * 5;
          r = Math.min(255, r + band);
          g = Math.min(255, g + band);
          b = Math.min(255, b + band);
        } else if (h > WORLD.waterLevel - 1.2) {
          r = 98; g = 202; b = 218;
        }
        const idx = (py * size + px) * 4;
        img.data[idx] = r;
        img.data[idx + 1] = g;
        img.data[idx + 2] = b;
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);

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

  _renderMapModal(state, worldMeta, raidInfo) {
    const discovered = new Set(state.world.discoveredLandmarks || ['home_village']);
    this.elMapCount.textContent = `${discovered.size} / ${LANDMARKS.length} Regions`;

    const wildIds = [
      'egg_meadow_01', 'egg_pond_02', 'egg_forest_03', 'egg_cliffs_04',
      'egg_peak_05', 'egg_cave_06', 'egg_sky_07', 'egg_volcano_08',
      'egg_waterfall_09', 'egg_beach_10', 'egg_sky_high_11', 'egg_shoal_12'
    ];
    const foundWild = wildIds.filter((id) => {
      const e = (state.eggs || []).find((x) => x.id === id);
      return !e || e.hatched || !isWildEggLocation(e.location);
    }).length;
    this.elMapEggsCount.textContent = `🥚 ${foundWild} / 12 Wild Eggs`;

    const canvas = this.elMapCanvas;
    const ctx = canvas.getContext('2d');
    const size = canvas.width;
    const range = WORLD.islandRadius * 1.18;
    const toMap = (v) => ((v / range) * 0.5 + 0.5) * size;

    ctx.drawImage(this._buildCachedTerrainMap(), 0, 0);

    ctx.fillStyle = 'rgba(67, 47, 33, 0.72)';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('N', size / 2, 14);
    ctx.fillText('S', size / 2, size - 6);
    ctx.fillText('W', 12, size / 2 + 4);
    ctx.fillText('E', size - 12, size / 2 + 4);

    // Raider Cove Raft marker
    const cx = toMap(RAIDER_COVE_CAMP.x);
    const cz = toMap(RAIDER_COVE_CAMP.z);
    ctx.fillStyle = raidInfo?.stolenCount > 0 ? '#e85d4c' : 'rgba(130, 87, 55, 0.7)';
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.6;
    ctx.fillRect(cx - 5, cz - 5, 10, 10);
    ctx.strokeRect(cx - 5, cz - 5, 10, 10);

    for (const nest of state.world.nests || []) {
      ctx.fillStyle = '#fff5d6';
      ctx.strokeStyle = '#9e6a38';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(toMap(nest.x), toMap(nest.z), 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    for (const egg of state.eggs || []) {
      if (egg.hatched || !isWildEggLocation(egg.location)) continue;
      let ex = WORLD.eggSpawnPosition.x;
      let ez = WORLD.eggSpawnPosition.z;
      if (egg.location === 'pond') { ex = WORLD.pondEggSpawnPosition.x; ez = WORLD.pondEggSpawnPosition.z; }
      else if (egg.spawnPos) { ex = egg.spawnPos.x; ez = egg.spawnPos.z; }
      ctx.fillStyle = ELEMENTS[egg.element]?.accent || '#ffe066';
      ctx.strokeStyle = '#5c3c28';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(toMap(ex), toMap(ez), 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    for (const lm of LANDMARKS) {
      const isDisc = discovered.has(lm.id);
      ctx.fillStyle = isDisc ? lm.color : 'rgba(67, 47, 33, 0.55)';
      ctx.strokeStyle = '#fffdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(toMap(lm.x), toMap(lm.z), isDisc ? 6.5 : 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    for (const d of state.dragons || []) {
      if (!d.pos) continue;
      ctx.fillStyle = COLOR_PALETTES[d.genes?.paletteId]?.primary || '#ef6a42';
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(toMap(d.pos.x), toMap(d.pos.z), 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    for (const rp of worldMeta?.raiderPositions || []) {
      ctx.fillStyle = '#e54d42';
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(toMap(rp.x), toMap(rp.z), 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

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

    const lmKey = `${Array.from(discovered).join(',')}-${worldMeta?.biomeId || ''}`;
    if (lmKey !== this._lastLandmarkKey) {
      this._lastLandmarkKey = lmKey;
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
  }

  _renderDefenseModal(state, raidInfo) {
    const inv = state.player.inventory;
    const def = state.world.defenses;
    const hpPct = Math.round((def.villageHp / (def.villageMaxHp || 100)) * 100);
    const defKey = `${hpPct}-${def.towers.length}-${def.walls.length}-${inv.driftwood || 0}-${inv.meadow_stone || 0}-${state.settings.difficulty}-${raidInfo?.phase}-${raidInfo?.stolenCount}-${state.world.raid.nextRaidDay}-${state.world.raid.raidsRepelled}`;
    if (defKey === this._lastDefenseKey) return;
    this._lastDefenseKey = defKey;

    const canTower =
      (inv.driftwood || 0) >= DEFENSE_COSTS.tower.driftwood &&
      (inv.meadow_stone || 0) >= DEFENSE_COSTS.tower.meadow_stone &&
      def.towers.length < LIMITS.maxTowers;
    const canWall =
      (inv.driftwood || 0) >= DEFENSE_COSTS.wall.driftwood &&
      (inv.meadow_stone || 0) >= DEFENSE_COSTS.wall.meadow_stone &&
      def.walls.length < LIMITS.maxWalls;
    const canRepair =
      hpPct < 100 &&
      (inv.driftwood || 0) >= DEFENSE_COSTS.repair.driftwood &&
      (inv.meadow_stone || 0) >= DEFENSE_COSTS.repair.meadow_stone;

    const stolenNote =
      raidInfo?.stolenCount > 0
        ? `<div class="warn-box">🏴‍☠️ <strong>${raidInfo.stolenCount} stolen egg(s)</strong> held at the southwest <strong>Raider Cove Raft</strong>! Fly or swim out (red square on Map) and defeat the guards to reclaim them.</div>`
        : '';

    this.elDefenseBody.innerHTML = `
      <div class="preview-card" style="margin-bottom:10px;">
        <div class="card-header">
          <div class="card-title">🏘️ Village Integrity</div>
          <span class="stage-pill">${hpPct}% · Raids Repelled: ${state.world.raid.raidsRepelled || 0}</span>
        </div>
        <div class="meter-row">
          <span>Health</span>
          <div class="meter-track"><div class="meter-fill fill-mood" style="width:${hpPct}%"></div></div>
          <span>${hpPct}%</span>
        </div>
        <div class="tree-sub">
          Next scheduled raid: <strong>Day ${state.world.raid.nextRaidDay}</strong> · Difficulty: <strong>${(DIFFICULTIES[state.settings.difficulty] || DIFFICULTIES.normal).name}</strong>
        </div>
      </div>
      ${stolenNote}
      <div class="nest-list">
        <div class="nest-row">
          <div>
            <strong>🗼 Sunstone Tower</strong> <span class="stage-pill">${def.towers.length}/${LIMITS.maxTowers}</span>
            <div class="tree-sub">Auto-fires golden spark bolts at sea &amp; air raiders (🪵 ${DEFENSE_COSTS.tower.driftwood}, 🪨 ${DEFENSE_COSTS.tower.meadow_stone})</div>
          </div>
          <button class="action-btn primary" id="btn-build-tower" ${!canTower ? 'disabled' : ''}>Build</button>
        </div>
        <div class="nest-row">
          <div>
            <strong>🧱 Meadow Palisade Wall</strong> <span class="stage-pill">${def.walls.length}/${LIMITS.maxWalls}</span>
            <div class="tree-sub">Reduces raid damage to your village by 12% per section (🪵 ${DEFENSE_COSTS.wall.driftwood}, 🪨 ${DEFENSE_COSTS.wall.meadow_stone})</div>
          </div>
          <button class="action-btn primary" id="btn-build-wall" ${!canWall ? 'disabled' : ''}>Build</button>
        </div>
        <div class="nest-row">
          <div>
            <strong>🔨 Rebuild &amp; Repair Village</strong>
            <div class="tree-sub">Restores +35% Village Integrity after raids (🪵 ${DEFENSE_COSTS.repair.driftwood}, 🪨 ${DEFENSE_COSTS.repair.meadow_stone})</div>
          </div>
          <button class="action-btn" id="btn-repair-village" ${!canRepair ? 'disabled' : ''}>Rebuild</button>
        </div>
      </div>
      <div class="setting-row" style="margin-top:12px;">
        <span class="setting-label">Raid Difficulty</span>
        <div class="preset-row" id="def-diff-row">
          ${Object.values(DIFFICULTIES)
            .map((d) => `<button class="preset-btn ${d.id === state.settings.difficulty ? 'active' : ''}" data-def-diff="${d.id}">${d.name}</button>`)
            .join('')}
        </div>
      </div>
      <button class="action-btn primary" id="btn-trigger-raid" style="width:100%;" ${raidInfo?.phase !== 'calm' ? 'disabled' : ''}>
        ${raidInfo?.phase === 'calm' ? '🔔 Call Raid Warning Now (Test / Challenge)' : '⚔️ Raid Already In Progress'}
      </button>
    `;

    this.elDefenseBody.querySelector('#btn-build-tower')?.addEventListener('click', () => this.cb.onBuildDefense('tower'));
    this.elDefenseBody.querySelector('#btn-build-wall')?.addEventListener('click', () => this.cb.onBuildDefense('wall'));
    this.elDefenseBody.querySelector('#btn-repair-village')?.addEventListener('click', () => this.cb.onBuildDefense('repair'));
    this.elDefenseBody.querySelector('#btn-trigger-raid')?.addEventListener('click', () => this.cb.onTriggerRaidNow());
    this.elDefenseBody.querySelectorAll('[data-def-diff]').forEach((b) => {
      b.addEventListener('click', () => this.cb.onChangeDifficulty(b.dataset.defDiff));
    });
  }

  render(state, flightInfo = null, nightFactor = 0, worldMeta = null, raidInfo = null) {
    const isFlying = Boolean(flightInfo && flightInfo.active);
    this.elFlightHud.classList.toggle('hidden', !isFlying);
    this.elTouchGround.classList.toggle('hidden', isFlying);
    this.elTouchFlight.classList.toggle('hidden', !isFlying);

    const arrowAltOn = state.settings.arrowFlightAltitude !== false;
    if (this.elToggleArrowAlt) {
      this.elToggleArrowAlt.textContent = `Flight ↑/↓ Arrows: ${arrowAltOn ? 'Climb / Dive' : 'Throttle'}`;
    }

    if (isFlying) {
      this.elFlightMode.textContent = `🪽 ${flightInfo.mode}`;
      this.elFlightAlt.textContent = `Alt ${flightInfo.altitude}m`;
      this.elFlightStaminaFill.style.width = `${flightInfo.stamina}%`;
      this.elFlightStaminaVal.textContent = String(flightInfo.stamina);
      this.elControlsHint.textContent = arrowAltOn
        ? 'WASD Steer · ↑/Space Climb · ↓/C Dive · Shift Boost · X Ability · R Land · M Map'
        : 'WASD/Arrows Steer · Space Climb · C Dive · Shift Boost · X Ability · R Land · M Map';
    } else {
      this.elControlsHint.textContent = 'WASD Move · Space Jump · E Interact · X Ability · R Ride · V Defend · B Sanctuary · M Map';
    }

    this.elDay.textContent = `Day ${state.world.day} · ${formatTimeOfDay(state.world.timeOfDay)}`;
    this.elTimeSkip.textContent = nightFactor > 0.35 ? '☀️ Day' : '✨ Night';
    const vHp = Math.round((state.world.defenses.villageHp / (state.world.defenses.villageMaxHp || 100)) * 100);
    this.elVillageHp.textContent = `🏘️ ${vHp}%`;

    if (this.showFps && typeof worldMeta?.fps === 'number') {
      this.elFps.textContent = `${worldMeta.fps} FPS`;
    }

    const wSpec = WEATHER_TYPES.find((w) => w.id === state.world.weather) || WEATHER_TYPES[0];
    this.elWeather.textContent = `${nightFactor > 0.35 ? wSpec.nightIcon : wSpec.icon} ${nightFactor > 0.35 ? wSpec.nightName : wSpec.name}`;

    const lm = LANDMARKS.find((l) => l.id === (worldMeta?.biomeId || 'home_village')) || LANDMARKS[0];
    const modeTag = worldMeta?.moveMode && worldMeta.moveMode !== 'Walking' ? ` · ${worldMeta.moveMode}` : '';
    this.elRegion.textContent = `${lm.icon} ${lm.name}${modeTag}`;

    const inv = state.player.inventory;
    this.elInv.textContent = `🍒 ${inv.sunberry || 0} · 🍎 ${inv.honey_apple || 0} · ✨ ${inv.warm_ember || 0} · 🪵 ${inv.driftwood || 0} · 🪨 ${inv.meadow_stone || 0}`;
    this.elMute.textContent = state.settings.muted ? '🔇' : '🔊';

    this.root.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.preset === state.settings.graphics);
    });
    this.root.querySelectorAll('[data-difficulty]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.difficulty === state.settings.difficulty);
    });

    if (raidInfo && raidInfo.phase === 'warning') {
      this.elRaidBanner.classList.remove('hidden');
      this.elRaidBadge.textContent = `⚠️ ${raidInfo.warningSeconds}s`;
      this.elRaidText.textContent = `${raidInfo.waveTitle} approaching from ${raidInfo.approachName}! Set dragons to Attack or Guard.`;
    } else if (raidInfo && raidInfo.phase === 'active') {
      this.elRaidBanner.classList.remove('hidden');
      this.elRaidBadge.textContent = `⚔️ ${raidInfo.aliveCount}/${raidInfo.totalInWave}`;
      this.elRaidText.textContent = `${raidInfo.waveTitle} — Press X to cast your dragon's elemental ability!`;
    } else if (raidInfo && raidInfo.stolenCount > 0) {
      this.elRaidBanner.classList.remove('hidden');
      this.elRaidBadge.textContent = '🏴‍☠️ Recovery';
      this.elRaidText.textContent = `${raidInfo.stolenCount} egg(s) held at southwest Raider Cove Raft! Defeat ${raidInfo.campGuardsAlive} guard(s) to reclaim.`;
    } else {
      this.elRaidBanner.classList.add('hidden');
    }

    const showTut = !this.tutorialDismissed && state.tutorialStep < TUTORIAL_TEXT.length && this.elRaidBanner.classList.contains('hidden');
    if (showTut) {
      this.elTutorialText.textContent = TUTORIAL_TEXT[state.tutorialStep];
      this.elTutorial.classList.remove('hidden');
    } else {
      this.elTutorial.classList.add('hidden');
    }

    // Smart roster strip rendering (only rewrites when roster/selection/injury changes)
    const rosterKey = state.dragons
      .map((d) => `${d.id}:${d.name}:${d.injured ? 1 : 0}`)
      .join('|') + `#${state.selectedDragonId || ''}`;
    if (rosterKey !== this._lastRosterKey) {
      this._lastRosterKey = rosterKey;
      if (state.dragons.length > 0) {
        this.elRoster.innerHTML = state.dragons
          .map((d) => {
            const active = d.id === state.selectedDragonId || (!state.selectedDragonId && d === state.dragons[0]);
            const pal = COLOR_PALETTES[d.genes.paletteId]?.primary || '#eb744c';
            return `<button class="roster-chip ${active ? 'active' : ''}" data-select-dragon="${d.id}">
              <span class="swatch-dot" style="background:${pal}"></span>${escapeHtml(d.name)}${d.injured ? ' 💤' : ''}
            </button>`;
          })
          .join('');
        this.elRoster.querySelectorAll('[data-select-dragon]').forEach((btn) => {
          btn.addEventListener('click', () => this.cb.onSelectDragon(btn.dataset.selectDragon));
        });
      } else {
        this.elRoster.innerHTML = '';
      }
    }

    // Smart companion card rendering (skip clobbering while inline rename input is focused)
    const activeDragon = state.dragons.find((d) => d.id === state.selectedDragonId) || state.dragons[0] || null;
    const nestingEggs = state.eggs.filter((e) => !e.hatched && e.location === 'nest');
    const renameFocused = this.elCompanion.querySelector('#input-rename-dragon') === document.activeElement;

    if (!renameFocused) {
      if (activeDragon) {
        this._renderDragonCard(activeDragon, inv, isFlying, nestingEggs, state.world.nests, nightFactor, worldMeta?.abilityCd || 0);
      } else if (nestingEggs.length > 0) {
        this._renderEggCard(nestingEggs[0], inv, state.world.nests, nightFactor);
      } else if (this._lastCompanionKey !== 'empty') {
        this._lastCompanionKey = 'empty';
        this.elCompanion.innerHTML = '';
      }
    }

    const activeCh = getActiveChapter(state);
    const litCount = state.world.story?.beaconsLit?.length || 0;
    this.elQtBeacons.textContent = `🔥 ${litCount}/${ELEMENTAL_BEACONS.length}`;
    if (activeCh) {
      this.elQtTitle.textContent = `📜 Ch.${activeCh.num}: ${activeCh.title}`;
      this.elQtDesc.textContent = activeCh.desc;
    } else {
      this.elQtTitle.textContent = '👑 Island Heart Restored';
      this.elQtDesc.textContent = 'Endless Mastery Mode — breed rare lines & defend Broodisle!';
    }

    if (this.sanctuaryOpen) this._renderSanctuary(state, nightFactor);
    if (this.mapOpen) this._renderMapModal(state, worldMeta, raidInfo);
    if (this.defenseOpen) this._renderDefenseModal(state, raidInfo);
    if (this.codexOpen) {
      this._renderCodexModal(state);
      this._renderOuterCodexSection(state);
    }
    if (this.npcOpen) this._renderNpcModal(state);
    if (this.eggInspectOpen) this._renderEggInspectModal(state);
    if (this.eggTreeOpen) this._renderEggTreeModal(state);
    if (this.gardenOpen) this._renderGardenModal(state);
    if (this.teaOpen) this._renderTeaModal(state);
    if (this.altarOpen) this._renderAltarModal(state);
  }

  _renderAltarModal(state) {
    const inv = state.inventory || {};
    const activeDragon = (state.dragons || []).find((d) => d.id === state.activeDragonId && !d.hibernatingNestId);
    const rows = FOREST_BLESSINGS.map((b) => {
      const canAfford = b.cost.every((c) => (inv[c.itemId] || 0) >= c.qty);
      const costText = b.cost.map((c) => `${c.qty}× ${c.itemId.replace('_', ' ')} (have ${inv[c.itemId] || 0})`).join(' + ');
      const already = activeDragon?.blessings?.includes(b.id);
      return `<div class="nest-row" style="margin-bottom:8px;">
        <div>
          <strong>${b.icon} ${b.name}</strong> ${already ? '<span class="stage-pill">✨ Attuned</span>' : ''}
          <div class="tree-sub">${b.desc}</div>
          <div class="tree-sub" style="opacity:0.85;">Cost: ${costText}</div>
        </div>
        <button class="action-btn primary" data-bestow-blessing="${b.id}" ${canAfford && activeDragon ? '' : 'disabled'}>Bestow</button>
      </div>`;
    }).join('');

    this.elAltarBody.innerHTML = `
      <div class="setting-label">Active Dragon: ${activeDragon ? activeDragon.name : 'None awake'} · Wisp Essence: ${inv.wisp_essence || 0}</div>
      ${rows}
    `;

    this.elAltarBody.querySelectorAll('[data-bestow-blessing]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.cb.onBestowForestBlessing?.(btn.dataset.bestowBlessing);
      });
    });
  }

  _renderGardenModal(state) { /* @phase12-seed-req */
    const plotId = this.activePlotId;
    const inv = state.inventory || {};
    const rows = GARDEN_CROPS.map((crop) => {
      const owned = inv[crop.id] || 0;
      const canPlant = owned >= 1;
      return `
      <div class="nest-row" style="margin-bottom:7px;">
        <div>
          <strong>${crop.icon} ${crop.name}</strong>
          <span class="stage-pill">In bag: ${owned}</span>
          <div class="tree-sub">Uses 1 · Grows in 45s · Harvests +${crop.yieldQty}</div>
          ${canPlant ? '' : `<div class="seed-hint">📍 Get at: ${crop.source}</div>`}
        </div>
        <button class="action-btn ${canPlant ? 'primary' : ''}" data-plant-crop="${crop.id}" ${canPlant ? '' : 'disabled'}>
          ${canPlant ? '🌱 Plant' : 'Need 1'}
        </button>
      </div>`;
    }).join('');

    this.elGardenBody.innerHTML = `
      <div class="setting-label">Plant a treat (requires at least 1 in your bag):</div>
      ${rows}
    `;

    this.elGardenBody.querySelectorAll('[data-plant-crop]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.toggleGarden(false);
        this.cb.onPlantGardenCrop?.(plotId, btn.dataset.plantCrop);
      });
    });
  }

  _renderTeaModal(state) {
    const inv = state.inventory || {};
    const activeDragon = (state.dragons || []).find((d) => d.id === state.activeDragonId && !d.hibernatingNestId);
    const rows = TEA_RECIPES.map((r) => {
      const canAfford = r.cost.every((c) => (inv[c.itemId] || 0) >= c.qty);
      const costText = r.cost.map((c) => `${c.qty}× ${c.itemId.replace('_', ' ')} (have ${inv[c.itemId] || 0})`).join(' + ');
      return `<div class="nest-row" style="margin-bottom:8px;">
        <div>
          <strong>${r.icon} ${r.name}</strong>
          <div class="tree-sub">${r.desc}</div>
          <div class="tree-sub" style="opacity:0.85;">Cost: ${costText}</div>
        </div>
        <button class="action-btn primary" data-brew-tea="${r.id}" ${canAfford && activeDragon ? '' : 'disabled'}>Brew</button>
      </div>`;
    }).join('');

    this.elTeaBody.innerHTML = `
      <div class="setting-label">Active Dragon: ${activeDragon ? activeDragon.name : 'None awake'}</div>
      ${rows}
    `;

    this.elTeaBody.querySelectorAll('[data-brew-tea]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.cb.onBrewTea?.(btn.dataset.brewTea);
      });
    });
  }

  _renderEggInspectModal(state) {
    const egg = (state.eggs || []).find((e) => !e.hatched && e.location === 'breeding_nest');
    const treeCount = (state.eggs || []).filter((e) => !e.hatched && e.location === 'egg_tree').length;

    if (!egg) {
      this.elEggInspectBody.innerHTML = `<div class="empty-note">The Purple Breeding Nest is empty. Breed a pair at the Brood Sanctuary!</div>`;
      return;
    }

    const elem = ELEMENTS[egg.element] || ELEMENTS.fire;
    const g = egg.genes || {};
    const traits = [
      g.colorName || g.palette || '',
      g.wingStyle ? `Wings: ${g.wingStyle}` : '',
      g.hornStyle ? `Horns: ${g.hornStyle}` : '',
      g.mutation ? `✨ Mutation: ${g.mutation}` : ''
    ].filter(Boolean);

    const treeFull = treeCount >= MAX_TREE_EGGS;

    this.elEggInspectBody.innerHTML = `
      <div class="preview-card" style="margin-bottom:10px;">
        <div style="font-size:15px; font-weight:800; margin-bottom:4px;">
          ${elem.icon || '🥚'} ${elem.name} Dragon Egg · Gen ${egg.generation || 2}
        </div>
        <div class="tree-sub" style="margin-bottom:6px;">
          You sense a <strong>${elem.name}</strong> dragon resting inside this purple-aura egg.
        </div>
        <div class="chip-wrap">
          ${traits.map((t) => `<span class="trait-chip">${t}</span>`).join('')}
        </div>
      </div>
      <div class="action-grid">
        <button class="action-btn primary" id="btn-inspect-hatch">🐣 Hatch Now</button>
        <button class="action-btn" id="btn-inspect-store" ${treeFull ? 'disabled' : ''}>
          🌳 Store on Tree (${treeCount}/${MAX_TREE_EGGS})
        </button>
      </div>
      ${treeFull ? '<div class="warn-box" style="margin-top:8px;">Egg Cradle Tree is full (8/8). Hatch a stored egg first!</div>' : ''}
    `;

    this.elEggInspectBody.querySelector('#btn-inspect-hatch')?.addEventListener('click', () => {
      this.toggleEggInspect(false);
      this.cb.onHatchStoredEgg?.(egg.id);
    });
    this.elEggInspectBody.querySelector('#btn-inspect-store')?.addEventListener('click', () => {
      this.toggleEggInspect(false);
      this.cb.onStoreBredEggToTree?.(egg.id);
    });
  }

  _renderEggTreeModal(state) {
    const treeEggs = (state.eggs || []).filter((e) => !e.hatched && e.location === 'egg_tree');
    if (treeEggs.length === 0) {
      this.elEggTreeBody.innerHTML = `
        <div class="empty-note">
          The Egg Cradle Tree has <strong>0 / ${MAX_TREE_EGGS}</strong> eggs stored.<br/>
          Inspect a Mystery Bred Egg in the Purple Breeding Nest to store it on these branches!
        </div>
      `;
      return;
    }

    const rows = treeEggs.map((egg, idx) => {
      const elem = ELEMENTS[egg.element] || ELEMENTS.fire;
      const g = egg.genes || {};
      const mut = g.mutation ? ` · ✨ ${g.mutation}` : '';
      return `<div class="nest-row" style="margin-bottom:7px;">
        <div>
          <strong>Branch ${idx + 1}: ${elem.icon || '🥚'} ${elem.name} Egg</strong>
          <span class="stage-pill">Gen ${egg.generation || 2}</span>
          <div class="tree-sub">${g.wingStyle || 'Standard'} wings · ${g.hornStyle || 'Classic'} horns${mut}</div>
        </div>
        <button class="action-btn primary" data-hatch-tree-egg="${egg.id}">🐣 Hatch</button>
      </div>`;
    }).join('');

    this.elEggTreeBody.innerHTML = `
      <div class="setting-label">Stored Eggs (${treeEggs.length} / ${MAX_TREE_EGGS})</div>
      ${rows}
    `;

    this.elEggTreeBody.querySelectorAll('[data-hatch-tree-egg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.toggleEggTree(false);
        this.cb.onHatchStoredEgg?.(btn.dataset.hatchTreeEgg);
      });
    });
  }

  _renderNpcModal(state) {
    const npc = VILLAGE_NPCS.find((n) => n.id === this.activeNpcId) || VILLAGE_NPCS[0];
    this.elNpcTitle.textContent = `${npc.icon} ${npc.name}`;

    const ch = getActiveChapter(state);
    const contract = getNextOpenContract(state);
    const lit = state.world.story?.beaconsLit?.length || 0;

    let body = `<p style="margin:0 0 12px; font-size:13.5px; line-height:1.45;">"${npc.greeting}"</p>`;
    if (npc.id === 'elder_rowan') {
      if (ch) {
        body += `<div class="chapter-row active"><strong>Current Chapter (${ch.num}/6): ${ch.title}</strong><div>${ch.desc}</div><div class="tree-sub">Reward: ${ch.rewardText}</div></div>`;
      } else {
        body += `<div class="ok-box">👑 All 6 Chapters complete! Broodisle shines in Endless Mastery Mode.</div>`;
      }
      if (lit >= ELEMENTAL_BEACONS.length && !state.world.story?.dreadnoughtDefeated) {
        body += `<button class="action-btn primary" id="btn-npc-summon-boss" style="width:100%; margin-bottom:8px;">⚔️ Confront Admiral Ironclaw's Dreadnought!</button>`;
      }
      body += `<button class="action-btn" id="btn-npc-open-story" style="width:100%;">📖 Open Full Journal &amp; Codex</button>`;
    } else if (npc.id === 'bram_builder') {
      body += `<div class="empty-note">Village Upgrades Built: <strong>${(state.world.upgrades || []).length} / ${VILLAGE_UPGRADES.length}</strong></div>`;
      body += `<div class="action-grid">
        <button class="action-btn primary" id="btn-npc-upgrades">🏘️ Village Upgrades</button>
        <button class="action-btn" id="btn-npc-defenses">🛡️ Towers &amp; Walls</button>
      </div>`;
    } else {
      if (contract) {
        body += `<div class="chapter-row active"><strong>Breeding Contract: ${contract.title}</strong><div>${contract.desc}</div><div class="tree-sub">Reward: ${contract.rewardText}</div></div>`;
      } else {
        body += `<div class="ok-box">🔬 You completed all of Mira's Breeding Contracts!</div>`;
      }
      body += `<button class="action-btn primary" id="btn-npc-sanctuary" style="width:100%;">🥚 Open Brood Sanctuary</button>`;
    }

    this.elNpcBody.innerHTML = body;
    this.elNpcBody.querySelector('#btn-npc-open-story')?.addEventListener('click', () => this.toggleCodex(true, 'story'));
    this.elNpcBody.querySelector('#btn-npc-upgrades')?.addEventListener('click', () => this.toggleCodex(true, 'upgrades'));
    this.elNpcBody.querySelector('#btn-npc-defenses')?.addEventListener('click', () => this.toggleDefense(true));
    this.elNpcBody.querySelector('#btn-npc-sanctuary')?.addEventListener('click', () => this.toggleSanctuary(true));
    this.elNpcBody.querySelector('#btn-npc-summon-boss')?.addEventListener('click', () => {
      this.toggleNpc(false);
      this.cb.onSummonBoss?.();
    });
  }

  _renderCodexModal(state) {
    const inv = state.player.inventory;
    const st = state.world.story || {};
    const cKey = `${this.codexTab}|${(st.completedChapters || []).length}|${(st.completedContracts || []).length}|${(st.beaconsLit || []).length}|${(st.barriersOpened || []).length}|${(state.world.upgrades || []).length}|${inv.driftwood || 0}|${inv.meadow_stone || 0}|${inv.sunberry || 0}|${state.dragons.length}`;
    if (cKey === this._lastCodexKey) return;
    this._lastCodexKey = cKey;

    this.root.querySelectorAll('[data-ctab]').forEach((b) => {
      b.classList.toggle('active', b.dataset.ctab === this.codexTab);
    });

    if (this.codexTab === 'story') {
      const activeCh = getActiveChapter(state);
      const chHtml = STORY_CHAPTERS.map((ch) => {
        const done = (st.completedChapters || []).includes(ch.id);
        const isCur = activeCh && activeCh.id === ch.id;
        return `<div class="chapter-row ${done ? 'done' : isCur ? 'active' : ''}">
          <strong>${done ? '✅' : isCur ? '➡️' : '🔒'} Chapter ${ch.num}: ${ch.title}</strong>
          <div>${ch.desc}</div>
          <div class="tree-sub">Reward: ${ch.rewardText}</div>
        </div>`;
      }).join('');

      const conHtml = BREEDING_CONTRACTS.map((c) => {
        const done = (st.completedContracts || []).includes(c.id);
        return `<div class="chapter-row ${done ? 'done' : ''}">
          <strong>${done ? '✅' : '🔬'} ${c.title}</strong>
          <div>${c.desc}</div>
          <div class="tree-sub">Reward: ${c.rewardText}</div>
        </div>`;
      }).join('');

      const canSummon = (st.beaconsLit || []).length >= ELEMENTAL_BEACONS.length && !st.dreadnoughtDefeated;
      this.elCodexBody.innerHTML = `
        ${canSummon ? '<button class="action-btn primary" id="btn-codex-boss" style="width:100%; margin-bottom:10px;">⚔️ Summon Admiral Ironclaw’s Dreadnought Finale!</button>' : ''}
        <div class="setting-label">Main Story — The Island Heart</div>
        ${chHtml}
        <div class="setting-label" style="margin-top:10px;">Mira’s Breeding Contracts</div>
        ${conHtml}
      `;
      this.elCodexBody.querySelector('#btn-codex-boss')?.addEventListener('click', () => {
        this.toggleCodex(false);
        this.cb.onSummonBoss?.();
      });
    } else if (this.codexTab === 'codex') {
      const sum = getCodexSummary(state);
      const beaconHtml = ELEMENTAL_BEACONS.map((b) => {
        const lit = (st.beaconsLit || []).includes(b.id);
        return `<span class="trait-chip">${lit ? '🔥' : '⚪'} ${b.name} (${b.region})</span>`;
      }).join('');
      const accHtml = Object.values(DRAGON_ACCESSORIES)
        .filter((a) => a.id !== 'none')
        .map((a) => {
          const unlocked = (st.unlockedAccessories || []).includes(a.id);
          return `<span class="trait-chip">${unlocked ? a.icon : '🔒'} ${a.name}</span>`;
        })
        .join('');

      this.elCodexBody.innerHTML = `
        <div class="codex-grid">
          <div class="codex-stat"><strong>${sum.elementsCount} / 7</strong>Elements Collected</div>
          <div class="codex-stat"><strong>${sum.mutationsCount} / 3</strong>Rare Mutations</div>
          <div class="codex-stat"><strong>${sum.beaconsLit} / ${sum.beaconsTotal}</strong>Elemental Beacons Lit</div>
          <div class="codex-stat"><strong>${sum.barriersOpened} / ${sum.barriersTotal}</strong>Elemental Seals Opened</div>
          <div class="codex-stat"><strong>${sum.landmarksCount} / ${sum.landmarksTotal}</strong>Island Regions</div>
          <div class="codex-stat"><strong>${sum.wildEggsFound} / ${sum.wildEggsTotal}</strong>Wild Eggs Found</div>
        </div>
        <div class="setting-label">7 Elemental Beacons</div>
        <div class="chip-wrap" style="margin-bottom:10px;">${beaconHtml}</div>
        <div class="setting-label">Wearable Dragon Accessories (Equip on Dragon Card)</div>
        <div class="chip-wrap">${accHtml}</div>
      `;
    } else if (this.codexTab === 'upgrades') {
      this.elCodexBody.innerHTML = VILLAGE_UPGRADES.map((u) => {
        const built = hasUpgrade(state, u.id);
        const canAfford =
          (inv.driftwood || 0) >= u.cost.driftwood &&
          (inv.meadow_stone || 0) >= u.cost.meadow_stone;
        return `<div class="nest-row" style="margin-bottom:7px;">
          <div>
            <strong>${u.icon} ${u.name}</strong> ${built ? '<span class="stage-pill">Built</span>' : ''}
            <div class="tree-sub">${u.desc}</div>
            ${built ? '' : `<div class="tree-sub">Cost: 🪵 ${u.cost.driftwood} Driftwood · 🪨 ${u.cost.meadow_stone} Stone</div>`}
          </div>
          ${built ? '✅' : `<button class="action-btn primary" data-buy-upgrade="${u.id}" ${!canAfford ? 'disabled' : ''}>Build</button>`}
        </div>`;
      }).join('');

      this.elCodexBody.querySelectorAll('[data-buy-upgrade]').forEach((btn) => {
        btn.addEventListener('click', () => this.cb.onBuyUpgrade?.(btn.dataset.buyUpgrade));
      });
    } else if (this.codexTab === 'trade') {
      if (!hasUpgrade(state, 'trading_post')) {
        this.elCodexBody.innerHTML = `
          <div class="empty-note">
            Build the <strong>⛺ Island Trading Post</strong> in the <strong>🏘️ Village</strong> tab to trade berries, driftwood &amp; stone for rare catalysts and Starlight Fruit!
          </div>
        `;
        return;
      }
      this.elCodexBody.innerHTML = TRADING_OFFERS.map((offer) => {
        const canAfford = Object.entries(offer.give).every(([id, q]) => (inv[id] || 0) >= q);
        const giveStr = Object.entries(offer.give)
          .map(([id, q]) => `${ITEMS[id]?.icon || ''} ${q} ${ITEMS[id]?.name || id}`)
          .join(' + ');
        return `<div class="nest-row" style="margin-bottom:7px;">
          <div>
            <strong>${offer.label}</strong>
            <div class="tree-sub">Give: ${giveStr}</div>
          </div>
          <button class="action-btn primary" data-trade-id="${offer.id}" ${!canAfford ? 'disabled' : ''}>Trade</button>
        </div>`;
      }).join('');

      this.elCodexBody.querySelectorAll('[data-trade-id]').forEach((btn) => {
        btn.addEventListener('click', () => this.cb.onTradeOffer?.(btn.dataset.tradeId));
      });
    }
  }

  _renderEggCard(egg, inv, nests, nightFactor) {
    const pct = Math.round(egg.progress * 100);
    const elem = ELEMENTS[egg.element] || ELEMENTS.fire;
    const nest = nests.find((n) => n.id === (egg.nestId || 'nest_hearth'));
    const cond = getEggConditionMultiplier(egg, nest, nightFactor);

    const bestCatId =
      CATALYST_IDS.find((cid) => (inv[cid] || 0) > 0 && ITEMS[cid]?.matches?.includes(egg.element)) ||
      CATALYST_IDS.find((cid) => (inv[cid] || 0) > 0) ||
      'warm_ember';
    const catCount = inv[bestCatId] || 0;
    const catItem = ITEMS[bestCatId] || ITEMS.warm_ember;

    const key = `egg:${egg.id}:${pct}:${bestCatId}:${catCount}:${cond.label}:${this.cardCollapsed ? 1 : 0}`;
    if (key === this._lastCompanionKey) return;
    this._lastCompanionKey = key;

    this.elCompanion.innerHTML = `
      <div class="companion-card ${this.cardCollapsed ? 'collapsed' : ''}">
        <div class="card-header">
          <div class="card-title">🥚 ${escapeHtml(egg.name)}</div>
          <div style="display:flex; align-items:center; gap:5px;">
            <span class="stage-pill">${pct}% · ${elem.name}</span>
            <button class="mini-icon-btn" id="btn-collapse-card" title="Toggle Card">${this.cardCollapsed ? '▴' : '▾'}</button>
          </div>
        </div>
        ${this.cardCollapsed ? '' : `
          <div class="card-meta">${nest?.name || 'Hearth Nest'} · ${cond.label}</div>
          <div class="meter-row">
            <span>Hatch</span>
            <div class="meter-track"><div class="meter-fill fill-warm" style="width:${pct}%"></div></div>
            <span>${pct}%</span>
          </div>
          <div class="action-grid">
            <button class="action-btn primary" id="btn-warm-egg">🔥 Warm Gently</button>
            <button class="action-btn" id="btn-use-ember" ${catCount < 1 ? 'disabled' : ''}>${catItem.icon} ${catItem.name.split(' ')[1] || 'Boost'} (${catCount})</button>
          </div>
        `}
      </div>
    `;

    this.elCompanion.querySelector('#btn-collapse-card')?.addEventListener('click', () => {
      this.cardCollapsed = !this.cardCollapsed;
      this._lastCompanionKey = '';
      this.cb.onRequestRender();
    });
    this.elCompanion.querySelector('#btn-warm-egg')?.addEventListener('click', () => this.cb.onWarmEgg(egg.id, false));
    this.elCompanion.querySelector('#btn-use-ember')?.addEventListener('click', () => this.cb.onWarmEgg(egg.id, true));
  }

  _renderDragonCard(dragon, inv, isFlying, nestingEggs, nests, nightFactor, abilityCd = 0) {
    const stage = getGrowthStage(dragon.xp);
    const nextStage = getNextGrowthStage(dragon.xp);
    const elem = ELEMENTS[dragon.element] || ELEMENTS.fire;
    const pal = COLOR_PALETTES[dragon.genes.paletteId]?.name || 'Warm';
    const wings = WING_STYLES[dragon.genes.wingStyle]?.name || 'Leaf';
    const horns = HORN_STYLES[dragon.genes.hornStyle]?.name || 'Nubs';
    const mut = dragon.genes.mutation ? ` · ⭐ ${RARE_MUTATIONS[dragon.genes.mutation]?.name}` : '';
    const bestTreatId = TREAT_PRIORITY.find((tid) => (inv[tid] || 0) > 0) || 'sunberry';
    const treatCount = inv[bestTreatId] || 0;
    const treatItem = ITEMS[bestTreatId] || ITEMS.sunberry;
    const hpVal = Math.round(dragon.hp ?? 100);
    const hunVal = Math.round(dragon.hunger);
    const bondVal = Math.round(dragon.bond);
    const cdKey = abilityCd > 0.1 ? abilityCd.toFixed(1) : '0';
    const e0 = nestingEggs[0];
    const e0Pct = e0 ? Math.round(e0.progress * 100) : -1;
    const isRenaming = this.renamingDragonId === dragon.id;

    const accId = dragon.accessory || 'none';
    const accSpec = DRAGON_ACCESSORIES[accId] || DRAGON_ACCESSORIES.none;
    const key = `drg:${dragon.id}:${dragon.name}:${dragon.xp}:${hpVal}:${hunVal}:${bondVal}:${dragon.resting ? 1 : 0}:${dragon.injured ? 1 : 0}:${dragon.order}:${bestTreatId}:${treatCount}:${isFlying ? 1 : 0}:${cdKey}:${e0?.id || ''}:${e0Pct}:${this.cardCollapsed ? 1 : 0}:${isRenaming ? 1 : 0}:${accId}`;
    if (key === this._lastCompanionKey) return;
    this._lastCompanionKey = key;

    const xpLabel = nextStage ? `${dragon.xp}/${nextStage.minXp} XP` : 'Max';
    const rideLabel = isFlying
      ? '⬇️ Land (R)'
      : stage.canRide
      ? `🪽 Ride (R)`
      : `🔒 Adult (${dragon.xp}/260)`;
    const powerLabel = dragon.injured
      ? '💤 Resting...'
      : abilityCd > 0.1
      ? `⏳ ${abilityCd.toFixed(1)}s`
      : `✨ ${elem.abilityName} (X)`;

    const feedLabel = treatCount > 0 ? `${treatItem.icon} Feed (${treatCount})` : '🍒 Feed (0)';
    const canFeed = treatCount > 0 && !isFlying;

    let eggStrip = '';
    if (e0) {
      const nest = nests.find((n) => n.id === e0.nestId);
      const cond = getEggConditionMultiplier(e0, nest, nightFactor);
      eggStrip = `
        <div class="mini-egg-strip">
          <span>🥚 ${escapeHtml(e0.name)} (${e0Pct}% · ${cond.label})</span>
          <button class="order-toggle" id="btn-mini-warm">Warm</button>
        </div>
      `;
    }

    const titleHtml = isRenaming
      ? `<div class="rename-row">
          <input id="input-rename-dragon" class="rename-input" maxlength="16" value="${escapeHtml(dragon.name)}" />
          <button class="mini-icon-btn" id="btn-save-rename">✓</button>
        </div>`
      : `<div class="card-title">
          🐉 ${escapeHtml(dragon.name)}
          <button class="mini-icon-btn" id="btn-start-rename" title="Rename Dragon">✏️</button>
        </div>`;

    this.elCompanion.innerHTML = `
      <div class="companion-card ${this.cardCollapsed ? 'collapsed' : ''}">
        <div class="card-header">
          ${titleHtml}
          <div style="display:flex; align-items:center; gap:5px;">
            <span class="stage-pill">${stage.name} · ${xpLabel}</span>
            <button class="mini-icon-btn" id="btn-collapse-card" title="Toggle Card">${this.cardCollapsed ? '▴' : '▾'}</button>
          </div>
        </div>
        ${this.cardCollapsed ? '' : `
          <div class="card-meta">${elem.name} · ${dragon.temperament} · ${pal}, ${wings}, ${horns}${mut}</div>
          <div class="meter-row">
            <span>Health</span>
            <div class="meter-track"><div class="meter-fill fill-mood" style="width:${hpVal}%"></div></div>
            <span>${hpVal}</span>
          </div>
          <div class="meter-row">
            <span>Hunger</span>
            <div class="meter-track"><div class="meter-fill fill-hunger" style="width:${hunVal}%"></div></div>
            <span>${hunVal}</span>
          </div>
          <div class="meter-row">
            <span>Bond</span>
            <div class="meter-track"><div class="meter-fill fill-bond" style="width:${bondVal}%"></div></div>
            <span>${bondVal}</span>
          </div>
          <div class="action-grid">
            <button class="action-btn primary" id="btn-feed" ${!canFeed ? 'disabled' : ''}>${feedLabel}</button>
            <button class="action-btn" id="btn-pet" ${isFlying ? 'disabled' : ''}>💛 Pet</button>
            <button class="action-btn" id="btn-play" ${isFlying ? 'disabled' : ''}>✨ Play</button>
            <button class="action-btn" id="btn-train" ${isFlying ? 'disabled' : ''}>🎯 Train</button>
          </div>
          <div class="action-grid" style="margin-top:7px;">
            <button class="action-btn primary" id="btn-cast-power" ${dragon.injured || abilityCd > 0.1 ? 'disabled' : ''}>${powerLabel}</button>
            <button class="action-btn ride-btn-full" id="btn-ride" ${(!stage.canRide && !isFlying) || dragon.injured ? 'disabled' : ''}>${rideLabel}</button>
          </div>
          <div class="order-row">
            <button class="order-toggle" id="btn-sleep" ${isFlying ? 'disabled' : ''}>${dragon.resting ? '☀️ Wake' : '💤 Rest'}</button>
            <button class="order-toggle" id="btn-order" ${isFlying ? 'disabled' : ''}>Order: ${dragon.order}</button>
            <button class="order-toggle" id="btn-cycle-accessory" title="Cycle Unlocked Gear">Gear: ${accSpec.icon}</button>
          </div>
          ${eggStrip}
        `}
      </div>
    `;

    this.elCompanion.querySelector('#btn-collapse-card')?.addEventListener('click', () => {
      this.cardCollapsed = !this.cardCollapsed;
      this._lastCompanionKey = '';
      this.cb.onRequestRender();
    });
    this.elCompanion.querySelector('#btn-start-rename')?.addEventListener('click', () => {
      this.renamingDragonId = dragon.id;
      this._lastCompanionKey = '';
      this.cb.onRequestRender();
      setTimeout(() => this.elCompanion.querySelector('#input-rename-dragon')?.focus(), 10);
    });
    const commitRename = () => {
      const val = this.elCompanion.querySelector('#input-rename-dragon')?.value?.trim();
      this.renamingDragonId = null;
      this._lastCompanionKey = '';
      this._lastRosterKey = '';
      if (val) this.cb.onRenameDragon?.(dragon.id, val);
      else this.cb.onRequestRender();
    };
    this.elCompanion.querySelector('#btn-save-rename')?.addEventListener('click', commitRename);
    this.elCompanion.querySelector('#input-rename-dragon')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') commitRename();
      if (e.key === 'Escape') {
        this.renamingDragonId = null;
        this._lastCompanionKey = '';
        this.cb.onRequestRender();
      }
    });

    this.elCompanion.querySelector('#btn-feed')?.addEventListener('click', () => this.cb.onDragonAction('eat'));
    this.elCompanion.querySelector('#btn-pet')?.addEventListener('click', () => this.cb.onDragonAction('pet'));
    this.elCompanion.querySelector('#btn-play')?.addEventListener('click', () => this.cb.onDragonAction('play'));
    this.elCompanion.querySelector('#btn-train')?.addEventListener('click', () => this.cb.onDragonAction('train'));
    this.elCompanion.querySelector('#btn-cast-power')?.addEventListener('click', () => this.cb.onCastAbility());
    this.elCompanion.querySelector('#btn-ride')?.addEventListener('click', () => this.cb.onToggleMount());
    this.elCompanion.querySelector('#btn-sleep')?.addEventListener('click', () => this.cb.onDragonAction('toggleSleep'));
    this.elCompanion.querySelector('#btn-order')?.addEventListener('click', () => this.cb.onToggleOrder());
    this.elCompanion.querySelector('#btn-cycle-accessory')?.addEventListener('click', () => this.cb.onCycleAccessory?.(dragon.id));
    if (e0) {
      this.elCompanion.querySelector('#btn-mini-warm')?.addEventListener('click', () => this.cb.onWarmEgg(e0.id, false));
    }
  }

  _renderSanctuary(state, nightFactor) {
    // Never clobber an open <select> dropdown!
    if (document.activeElement && this.elSanctuaryBody.contains(document.activeElement) && document.activeElement.tagName === 'SELECT') {
      return;
    }

    const dragons = state.dragons;
    const inv = state.player.inventory;
    const eggSummary = state.eggs.map((e) => `${e.id}:${e.location}:${Math.round(e.progress * 100)}`).join(',');
    const dSummary = dragons.map((d) => `${d.id}:${d.name}:${d.xp}:${Math.ceil(d.breedCooldown || 0)}`).join(',');
    const sKey = `${this.sanctuaryTab}|${this.parentAId}|${this.parentBId}|${this.treeDragonId}|${dSummary}|${eggSummary}|${state.world.nests.length}|${inv.driftwood || 0}|${inv.meadow_stone || 0}`;
    if (sKey === this._lastSanctuaryKey) return;
    this._lastSanctuaryKey = sKey;

    this.root.querySelectorAll('[data-tab]').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === this.sanctuaryTab);
    });

    if (this.sanctuaryTab === 'breed') {
      if (dragons.length < 2) {
        this.elSanctuaryBody.innerHTML = `
          <div class="empty-note">
            Hatch at least <strong>2 dragons</strong> and train them to <strong>Adult (260 XP)</strong> to breed!<br/>
            Tip: Open <strong>🗺️ Map</strong> to find wild elemental eggs across Broodisle!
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
      const atDragonCap = dragons.filter((d) => !d.hibernatingNestId).length + state.eggs.filter((e) => !e.hatched && (e.location === 'nest' || e.location === 'carried')).length >= LIMITS.maxDragons;

      const makeOptions = (selectedId) =>
        dragons
          .map((d) => `<option value="${d.id}" ${d.id === selectedId ? 'selected' : ''}>${escapeHtml(d.name)} (${ELEMENTS[d.element]?.name || d.element} · ${getGrowthStage(d.xp).name} · Gen ${d.generation || 1})</option>`)
          .join('');

      const renderChips = (list, limit = 3) =>
        list
          .slice(0, limit)
          .map((item) => `<span class="trait-chip">${item.color ? `<span class="swatch-dot" style="background:${item.color}"></span>` : ''}${item.name} <strong>${item.pct}%</strong></span>`)
          .join('');

      let statusBanner = '';
      if (!preview.valid) statusBanner = `<div class="warn-box">⚠️ ${preview.reason}</div>`;
      else if (!freeNest) statusBanner = `<div class="warn-box">🪺 All nests are occupied! Hatch an egg or build a new nest.</div>`;
      else if (atDragonCap) statusBanner = `<div class="warn-box">🐉 Island dragon cap (${LIMITS.maxDragons}) reached.</div>`;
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
          <div class="preview-row"><span>Tail &amp; Size</span><div class="chip-wrap">${renderChips(preview.tails, 2)} ${renderChips(preview.sizes, 2)}</div></div>
          <div class="preview-row"><span>Rare Mutation</span><div class="chip-wrap"><span class="trait-chip">⭐ ${preview.mutationPct}% chance</span></div></div>
        </div>
        <button class="action-btn primary" id="btn-confirm-breed" style="width:100%; margin-top:10px;" ${!preview.valid || !freeNest || atDragonCap ? 'disabled' : ''}>
          💞 Breed Pair &amp; Lay Egg
        </button>
      `;

      this.elSanctuaryBody.querySelector('#sel-parent-a')?.addEventListener('change', (e) => {
        this.parentAId = e.target.value;
        this._lastSanctuaryKey = '';
        this._renderSanctuary(state, nightFactor);
      });
      this.elSanctuaryBody.querySelector('#sel-parent-b')?.addEventListener('change', (e) => {
        this.parentBId = e.target.value;
        this._lastSanctuaryKey = '';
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
        return `<div class="tree-node"><small>${label}</small><div><span class="swatch-dot" style="background:${pal}"></span><strong>${escapeHtml(d.name)}</strong></div><div class="tree-sub">${el}${d.genes?.mutation ? ' · ⭐' : ''}</div></div>`;
      };

      const gpList = [...(tree.grandparents[0] || []), ...(tree.grandparents[1] || [])];
      this.elSanctuaryBody.innerHTML = `
        <div style="margin-bottom:10px;">
          <label class="setting-label">Inspect Lineage</label>
          <select id="sel-tree-dragon" class="warm-select">
            ${dragons.map((d) => `<option value="${d.id}" ${d.id === focus.id ? 'selected' : ''}>${escapeHtml(d.name)} (Gen ${d.generation || 1})</option>`).join('')}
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
        this._lastSanctuaryKey = '';
        this._renderSanctuary(state, nightFactor);
      });
    } else if (this.sanctuaryTab === 'nests') {
      const canAfford =
        (inv.driftwood || 0) >= NEST_BUILD_COST.driftwood &&
        (inv.meadow_stone || 0) >= NEST_BUILD_COST.meadow_stone;
      const canBuildMore = state.world.nests.length < LIMITS.maxNests;

      const listHtml = state.world.nests
        .map((n) => {
          const egg = state.eggs.find((e) => !e.hatched && e.location === 'nest' && e.nestId === n.id);
          const status = egg ? `🥚 ${escapeHtml(egg.name)} (${Math.round(egg.progress * 100)}%)` : 'Empty & Ready';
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
