// Input: mouse on the canvas (hover + click a bed) and keyboard shortcuts
// for tools, seed choice, ending the day and selling the basket.

import { bedIndexAt } from './render.js';
import { CROPS } from './crops.js';

export function attachInput(canvas, state, handlers) {
  const toLocal = (ev) => {
    const r = canvas.getBoundingClientRect();
    return { x: (ev.clientX - r.left) * (canvas.width / r.width), y: (ev.clientY - r.top) * (canvas.height / r.height) };
  };

  canvas.addEventListener('mousemove', (ev) => {
    const p = toLocal(ev);
    state.mouse = { x: p.x, y: p.y, inside: true };
    state.hoverBed = bedIndexAt(p.x, p.y);
  });
  canvas.addEventListener('mouseleave', () => {
    state.mouse.inside = false;
    state.hoverBed = -1;
  });
  canvas.addEventListener('click', (ev) => {
    const p = toLocal(ev);
    const idx = bedIndexAt(p.x, p.y);
    if (idx >= 0) handlers.clickBed(idx);
  });

  window.addEventListener('keydown', (ev) => {
    const k = ev.key.toLowerCase();
    if (k === ' ' || k === 'enter') { ev.preventDefault(); handlers.endDay(); }
    else if (k === 'w') handlers.setTool('water');
    else if (k === 'h') handlers.setTool('harvest');
    else if (k === 'x') handlers.setTool('clear');
    else if (k === 'p') handlers.setTool('seed');
    else if (k === 's') handlers.sellAll();
    else if (k >= '1' && k <= String(CROPS.length)) handlers.pickSeed(CROPS[Number(k) - 1].id);
  });
}
