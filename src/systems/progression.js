// @broodisle-phase8
import {
  BREEDING_CONTRACTS,
  ELEMENTAL_BARRIERS,
  ELEMENTAL_BEACONS,
  STORY_CHAPTERS
} from '../data/quests.js';
import { LANDMARKS } from '../data/landmarks.js';
import { isWildEggLocation } from '../entities/egg.js';

export function ensureStoryState(state) {
  if (!state.world.story) {
    state.world.story = {
      completedChapters: [],
      completedContracts: [],
      beaconsLit: [],
      barriersOpened: [],
      unlockedAccessories: ['none'],
      dreadnoughtDefeated: false
    };
  }
  const st = state.world.story;
  if (!Array.isArray(st.completedChapters)) st.completedChapters = [];
  if (!Array.isArray(st.completedContracts)) st.completedContracts = [];
  if (!Array.isArray(st.beaconsLit)) st.beaconsLit = [];
  if (!Array.isArray(st.barriersOpened)) st.barriersOpened = [];
  if (!Array.isArray(st.unlockedAccessories)) st.unlockedAccessories = ['none'];
  if (!Array.isArray(state.world.upgrades)) state.world.upgrades = [];
  return st;
}

// Silently auto-completes any chapters or contracts whose objectives are ALREADY met!
export function evaluateProgression(state, store, { silent = false } = {}) {
  const st = ensureStoryState(state);
  const announcements = [];

  for (const ch of STORY_CHAPTERS) {
    if (st.completedChapters.includes(ch.id)) continue;
    if (ch.isMet(state)) {
      st.completedChapters.push(ch.id);
      for (const r of ch.rewards || []) store.addItem(r.itemId, r.qty);
      if (ch.unlockAccessory && !st.unlockedAccessories.includes(ch.unlockAccessory)) {
        st.unlockedAccessories.push(ch.unlockAccessory);
      }
      if (!silent) {
        announcements.push(`📜 Chapter ${ch.num} Complete: ${ch.title}! (${ch.rewardText})`);
      }
    }
  }

  for (const c of BREEDING_CONTRACTS) {
    if (st.completedContracts.includes(c.id)) continue;
    if (c.isMet(state)) {
      st.completedContracts.push(c.id);
      for (const r of c.rewards || []) store.addItem(r.itemId, r.qty);
      if (c.unlockAccessory && !st.unlockedAccessories.includes(c.unlockAccessory)) {
        st.unlockedAccessories.push(c.unlockAccessory);
      }
      if (!silent) {
        announcements.push(`🔬 Mira's Contract Complete: ${c.title}! (${c.rewardText})`);
      }
    }
  }

  // Unlock Captain's Bandana automatically if player already repelled a raid
  if ((state.world.raid?.raidsRepelled || 0) >= 1 && !st.unlockedAccessories.includes('captains_bandana')) {
    st.unlockedAccessories.push('captains_bandana');
  }

  return announcements;
}

export function getActiveChapter(state) {
  const st = ensureStoryState(state);
  for (const ch of STORY_CHAPTERS) {
    if (!st.completedChapters.includes(ch.id)) return ch;
  }
  return null; // All 6 chapters complete -> Endless Mastery Mode!
}

export function getNextOpenContract(state) {
  const st = ensureStoryState(state);
  return BREEDING_CONTRACTS.find((c) => !st.completedContracts.includes(c.id)) || null;
}

export function hasUpgrade(state, upgradeId) {
  return Array.isArray(state.world.upgrades) && state.world.upgrades.includes(upgradeId);
}

export function getCodexSummary(state) {
  const st = ensureStoryState(state);
  const ownedElements = new Set((state.dragons || []).map((d) => d.element));
  const ownedMutations = new Set((state.dragons || []).map((d) => d.genes?.mutation).filter(Boolean));
  const wildIds = [
    'egg_meadow_01', 'egg_pond_02', 'egg_forest_03', 'egg_cliffs_04',
    'egg_peak_05', 'egg_cave_06', 'egg_sky_07', 'egg_volcano_08',
    'egg_waterfall_09', 'egg_beach_10', 'egg_sky_high_11', 'egg_shoal_12'
  ];
  const wildFound = wildIds.filter((id) => {
    const e = (state.eggs || []).find((x) => x.id === id);
    return !e || e.hatched || !isWildEggLocation(e.location);
  }).length;

  return {
    elementsCount: ownedElements.size,
    elementsList: Array.from(ownedElements),
    mutationsCount: ownedMutations.size,
    mutationsList: Array.from(ownedMutations),
    landmarksCount: (state.world.discoveredLandmarks || []).length,
    landmarksTotal: LANDMARKS.length,
    wildEggsFound: wildFound,
    wildEggsTotal: 12,
    beaconsLit: st.beaconsLit.length,
    beaconsTotal: ELEMENTAL_BEACONS.length,
    barriersOpened: st.barriersOpened.length,
    barriersTotal: ELEMENTAL_BARRIERS.length,
    raidsRepelled: state.world.raid?.raidsRepelled || 0,
    raidersRepelled: state.stats?.raidersRepelled || 0,
    dreadnoughtDefeated: Boolean(st.dreadnoughtDefeated)
  };
}
