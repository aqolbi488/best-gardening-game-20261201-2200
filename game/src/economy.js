// Economy: coins, the seed pouch, the harvest basket and the little market.
// Prices move with the season, so *when* you sell matters as much as *what* you plant.

import { CROPS, cropById } from './crops.js';
import { priceMultiplier, seasonOf } from './calendar.js';

export function createEconomy() {
  const seeds = {};
  const basket = {};
  for (const c of CROPS) { seeds[c.id] = 0; basket[c.id] = 0; }
  seeds.moonbean = 3;
  seeds.stonepea = 3;
  seeds.emberpepper = 1;
  return { coins: 60, seeds, basket, earned: 0, harvested: 0 };
}

export function sellPriceOf(crop, calendar) {
  return Math.round(crop.sellPrice * priceMultiplier(crop, seasonOf(calendar).id));
}

export function buySeed(econ, cropId) {
  const crop = cropById(cropId);
  if (!crop || econ.coins < crop.seedCost) return false;
  econ.coins -= crop.seedCost;
  econ.seeds[cropId] += 1;
  return true;
}

export function takeSeed(econ, cropId) {
  if (econ.seeds[cropId] <= 0) return false;
  econ.seeds[cropId] -= 1;
  return true;
}

export function addToBasket(econ, cropId) {
  econ.basket[cropId] += 1;
  econ.harvested += 1;
}

export function sellCrop(econ, cropId, calendar) {
  const crop = cropById(cropId);
  const n = econ.basket[cropId];
  if (!crop || n <= 0) return 0;
  const total = n * sellPriceOf(crop, calendar);
  econ.basket[cropId] = 0;
  econ.coins += total;
  econ.earned += total;
  return total;
}

export function sellAll(econ, calendar) {
  let total = 0;
  for (const c of CROPS) total += sellCrop(econ, c.id, calendar);
  return total;
}

export function basketValue(econ, calendar) {
  let v = 0;
  for (const c of CROPS) v += econ.basket[c.id] * sellPriceOf(c, calendar);
  return v;
}

export function basketCount(econ) {
  return Object.values(econ.basket).reduce((a, b) => a + b, 0);
}
