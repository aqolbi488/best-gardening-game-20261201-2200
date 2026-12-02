// Petal & Plot — boot, game loop and day cycle.
// A complete gardening game: plant seeds in 12 beds, water soil that dries
// and carries between days, grow crops through visible stages across four
// seasons, harvest into a basket, sell for coins and buy new seeds.
// Screenshot scenes: ?shot=garden|water|harvest|season&seed=<n> (deterministic).

import { createGarden, growOvernight, countReady } from './garden.js';
import { advanceDay, createCalendar, rollWeather, seasonOf } from './calendar.js';
import { buySeed, createEconomy, sellAll, sellCrop } from './economy.js';
import { applyTool } from './tools.js';
import { drawGarden } from './render.js';
import { attachInput } from './input.js';
import { log, refreshUI } from './ui.js';
import { cropById } from './crops.js';

// Small seeded PRNG (mulberry32) so ?seed= scenes render identically every time.
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed') || 7);
const rng = mulberry32(seedParam * 2654435761);

const state = {
  garden: createGarden(),
  calendar: createCalendar(),
  econ: createEconomy(),
  tool: 'seed',
  selectedCrop: 'moonbean',
  hoverBed: -1,
  mouse: { x: 380, y: 240, inside: false },
  fx: null,
  tick: 0,
  journal: [],
};
state.calendar.weather = rollWeather(state.calendar, rng);

const canvas = document.getElementById('garden');
const ctx = canvas.getContext('2d');

function setBed(index, cropId, growthDays, moisture) {
  const bed = state.garden.beds[index];
  bed.cropId = cropId;
  bed.growthDays = growthDays;
  bed.moisture = moisture;
}

// --- deterministic screenshot scenes ---------------------------------------
function setupShot(name) {
  if (name === 'garden') {
    // Cover: mid-summer, beds at every growth stage, can in hand, full basket.
    state.calendar.seasonIndex = 1; // summer
    state.calendar.dayInSeason = 4;
    state.calendar.totalDays = 11;
    state.calendar.weather = 'sunny';
    state.econ.coins = 84;
    state.econ.seeds = { emberpepper: 2, moonbean: 2, frostleaf: 0, goldmelon: 1, dewberry: 2, stonepea: 3 };
    state.econ.basket = { emberpepper: 1, moonbean: 2, frostleaf: 0, goldmelon: 0, dewberry: 1, stonepea: 2 };
    state.econ.earned = 46; state.econ.harvested = 6;
    setBed(0, 'goldmelon', 6, 82);      // ready
    setBed(1, 'emberpepper', 3.5, 64);  // maturing
    setBed(2, 'moonbean', 1.2, 48);     // young
    setBed(3, 'stonepea', 0.3, 90);     // sprout
    setBed(4, 'dewberry', 2.8, 38);     // maturing, thirsty
    setBed(5, null, 0, 100);            // just watered empty bed
    setBed(6, 'emberpepper', 5, 55);    // ready
    setBed(7, 'moonbean', 3, 71);       // ready
    setBed(8, 'goldmelon', 2.4, 22);    // young + dry warning
    setBed(9, 'stonepea', 0, 60);       // seed
    setBed(10, 'dewberry', 4, 66);      // ready
    setBed(11, null, 0, 35);            // empty
    state.tool = 'water';
    state.mouse = { x: 470, y: 210, inside: true };
    state.hoverBed = 5;
    state.fx = { bed: 5, kind: 'water', t: 0.4 };
    state.journal = [
      'Watered the empty bed — moisture carries to tomorrow.',
      'Goldmelon is ready to harvest! (top-left bed)',
      'Summer day 4: peppers & melons ripen fast.',
      'Sold 2 Moonbeans for 28🪙.',
    ];
  } else if (name === 'water') {
    state.calendar.seasonIndex = 0; // spring
    state.calendar.dayInSeason = 2;
    state.calendar.totalDays = 2;
    state.calendar.weather = 'sunny';
    state.econ.coins = 52;
    setBed(0, 'moonbean', 1, 18);
    setBed(1, 'stonepea', 0.5, 12);
    setBed(2, null, 0, 100);
    setBed(3, 'emberpepper', 0, 44);
    setBed(4, 'moonbean', 0, 8);
    setBed(5, null, 0, 30);
    setBed(6, 'stonepea', 1.4, 25);
    setBed(7, null, 0, 55);
    setBed(8, 'dewberry', 0, 15);
    setBed(9, null, 0, 70);
    setBed(10, 'moonbean', 2, 20);
    setBed(11, null, 0, 40);
    state.tool = 'water';
    state.mouse = { x: 300, y: 150, inside: true };
    state.hoverBed = 2;
    state.fx = { bed: 2, kind: 'water', t: 0.2 };
    state.journal = [
      'Watering can in hand — dry beds (pale soil) stall growth.',
      'Planted Moonbean in the top row.',
      'Spring day 2: beans love this weather.',
    ];
  } else if (name === 'harvest') {
    state.calendar.seasonIndex = 2; // autumn
    state.calendar.dayInSeason = 6;
    state.calendar.totalDays = 20;
    state.calendar.weather = 'cloudy';
    state.econ.coins = 121;
    state.econ.seeds = { emberpepper: 0, moonbean: 1, frostleaf: 2, goldmelon: 0, dewberry: 3, stonepea: 1 };
    state.econ.basket = { emberpepper: 2, moonbean: 0, frostleaf: 0, goldmelon: 1, dewberry: 3, stonepea: 0 };
    state.econ.earned = 133; state.econ.harvested = 9;
    setBed(0, 'dewberry', 4, 60);
    setBed(1, 'dewberry', 4, 58);
    setBed(2, 'goldmelon', 6, 72);
    setBed(3, 'emberpepper', 5, 50);
    setBed(4, 'moonbean', 3, 66);
    setBed(5, 'stonepea', 2, 44);
    setBed(6, 'frostleaf', 2, 80);
    setBed(7, 'dewberry', 3, 52);
    setBed(8, null, 0, 90);
    setBed(9, 'emberpepper', 4, 40);
    setBed(10, 'goldmelon', 5, 35);
    setBed(11, null, 0, 48);
    state.tool = 'harvest';
    state.mouse = { x: 150, y: 170, inside: true };
    state.hoverBed = 0;
    state.fx = { bed: 0, kind: 'harvest', t: 0.5 };
    state.journal = [
      'Harvested Dewberry into the basket! Autumn pays 30🪙 each.',
      '6 crops are glowing READY — pick them before winter!',
      'Autumn day 6: one day left in the season.',
    ];
  } else if (name === 'season') {
    state.calendar.seasonIndex = 3; // winter
    state.calendar.dayInSeason = 1;
    state.calendar.totalDays = 22;
    state.calendar.weather = 'snow';
    state.econ.coins = 97;
    state.econ.seeds = { emberpepper: 1, moonbean: 0, frostleaf: 4, goldmelon: 1, dewberry: 0, stonepea: 2 };
    state.econ.basket = { emberpepper: 0, moonbean: 0, frostleaf: 2, goldmelon: 0, dewberry: 0, stonepea: 1 };
    state.econ.earned = 158; state.econ.harvested = 12;
    setBed(0, 'frostleaf', 3, 85);
    setBed(1, 'frostleaf', 1.5, 78);
    setBed(2, 'stonepea', 1, 70);
    setBed(3, null, 0, 60);
    setBed(4, 'frostleaf', 4, 88);
    setBed(5, 'emberpepper', 2, 45); // not hardy — paused in winter
    setBed(6, null, 0, 55);
    setBed(7, 'frostleaf', 0.4, 92);
    setBed(8, 'stonepea', 2, 76);
    setBed(9, null, 0, 50);
    setBed(10, 'frostleaf', 2.5, 82);
    setBed(11, null, 0, 65);
    state.tool = 'seed';
    state.selectedCrop = 'frostleaf';
    state.mouse = { x: 620, y: 330, inside: true };
    state.hoverBed = 11;
    state.journal = [
      '❄ Winter has arrived! Only hardy crops grow now.',
      'Frostleaf sells at a winter premium — plant it everywhere.',
      'The Ember Pepper bed is dormant until spring.',
    ];
  }
}

