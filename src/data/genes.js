export const COLOR_PALETTES = {
  ember_peach: {
    id: 'ember_peach',
    name: 'Ember Peach',
    primary: '#eb744c',
    belly: '#fde2b8',
    accent: '#f7c45f',
    wing: '#f49d6e',
    eye: '#2d3a3a'
  },
  meadow_sage: {
    id: 'meadow_sage',
    name: 'Meadow Sage',
    primary: '#66a871',
    belly: '#e6f0c9',
    accent: '#e8c468',
    wing: '#8dc48e',
    eye: '#28362e'
  },
  lagoon_teal: {
    id: 'lagoon_teal',
    name: 'Lagoon Teal',
    primary: '#43a5be',
    belly: '#d6f4f7',
    accent: '#ffcf70',
    wing: '#74c7db',
    eye: '#1f3340'
  },
  twilight_plum: {
    id: 'twilight_plum',
    name: 'Twilight Plum',
    primary: '#7d68ad',
    belly: '#ebe1f7',
    accent: '#f2b880',
    wing: '#a58fd4',
    eye: '#272038'
  },
  snowberry_sky: {
    id: 'snowberry_sky',
    name: 'Snowberry Sky',
    primary: '#7fb3df',
    belly: '#f5faff',
    accent: '#b8e3ff',
    wing: '#a9d0f0',
    eye: '#25394d'
  },
  sunflower_gold: {
    id: 'sunflower_gold',
    name: 'Sunflower Gold',
    primary: '#e8b343',
    belly: '#fff3cc',
    accent: '#f27f4e',
    wing: '#f7d174',
    eye: '#382a19'
  }
};

export const WING_STYLES = {
  rounded: { id: 'rounded', name: 'Storybook Leaf', spanMul: 1.0, tipShape: 'round' },
  feathered: { id: 'feathered', name: 'Plumed Feather', spanMul: 1.12, tipShape: 'layered' },
  bat: { id: 'bat', name: 'Scalloped Glider', spanMul: 1.18, tipShape: 'pointed' },
  crystal: { id: 'crystal', name: 'Prism Wing', spanMul: 1.06, tipShape: 'facet' }
};

export const HORN_STYLES = {
  nub: { id: 'nub', name: 'Cozy Nubs', length: 0.24 },
  curved: { id: 'curved', name: 'Swept Curves', length: 0.44 },
  antler: { id: 'antler', name: 'Bramble Antlers', length: 0.52 },
  crown: { id: 'crown', name: 'Sun Crest', length: 0.36 }
};

export const TAIL_STYLES = {
  spade: { id: 'spade', name: 'Heart Spade' },
  tuft: { id: 'tuft', name: 'Fluffy Tuft' },
  fin: { id: 'fin', name: 'River Fin' },
  star: { id: 'star', name: 'Star Tip' }
};

export const SIZE_GENES = {
  petite: { id: 'petite', name: 'Petite', scaleMul: 0.88 },
  standard: { id: 'standard', name: 'Balanced', scaleMul: 1.0 },
  sturdy: { id: 'sturdy', name: 'Sturdy', scaleMul: 1.13 },
  majestic: { id: 'majestic', name: 'Majestic', scaleMul: 1.24 }
};

export const RARE_MUTATIONS = {
  starlight_speckles: { id: 'starlight_speckles', name: 'Starlight Speckles', chance: 0.06 },
  golden_crest: { id: 'golden_crest', name: 'Golden Crest', chance: 0.05 },
  iridescent_wings: { id: 'iridescent_wings', name: 'Iridescent Wings', chance: 0.05 }
};

export function normalizeGenes(partial = {}) {
  return {
    paletteId: COLOR_PALETTES[partial.paletteId] ? partial.paletteId : 'ember_peach',
    wingStyle: WING_STYLES[partial.wingStyle] ? partial.wingStyle : 'rounded',
    hornStyle: HORN_STYLES[partial.hornStyle] ? partial.hornStyle : 'nub',
    tailStyle: TAIL_STYLES[partial.tailStyle] ? partial.tailStyle : 'spade',
    sizeId: SIZE_GENES[partial.sizeId] ? partial.sizeId : 'standard',
    mutation: partial.mutation && RARE_MUTATIONS[partial.mutation] ? partial.mutation : null
  };
}

export function getPaletteForGenes(genes) {
  return COLOR_PALETTES[genes?.paletteId] || COLOR_PALETTES.ember_peach;
}
