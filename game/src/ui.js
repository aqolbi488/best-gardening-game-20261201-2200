// HUD: calendar widget, seed pouch & shop, harvest basket, coins and journal.
// Everything here is DOM; the garden itself lives on the canvas.

import { CROPS } from './crops.js';
import { DAYS_PER_SEASON, seasonOf, WEATHER_LABEL } from './calendar.js';
import { basketCount, basketValue, sellPriceOf } from './economy.js';
import { TOOL_LABEL, toolNote } from './tools.js';

export function log(state, msg) {
  if (!msg) return;
  state.journal.unshift(msg);
  state.journal = state.journal.slice(0, 5);
  const el = document.getElementById('log');
  el.innerHTML = state.journal.map((m) => `<div>• ${m}</div>`).join('');
}

export function refreshUI(state, handlers) {
  const season = seasonOf(state.calendar);
  document.getElementById('seasonLine').textContent =
    `${season.icon} ${season.name} · Day ${state.calendar.dayInSeason} of ${DAYS_PER_SEASON} (day ${state.calendar.totalDays} in the garden)`;
  document.getElementById('seasonNote').textContent = season.note;
  document.getElementById('weather').textContent = WEATHER_LABEL[state.calendar.weather];
  document.getElementById('coins').textContent = `🪙 ${state.econ.coins}`;

  // day pips
  const pips = document.getElementById('dayPips');
  pips.innerHTML = '';
  for (let d = 1; d <= DAYS_PER_SEASON; d++) {
    const s = document.createElement('span');
    s.className = 'pip' + (d < state.calendar.dayInSeason ? ' done' : d === state.calendar.dayInSeason ? ' today' : '');
    s.textContent = d;
    pips.appendChild(s);
  }
  const seasonNames = document.createElement('span');
  seasonNames.style.cssText = 'font-size:12px;color:#bcd3a4;margin-left:6px;';
  seasonNames.textContent = '🌸 Spring → ☀ Summer → 🍂 Autumn → ❄ Winter';
  pips.appendChild(seasonNames);

  // tool buttons
  document.querySelectorAll('#toolBar .tool-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.tool === state.tool);
  });
  document.getElementById('toolNote').textContent = toolNote(state);

  // seed pouch & shop
  const seedList = document.getElementById('seedList');
  seedList.innerHTML = '';
  CROPS.forEach((crop, idx) => {
    const row = document.createElement('div');
    row.className = 'row' + (state.selectedCrop === crop.id && state.tool === 'seed' ? ' sel' : '');
    const inSeason = crop.bestSeason === season.id;
    row.innerHTML =
      `<span><span class="dot" style="background:${crop.fruit}"></span><b>${crop.name}</b> ` +
      `<span class="tag${inSeason ? ' hot' : ''}">${inSeason ? 'in season!' : 'loves ' + crop.bestSeason}</span><br>` +
      `<span style="font-size:12px;color:#bcd3a4;">${crop.daysToGrow} days · sells ${sellPriceOf(crop, state.calendar)}🪙 · pouch: ${state.econ.seeds[crop.id]}</span></span>`;
    const pick = document.createElement('button');
    pick.textContent = `Plant (${idx + 1})`;
    pick.disabled = state.econ.seeds[crop.id] <= 0;
    pick.onclick = () => handlers.pickSeed(crop.id);
    const buy = document.createElement('button');
    buy.textContent = `Buy ${crop.seedCost}🪙`;
    buy.disabled = state.econ.coins < crop.seedCost;
    buy.onclick = () => handlers.buySeed(crop.id);
    const btns = document.createElement('span');
    btns.style.display = 'flex'; btns.style.gap = '5px';
    btns.append(pick, buy);
    row.appendChild(btns);
    seedList.appendChild(row);
  });

  // basket
  const basketList = document.getElementById('basketList');
  basketList.innerHTML = '';
  let any = false;
  for (const crop of CROPS) {
    const n = state.econ.basket[crop.id];
    if (!n) continue;
    any = true;
    const row = document.createElement('div');
    row.className = 'row';
    row.innerHTML = `<span><span class="dot" style="background:${crop.fruit}"></span><b>${crop.name}</b> × ${n} <span style="color:#bcd3a4;">(${sellPriceOf(crop, state.calendar)}🪙 each)</span></span>`;
    const sell = document.createElement('button');
    sell.textContent = `Sell ${n * sellPriceOf(crop, state.calendar)}🪙`;
    sell.onclick = () => handlers.sellCrop(crop.id);
    row.appendChild(sell);
    basketList.appendChild(row);
  }
  if (!any) basketList.innerHTML = '<div class="row" style="color:#bcd3a4;">Basket is empty — harvest a glowing crop.</div>';
  document.getElementById('basketNote').textContent =
    `Basket: ${basketCount(state.econ)} item(s), worth ${basketValue(state.econ, state.calendar)}🪙 today · lifetime earned ${state.econ.earned}🪙 · harvested ${state.econ.harvested}`;
  document.getElementById('sellAll').disabled = basketCount(state.econ) === 0;

  // keep TOOL_LABEL referenced for the outline / future labels
  void TOOL_LABEL;
}