const shot = params.get('shot');
if (shot) setupShot(shot);

// --- handlers ---------------------------------------------------------------
const handlers = {
  clickBed(index) {
    log(state, applyTool(state, index));
    refreshUI(state, handlers);
  },
  setTool(tool) {
    state.tool = tool;
    refreshUI(state, handlers);
  },
  pickSeed(cropId) {
    state.selectedCrop = cropId;
    state.tool = 'seed';
    const crop = cropById(cropId);
    if (crop) log(state, `${crop.name} selected — ${crop.blurb}`);
    refreshUI(state, handlers);
  },
  buySeed(cropId) {
    const crop = cropById(cropId);
    if (buySeed(state.econ, cropId)) log(state, `Bought a ${crop.name} seed for ${crop.seedCost}🪙.`);
    else log(state, 'Not enough coins for that seed.');
    refreshUI(state, handlers);
  },
  sellCrop(cropId) {
    const total = sellCrop(state.econ, cropId, state.calendar);
    if (total) log(state, `Sold ${cropById(cropId).name} for ${total}🪙.`);
    refreshUI(state, handlers);
  },
  sellAll() {
    const total = sellAll(state.econ, state.calendar);
    log(state, total ? `Sold the whole basket for ${total}🪙. Coins: ${state.econ.coins}.` : 'Basket is empty — nothing to sell.');
    refreshUI(state, handlers);
  },
  endDay() {
    const ready = growOvernight(state.garden, state.calendar);
    const newSeason = advanceDay(state.calendar, rng);
    const season = seasonOf(state.calendar);
    if (newSeason) log(state, `${season.icon} ${season.name} has arrived! ${season.note}`);
    else log(state, `Day ${state.calendar.totalDays} dawns in ${season.name}. ${state.calendar.weather === 'rain' ? 'Rain watered every bed.' : 'Soil dried overnight — check the blue meters.'}`);
    for (const bed of ready) log(state, `${cropById(bed.cropId).name} is ready to harvest!`);
    const n = countReady(state.garden);
    if (n) log(state, `${n} crop(s) glowing READY — press H and click them.`);
    refreshUI(state, handlers);
  },
};

document.getElementById('endDay').addEventListener('click', handlers.endDay);
document.getElementById('sellAll').addEventListener('click', handlers.sellAll);
document.querySelectorAll('#toolBar .tool-btn').forEach((b) => {
  b.addEventListener('click', () => handlers.setTool(b.dataset.tool));
});
attachInput(canvas, state, handlers);

if (!shot) {
  log(state, 'Welcome to Petal & Plot! Plant Moonbeans, water them, then press End day.');
  log(state, 'In-season crops grow 1.5x faster and sell for 1.5x.');
}
refreshUI(state, handlers);
if (state.journal.length) {
  document.getElementById('log').innerHTML = state.journal.map((m) => `<div>• ${m}</div>`).join('');
}

// --- loop -------------------------------------------------------------------
function frame() {
  state.tick += 1;
  if (state.fx) {
    state.fx.t += 0.05;
    if (state.fx.t > 1.2 && !shot) state.fx = null;
    if (shot) state.fx.t = 0.4; // freeze sparkles for stable screenshots
  }
  drawGarden(ctx, state, canvas.width, canvas.height);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
