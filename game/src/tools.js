// Tools: what the gardener holds in hand and what each tool does to a bed.
// Applying a tool answers immediately (plant/water/harvest/clear) and logs it.

import { cropById, isReady, stageOf, STAGE_NAMES } from './crops.js';
import { clearBed, plantBed, waterBed } from './garden.js';
import { addToBasket, takeSeed } from './economy.js';

export const TOOLS = ['seed', 'water', 'harvest', 'clear'];

export const TOOL_LABEL = {
  seed: 'Plant seeds', water: 'Watering can', harvest: 'Harvest basket', clear: 'Clear bed',
};

export function toolNote(state) {
  if (state.tool === 'seed') {
    const crop = cropById(state.selectedCrop);
    return crop
      ? `Planting ${crop.name} (${state.econ.seeds[crop.id]} in pouch · grows in ${crop.daysToGrow} days · loves ${crop.bestSeason}). Click an empty bed.`
      : 'Choose a seed from the pouch below.';
  }
  if (state.tool === 'water') return 'Watering can in hand — click a bed to soak it (moisture 100). Crops only grow while soil stays moist.';
  if (state.tool === 'harvest') return 'Harvest basket ready — click a glowing, ready crop to pick it into the basket.';
  return 'Clearing tool — click a bed to remove its crop.';
}

// Apply the current tool to a bed. Returns a journal message, or null.
export function applyTool(state, bedIndex) {
  const bed = state.garden.beds[bedIndex];
  const crop = cropById(bed.cropId);

  if (state.tool === 'seed') {
    if (bed.cropId) return `That bed already holds ${crop.name} (${STAGE_NAMES[stageOf(crop, bed.growthDays)]}).`;
    const chosen = cropById(state.selectedCrop);
    if (!chosen) return 'Pick a seed first.';
    if (!takeSeed(state.econ, chosen.id)) return `No ${chosen.name} seeds left — buy more in the pouch.`;
    plantBed(bed, chosen.id);
    state.fx = { bed: bedIndex, kind: 'plant', t: 0 };
    return `Planted ${chosen.name}. Water it, then end the day to grow.`;
  }

  if (state.tool === 'water') {
    if (bed.moisture >= 100) return 'That soil is already soaked.';
    waterBed(bed);
    state.fx = { bed: bedIndex, kind: 'water', t: 0 };
    return crop ? `Watered the ${crop.name} — soil moisture 100.` : 'Watered the empty bed — moisture carries to tomorrow.';
  }

  if (state.tool === 'harvest') {
    if (!crop) return 'Nothing to harvest in an empty bed.';
    if (!isReady(crop, bed.growthDays)) {
      return `${crop.name} is still ${STAGE_NAMES[stageOf(crop, bed.growthDays)].toLowerCase()} — give it more watered days.`;
    }
    addToBasket(state.econ, crop.id);
    clearBed(bed);
    state.fx = { bed: bedIndex, kind: 'harvest', t: 0 };
    return `Harvested ${crop.name} into the basket! Sell it while the season pays well.`;
  }

  // clear
  if (!crop) return 'That bed is already empty.';
  clearBed(bed);
  state.fx = { bed: bedIndex, kind: 'clear', t: 0 };
  return `Cleared the ${crop.name} bed.`;
}
