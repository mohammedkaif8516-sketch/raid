// @broodisle-phase3
import { BREEDING } from '../config.js';
import { ELEMENTS, getGrowthStage, TEMPERAMENTS } from '../data/dragons.js';
import {
  COLOR_PALETTES,
  HORN_STYLES,
  normalizeGenes,
  RARE_MUTATIONS,
  SIZE_GENES,
  TAIL_STYLES,
  WING_STYLES
} from '../data/genes.js';

function indexById(allDragons) {
  const map = new Map();
  for (const d of allDragons) map.set(d.id, d);
  return map;
}

function getParentIds(dragon) {
  return Array.isArray(dragon?.parents) ? dragon.parents.filter(Boolean) : [];
}

function getAncestors(dragonId, byId, maxDepth = 3) {
  const result = new Map();
  const walk = (id, depth) => {
    if (depth > maxDepth) return;
    const d = byId.get(id);
    if (!d) return;
    for (const pid of getParentIds(d)) {
      if (!result.has(pid) || result.get(pid) > depth) {
        result.set(pid, depth);
      }
      walk(pid, depth + 1);
    }
  };
  walk(dragonId, 1);
  return result;
}

export function isCloseRelative(dragonA, dragonB, allDragons) {
  if (!dragonA || !dragonB) {
    return { blocked: true, reason: 'Choose two dragons to compare.' };
  }
  if (dragonA.id === dragonB.id) {
    return { blocked: true, reason: 'A dragon cannot pair with itself.' };
  }

  const byId = indexById(allDragons);
  const ancA = getAncestors(dragonA.id, byId, 2);
  const ancB = getAncestors(dragonB.id, byId, 2);

  if (ancA.has(dragonB.id) || ancB.has(dragonA.id)) {
    const depth = ancA.get(dragonB.id) || ancB.get(dragonA.id);
    return {
      blocked: true,
      reason: depth === 1 ? 'Blocked: Parent & Child pair.' : 'Blocked: Grandparent & Grandchild pair.'
    };
  }

  // Full or half siblings (share any direct parent)
  const pA = getParentIds(dragonA);
  const pB = getParentIds(dragonB);
  for (const pid of pA) {
    if (pB.includes(pid)) {
      return { blocked: true, reason: 'Blocked: Sibling pair (shared parent).' };
    }
  }

  // Aunt/Uncle & Niece/Nephew (direct parent of one is sibling of the other)
  for (const pid of pA) {
    const gpA = getParentIds(byId.get(pid));
    if (gpA.some((g) => pB.includes(g))) {
      return { blocked: true, reason: 'Blocked: Close extended relatives.' };
    }
  }
  for (const pid of pB) {
    const gpB = getParentIds(byId.get(pid));
    if (gpB.some((g) => pA.includes(g))) {
      return { blocked: true, reason: 'Blocked: Close extended relatives.' };
    }
  }

  return { blocked: false, reason: null };
}

export function canBreedDragon(dragon) {
  if (!dragon) return { ok: false, reason: 'Select a dragon.' };
  const stage = getGrowthStage(dragon.xp);
  if (!stage.canBreed) {
    return { ok: false, reason: `${dragon.name} must reach Adult stage (260 XP).` };
  }
  if (dragon.resting) {
    return { ok: false, reason: `${dragon.name} is currently resting.` };
  }
  if ((dragon.breedCooldown || 0) > 0) {
    return { ok: false, reason: `${dragon.name} needs ${Math.ceil(dragon.breedCooldown)}s rest before breeding again.` };
  }
  return { ok: true, reason: null };
}

// Elemental cross-blend table for rare harmonious child elements
const ELEMENT_BLENDS = {
  'fire+water': 'air',
  'fire+earth': 'light',
  'water+air': 'frost',
  'water+earth': 'earth',
  'air+frost': 'light',
  'light+water': 'air',
  'fire+shadow': 'shadow',
  'frost+shadow': 'shadow'
};

function getBlendElement(e1, e2) {
  if (e1 === e2) return null;
  const key = [e1, e2].sort().join('+');
  return ELEMENT_BLENDS[key] || null;
}

function buildTraitOdds(valA, valB, catalog, wildChance = 0.08) {
  const keys = Object.keys(catalog);
  const weights = new Map();
  const add = (id, w) => weights.set(id, (weights.get(id) || 0) + w);

  if (valA === valB) {
    add(valA, 1 - wildChance);
  } else {
    add(valA, (1 - wildChance) * 0.5);
    add(valB, (1 - wildChance) * 0.5);
  }

  // Subtle recessive variation chance
  const others = keys.filter((k) => k !== valA && k !== valB);
  if (others.length > 0) {
    const share = wildChance / others.length;
    for (const k of others) add(k, share);
  } else {
    add(valA, wildChance);
  }

  return Array.from(weights.entries())
    .map(([id, prob]) => ({
      id,
      name: catalog[id]?.name || id,
      prob,
      pct: Math.round(prob * 100),
      color: catalog[id]?.primary || catalog[id]?.color || null
    }))
    .sort((x, y) => y.prob - x.prob);
}

