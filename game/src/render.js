// Rendering: every pixel of the garden is drawn here — beds, soil moisture,
// crops at each growth stage, the tool in hand, weather and season tint.

import { cropById, stageOf } from './crops.js';
import { COLS, ROWS } from './garden.js';
import { seasonOf } from './calendar.js';

export const BED_W = 168;
export const BED_H = 118;
export const GAP = 16;
export const ORIGIN_X = 28;
export const ORIGIN_Y = 64;

export function bedRect(index) {
  const col = index % COLS;
  const row = Math.floor(index / COLS);
  return { x: ORIGIN_X + col * (BED_W + GAP), y: ORIGIN_Y + row * (BED_H + GAP), w: BED_W, h: BED_H, col, row };
}

export function bedIndexAt(px, py) {
  for (let i = 0; i < COLS * ROWS; i++) {
    const r = bedRect(i);
    if (px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h) return i;
  }
  return -1;
}

const SEASON_SKY = { spring: '#7fb069', summer: '#5da85f', autumn: '#8a7a4a', winter: '#6b7f8a' };
const SEASON_GROUND = { spring: '#4a7c43', summer: '#3f7a3a', autumn: '#6b5f3a', winter: '#7a8a8f' };

function soilColor(moisture) {
  if (moisture >= 70) return '#4a3220';
  if (moisture >= 30) return '#6b4a2e';
  return '#9a7a52'; // dry, pale
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawPlant(ctx, crop, stage, cx, cy, seed) {
  const wob = Math.sin(seed * 12.9898) * 4;
  ctx.strokeStyle = crop.leaf;
  ctx.fillStyle = crop.leaf;
  if (stage === 0) {
    // seed mound with a tiny pale tip
    ctx.fillStyle = '#8a6a44';
    ctx.beginPath(); ctx.ellipse(cx, cy, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8f3b0';
    ctx.beginPath(); ctx.ellipse(cx, cy - 4, 3, 4, 0, 0, Math.PI * 2); ctx.fill();
    return;
  }
  const stemH = [0, 14, 26, 36, 40][stage];
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.quadraticCurveTo(cx + wob, cy - stemH / 2, cx + wob, cy - stemH); ctx.stroke();
  const leaf = (lx, ly, s, flip) => {
    ctx.beginPath();
    ctx.ellipse(lx, ly, s, s * 0.45, flip ? -0.6 : 0.6, 0, Math.PI * 2);
    ctx.fill();
  };
  leaf(cx - 9, cy - stemH * 0.55, 9, true);
  leaf(cx + 9 + wob, cy - stemH * 0.7, 9, false);
  if (stage >= 2) {
    leaf(cx - 13, cy - stemH * 0.8, 11, true);
    leaf(cx + 13 + wob, cy - stemH * 0.9, 11, false);
    leaf(cx + wob, cy - stemH - 4, 8, false);
  }
  if (stage >= 3) {
    // fruit buds, then full fruit
    const n = stage === 4 ? 5 : 3;
    const r = stage === 4 ? 8 : 5;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + seed;
      const fx = cx + wob + Math.cos(a) * 14;
      const fy = cy - stemH * 0.65 + Math.sin(a) * 8;
      ctx.fillStyle = i % 2 ? crop.fruit2 : crop.fruit;
      ctx.beginPath(); ctx.arc(fx, fy, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.arc(fx - r * 0.3, fy - r * 0.3, r * 0.3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = crop.leaf;
  }
  // The READY banner is drawn once per bed (in drawGarden), not per plant,
  // so three plants in a bed do not stamp three overlapping banners.
}

function drawWateringCan(ctx, x, y, pouring) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(pouring ? -0.5 : -0.15);
  // body
  ctx.fillStyle = '#4a7fb8';
  roundRect(ctx, -16, -12, 32, 24, 5); ctx.fill();
  ctx.strokeStyle = '#2c4f78'; ctx.lineWidth = 2; ctx.stroke();
  // spout
  ctx.fillStyle = '#6b9fd4';
  ctx.beginPath();
  ctx.moveTo(-14, -4); ctx.lineTo(-30, -14); ctx.lineTo(-26, -6); ctx.lineTo(-14, 4);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // rose head
  ctx.fillStyle = '#2c4f78';
  ctx.beginPath(); ctx.ellipse(-31, -12, 5, 7, 0.5, 0, Math.PI * 2); ctx.fill();
  // handle
  ctx.strokeStyle = '#2c4f78'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(8, -12, 9, Math.PI, 0); ctx.stroke();
  ctx.restore();
  if (pouring) {
    ctx.strokeStyle = 'rgba(120,180,255,0.85)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const dx = x - 38 - i * 3;
      ctx.beginPath(); ctx.moveTo(dx, y - 6); ctx.lineTo(dx - 4, y + 22 + i * 4); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(120,180,255,0.9)';
    for (let i = 0; i < 7; i++) {
      ctx.beginPath(); ctx.arc(x - 44 + i * 5, y + 30 + (i % 3) * 5, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawBasketIcon(ctx, x, y) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#b8874a';
  ctx.beginPath();
  ctx.moveTo(-16, -8); ctx.lineTo(16, -8); ctx.lineTo(12, 12); ctx.lineTo(-12, 12);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#7a5526'; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -8, 13, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#e04a2a';
  ctx.beginPath(); ctx.arc(-6, -10, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c94c';
  ctx.beginPath(); ctx.arc(5, -11, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawGarden(ctx, state, W, H) {
  const season = seasonOf(state.calendar);
  // ground
  ctx.fillStyle = SEASON_GROUND[season.id];
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = SEASON_SKY[season.id];
  ctx.fillRect(0, 0, W, 46);
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${season.icon} ${season.name} garden — day ${state.calendar.dayInSeason} of 7`, 24, 30);
  ctx.font = '14px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(state.calendar.weather === 'rain' ? '🌧 raining — soil drinking it in'
    : state.calendar.weather === 'snow' ? '❄ snow — only hardy crops grow'
    : state.calendar.weather === 'cloudy' ? '☁ cloudy — soil dries slowly' : '☀ sunny — water before dusk', W - 24, 30);
  ctx.textAlign = 'left';

  // beds
  state.garden.beds.forEach((bed, i) => {
    const r = bedRect(i);
    // wooden frame
    ctx.fillStyle = '#7a5526';
    roundRect(ctx, r.x - 5, r.y - 5, r.w + 10, r.h + 10, 9); ctx.fill();
    ctx.fillStyle = soilColor(bed.moisture);
    roundRect(ctx, r.x, r.y, r.w, r.h, 6); ctx.fill();
    // furrows
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 3;
    for (let f = 1; f <= 3; f++) {
      ctx.beginPath(); ctx.moveTo(r.x + 10, r.y + f * 30); ctx.lineTo(r.x + r.w - 10, r.y + f * 30); ctx.stroke();
    }
    if (i === state.hoverBed) {
      ctx.strokeStyle = '#ffd95e'; ctx.lineWidth = 3;
      roundRect(ctx, r.x - 5, r.y - 5, r.w + 10, r.h + 10, 9); ctx.stroke();
    }
    const crop = cropById(bed.cropId);
    if (crop) {
      const stage = stageOf(crop, bed.growthDays);
      // three little plants per bed so growth reads at a glance
      drawPlant(ctx, crop, stage, r.x + 42, r.y + 66, i * 3 + 1);
      drawPlant(ctx, crop, stage, r.x + 86, r.y + 59, i * 3 + 2);
      drawPlant(ctx, crop, stage, r.x + 128, r.y + 66, i * 3 + 3);
      if (stage === 4) {
        ctx.fillStyle = 'rgba(58,44,0,0.85)';
        roundRect(ctx, r.x + r.w - 76, r.y + 6, 68, 16, 5); ctx.fill();
        ctx.fillStyle = '#ffd95e';
        ctx.font = 'bold 11px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('★ READY ★', r.x + r.w - 42, r.y + 18);
        ctx.textAlign = 'left';
      }
      // crop label + growth bar
      ctx.fillStyle = 'rgba(20,30,16,0.78)';
      roundRect(ctx, r.x + 8, r.y + r.h - 34, r.w - 16, 26, 6); ctx.fill();
      ctx.fillStyle = '#f3ecd9';
      ctx.font = 'bold 13px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.fillText(crop.name, r.x + 14, r.y + r.h - 17);
      ctx.fillStyle = '#314d2a';
      ctx.fillRect(r.x + 92, r.y + r.h - 26, 62, 8);
      ctx.fillStyle = stage === 4 ? '#ffd95e' : '#8fce6b';
      ctx.fillRect(r.x + 92, r.y + r.h - 26, 62 * Math.min(1, bed.growthDays / crop.daysToGrow), 8);
    } else {
      ctx.fillStyle = 'rgba(243,236,217,0.55)';
      ctx.font = 'italic 13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('empty bed', r.x + r.w / 2, r.y + 62);
      ctx.textAlign = 'left';
    }
    // moisture meter
    ctx.fillStyle = 'rgba(20,30,16,0.7)';
    roundRect(ctx, r.x + 8, r.y + 6, 74, 15, 5); ctx.fill();
    ctx.fillStyle = bed.moisture >= 30 ? '#6bb8ff' : '#e8a33d';
    ctx.fillRect(r.x + 10, r.y + 8, 70 * (bed.moisture / 100), 11);
    ctx.fillStyle = '#fff';
    ctx.font = '10px Georgia, serif';
    ctx.fillText(`💧 ${Math.round(bed.moisture)}`, r.x + 14, r.y + 17);
    if (bed.moisture < 30 && crop) {
      ctx.fillStyle = '#ffd95e';
      ctx.font = 'bold 11px Georgia, serif';
      ctx.fillText('DRY — no growth', r.x + 10, r.y + 36);
    }
  });

  // fx sparkles
  if (state.fx) {
    const r = bedRect(state.fx.bed);
    ctx.fillStyle = state.fx.kind === 'water' ? 'rgba(120,180,255,0.9)' : 'rgba(255,217,94,0.95)';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + state.fx.t * 3;
      ctx.beginPath();
      ctx.arc(r.x + r.w / 2 + Math.cos(a) * 30, r.y + 50 + Math.sin(a) * 16, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // tool in hand follows the pointer
  if (state.mouse.inside) {
    if (state.tool === 'water') drawWateringCan(ctx, state.mouse.x + 24, state.mouse.y - 6, state.fx?.kind === 'water');
    else if (state.tool === 'harvest') drawBasketIcon(ctx, state.mouse.x + 22, state.mouse.y + 4);
    else if (state.tool === 'seed') {
      ctx.font = '22px serif';
      ctx.fillText('🌱', state.mouse.x + 12, state.mouse.y + 6);
    } else {
      ctx.font = '20px serif';
      ctx.fillText('⛏', state.mouse.x + 12, state.mouse.y + 6);
    }
  }

  // weather overlay
  if (state.calendar.weather === 'rain') {
    ctx.strokeStyle = 'rgba(160,200,255,0.5)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 40; i++) {
      const x = ((i * 97 + state.tick * 6) % W);
      const y = ((i * 61 + state.tick * 14) % H);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 12); ctx.stroke();
    }
  }
  if (state.calendar.weather === 'snow') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 36; i++) {
      const x = ((i * 83 + state.tick * 2) % W);
      const y = ((i * 53 + state.tick * 4) % H);
      ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill();
    }
  }
}
