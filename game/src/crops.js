// Crop definitions for Petal & Plot: every crop the gardener can plant,
// with its growing schedule, seed cost, market price and favourite season.
// Growth stages are derived from days grown: seed -> sprout -> young -> mature -> harvestable.

export const STAGE_NAMES = ['Seed', 'Sprout', 'Young plant', 'Maturing', 'Ready to harvest'];

export const CROPS = [
  {
    id: 'emberpepper', name: 'Ember Pepper', daysToGrow: 5, seedCost: 8, sellPrice: 26,
    bestSeason: 'summer', hardy: false,
    leaf: '#3e7d3a', fruit: '#e04a2a', fruit2: '#ff9a3d',
    blurb: 'Slow, fiery and valuable — a summer showpiece.',
  },
  {
    id: 'moonbean', name: 'Moonbean', daysToGrow: 3, seedCost: 5, sellPrice: 14,
    bestSeason: 'spring', hardy: true,
    leaf: '#5aa653', fruit: '#b8d97a', fruit2: '#e8f3b0',
    blurb: 'Quick pale pods that love spring rain.',
  },
  {
    id: 'frostleaf', name: 'Frostleaf', daysToGrow: 4, seedCost: 6, sellPrice: 18,
    bestSeason: 'winter', hardy: true,
    leaf: '#7fb8a8', fruit: '#dff6ef', fruit2: '#a8dcd0',
    blurb: 'The only crop that thrives under snow.',
  },
  {
    id: 'goldmelon', name: 'Goldmelon', daysToGrow: 6, seedCost: 12, sellPrice: 40,
    bestSeason: 'summer', hardy: false,
    leaf: '#4a8f3f', fruit: '#f2c94c', fruit2: '#ffe08a',
    blurb: 'Huge golden fruit — worth the long wait.',
  },
  {
    id: 'dewberry', name: 'Dewberry', daysToGrow: 4, seedCost: 7, sellPrice: 20,
    bestSeason: 'autumn', hardy: false,
    leaf: '#527a46', fruit: '#5b7fd4', fruit2: '#9db8ff',
    blurb: 'Blue autumn berries, sweetest after cool nights.',
  },
  {
    id: 'stonepea', name: 'Stonepea', daysToGrow: 2, seedCost: 4, sellPrice: 10,
    bestSeason: 'spring', hardy: true,
    leaf: '#6fae5e', fruit: '#8a9a5b', fruit2: '#c2cf9a',
    blurb: 'Fast, tough little peas for filling gaps.',
  },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || null;
}

// Stage 0..4 from accumulated growth days.
export function stageOf(crop, growthDays) {
  if (!crop) return -1;
  const t = growthDays / crop.daysToGrow;
  if (t >= 1) return 4;
  if (t >= 0.7) return 3;
  if (t >= 0.4) return 2;
  if (t >= 0.15) return 1;
  return 0;
}

export function isReady(crop, growthDays) {
  return !!crop && growthDays >= crop.daysToGrow;
}