export function previewOffspring(parentA, parentB, allDragons) {
  const rel = isCloseRelative(parentA, parentB, allDragons);
  const checkA = canBreedDragon(parentA);
  const checkB = canBreedDragon(parentB);

  const valid = !rel.blocked && checkA.ok && checkB.ok;
  const reason = rel.blocked ? rel.reason : !checkA.ok ? checkA.reason : !checkB.ok ? checkB.reason : null;

  if (!parentA || !parentB) {
    return { valid: false, reason };
  }

  // Element odds
  const elemWeights = new Map();
  const addEl = (id, w) => elemWeights.set(id, (elemWeights.get(id) || 0) + w);
  const blend = getBlendElement(parentA.element, parentB.element);
  if (parentA.element === parentB.element) {
    addEl(parentA.element, 0.92);
    addEl('light', 0.08);
  } else if (blend) {
    addEl(parentA.element, 0.42);
    addEl(parentB.element, 0.42);
    addEl(blend, 0.16);
  } else {
    addEl(parentA.element, 0.5);
    addEl(parentB.element, 0.5);
  }

  const elements = Array.from(elemWeights.entries())
    .map(([id, prob]) => ({
      id,
      name: ELEMENTS[id]?.name || id,
      abilityName: ELEMENTS[id]?.abilityName || '',
      color: ELEMENTS[id]?.color || '#ef6a42',
      prob,
      pct: Math.round(prob * 100)
    }))
    .sort((x, y) => y.prob - x.prob);

  const gA = parentA.genes;
  const gB = parentB.genes;
  const palettes = buildTraitOdds(gA.paletteId, gB.paletteId, COLOR_PALETTES, 0.1);
  const wings = buildTraitOdds(gA.wingStyle, gB.wingStyle, WING_STYLES, 0.08);
  const horns = buildTraitOdds(gA.hornStyle, gB.hornStyle, HORN_STYLES, 0.08);
  const tails = buildTraitOdds(gA.tailStyle, gB.tailStyle, TAIL_STYLES, 0.08);
  const sizes = buildTraitOdds(gA.sizeId, gB.sizeId, SIZE_GENES, 0.1);

  const parentMutBonus = (gA.mutation ? 0.08 : 0) + (gB.mutation ? 0.08 : 0);
  const mutationChance = Math.min(0.42, BREEDING.mutationBaseChance + parentMutBonus);

  return {
    valid,
    reason,
    elements,
    palettes,
    wings,
    horns,
    tails,
    sizes,
    mutationChance,
    mutationPct: Math.round(mutationChance * 100),
    possibleMutations: Object.values(RARE_MUTATIONS)
  };
}

function rollWeighted(list) {
  let r = Math.random();
  for (const item of list) {
    r -= item.prob;
    if (r <= 0) return item.id;
  }
  return list[0].id;
}

export function breedDragons(parentA, parentB, allDragons, nestId, currentDay = 1) {
  const preview = previewOffspring(parentA, parentB, allDragons);
  if (!preview.valid) {
    return { ok: false, reason: preview.reason };
  }

  const element = rollWeighted(preview.elements);
  const paletteId = rollWeighted(preview.palettes);
  const wingStyle = rollWeighted(preview.wings);
  const hornStyle = rollWeighted(preview.horns);
  const tailStyle = rollWeighted(preview.tails);
  const sizeId = rollWeighted(preview.sizes);

  let mutation = null;
  if (Math.random() < preview.mutationChance) {
    // Prefer a parent's mutation 45% of the time, else roll any rare mutation
    const parentMuts = [parentA.genes.mutation, parentB.genes.mutation].filter(Boolean);
    if (parentMuts.length && Math.random() < 0.45) {
      mutation = parentMuts[Math.floor(Math.random() * parentMuts.length)];
    } else {
      const mutKeys = Object.keys(RARE_MUTATIONS);
      mutation = mutKeys[Math.floor(Math.random() * mutKeys.length)];
    }
  }

  const elemSpec = ELEMENTS[element] || ELEMENTS.fire;
  const gen = Math.max(parentA.generation || 1, parentB.generation || 1) + 1;

  const egg = {
    id: `egg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    name: `${elemSpec.name} Legacy Egg`,
    element,
    location: 'nest',
    nestId,
    progress: 0.05,
    warmed: false,
    hatched: false,
    generation: gen,
    genes: normalizeGenes({
      paletteId,
      wingStyle,
      hornStyle,
      tailStyle,
      sizeId,
      mutation
    }),
    parents: [parentA.id, parentB.id],
    parentNames: [parentA.name, parentB.name],
    temperamentHint: TEMPERAMENTS[Math.floor(Math.random() * TEMPERAMENTS.length)],
    laidDay: currentDay
  };

  parentA.breedCooldown = BREEDING.cooldownSeconds;
  parentB.breedCooldown = BREEDING.cooldownSeconds;

  return { ok: true, egg, mutation };
}

export function buildFamilyTree(dragon, allDragons) {
  const byId = indexById(allDragons);
  const pIds = getParentIds(dragon);
  const parents = pIds.map((id, idx) => {
    const found = byId.get(id);
    if (found) return found;
    return { id, name: dragon.parentNames?.[idx] || 'Wild Ancestor', element: dragon.element, missing: true };
  });

  const grandparents = parents.map((p) => {
    if (!p || p.missing) return [];
    return getParentIds(p).map((gid, idx) => {
      const found = byId.get(gid);
      if (found) return found;
      return { id: gid, name: p.parentNames?.[idx] || 'Wild Ancestor', element: p.element, missing: true };
    });
  });

  const children = allDragons.filter((d) => getParentIds(d).includes(dragon.id));

  return { dragon, parents, grandparents, children };
}
