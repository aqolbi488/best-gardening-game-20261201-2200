// Garden state: a 4x3 grid of beds. Each bed holds at most one crop,
// remembers how far it has grown, and carries soil moisture between days.

import { cropById, isReady } from './crops.js';
import { dryingFor, growthGain, seasonOf } from './calendar.js';

export const COLS = 4;
export const ROWS = 3;
export const MIN_MOISTURE_TO_GROW = 30;

export function createGarden() {
  const beds = [];
  for (let i = 0; i < COLS * ROWS; i++) {
    beds.push({ cropId: null, growthDays: 0, moisture: 55 });
  }
  return { beds };
}

export function bedAt(garden, index) {
  return garden.beds[index];
}

export function plantBed(bed, cropId) {
  bed.cropId = cropId;
  bed.growthDays = 0;
}

export function waterBed(bed) {
  bed.moisture = 100;
}

export function clearBed(bed) {
  bed.cropId = null;
  bed.growthDays = 0;
}

// Overnight step: rain waters everything, soil dries, watered crops grow.
// Returns a list of beds that became harvestable tonight.
export function growOvernight(garden, calendar) {
  const seasonId = seasonOf(calendar).id;
  const becameReady = [];
  for (const bed of garden.beds) {
    if (calendar.weather === 'rain') bed.moisture = Math.min(100, bed.moisture + 60);
    else bed.moisture = Math.max(0, bed.moisture - dryingFor(calendar.weather));
    const crop = cropById(bed.cropId);
    if (!crop) continue;
    const wasReady = isReady(crop, bed.growthDays);
    if (bed.moisture >= MIN_MOISTURE_TO_GROW) {
      bed.growthDays = Math.min(crop.daysToGrow, bed.growthDays + growthGain(crop, seasonId));
    }
    if (!wasReady && isReady(crop, bed.growthDays)) becameReady.push(bed);
  }
  return becameReady;
}

export function countReady(garden) {
  return garden.beds.filter((b) => isReady(cropById(b.cropId), b.growthDays)).length;
}
