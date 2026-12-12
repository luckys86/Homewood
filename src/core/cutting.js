// Раскрой листовых материалов: алгоритм MaxRects (Best Short Side Fit)
// с учётом ширины пропила и обпила кромок листа.

import { MATERIALS, DEFAULTS } from './materials.js';

class Bin {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.free = [{ x: 0, y: 0, w, h }];
    this.used = [];
  }

  findPosition(w, h, allowRotate) {
    let best = null;
    const tryFit = (rw, rh, rotated) => {
      for (const f of this.free) {
        if (rw <= f.w && rh <= f.h) {
          const shortSide = Math.min(f.w - rw, f.h - rh);
          const longSide = Math.max(f.w - rw, f.h - rh);
          if (!best || shortSide < best.shortSide || (shortSide === best.shortSide && longSide < best.longSide)) {
            best = { x: f.x, y: f.y, w: rw, h: rh, rotated, shortSide, longSide };
          }
        }
      }
    };
    tryFit(w, h, false);
    if (allowRotate && w !== h) tryFit(h, w, true);
    return best;
  }

  place(rect) {
    const next = [];
    for (const f of this.free) {
      if (!intersects(f, rect)) {
        next.push(f);
        continue;
      }
      if (rect.x > f.x) next.push({ x: f.x, y: f.y, w: rect.x - f.x, h: f.h });
      if (rect.x + rect.w < f.x + f.w) next.push({ x: rect.x + rect.w, y: f.y, w: f.x + f.w - rect.x - rect.w, h: f.h });
      if (rect.y > f.y) next.push({ x: f.x, y: f.y, w: f.w, h: rect.y - f.y });
      if (rect.y + rect.h < f.y + f.h) next.push({ x: f.x, y: rect.y + rect.h, w: f.w, h: f.y + f.h - rect.y - rect.h });
    }
    // Убираем свободные области, вложенные в другие
    this.free = next.filter((a, i) => !next.some((b, j) => j !== i && contains(b, a) && (!contains(a, b) || j < i)));
    this.used.push(rect);
  }
}

const intersects = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const contains = (a, b) => b.x >= a.x && b.y >= a.y && b.x + b.w <= a.x + a.w && b.y + b.h <= a.y + a.h;

/**
 * Раскладывает детали одного материала по листам.
 * @param {Array} parts детали с полями id, name, cutLength, cutWidth, qty
 * @param {object} material материал из MATERIALS
 */
export function packMaterial(parts, material, opts = {}) {
  const kerf = opts.kerf ?? DEFAULTS.kerf;
  const trim = opts.trim ?? DEFAULTS.trim;
  const usableL = material.sheetLength - 2 * trim;
  const usableW = material.sheetWidth - 2 * trim;
  const allowRotate = !material.grain;

  const items = [];
  for (const p of parts) {
    for (let k = 0; k < p.qty; k++) items.push({ id: p.id, name: p.name, l: p.cutLength, w: p.cutWidth });
  }
  items.sort((a, b) => Math.max(b.l, b.w) - Math.max(a.l, a.w) || b.l * b.w - a.l * a.w);

  const sheets = [];
  const unplaced = [];
  for (const it of items) {
    // Деталь занимает место вместе с пропилом справа и сверху.
    const w = it.l + kerf;
    const h = it.w + kerf;
    const fitsSheet = (it.l <= usableL && it.w <= usableW) || (allowRotate && it.w <= usableL && it.l <= usableW);
    if (!fitsSheet) {
      unplaced.push(it);
      continue;
    }
    let placed = false;
    for (const s of sheets) {
      const pos = s.bin.findPosition(w, h, allowRotate);
      if (pos) {
        s.bin.place(pos);
        s.placements.push(toPlacement(it, pos, trim, kerf));
        placed = true;
        break;
      }
    }
    if (!placed) {
      const bin = new Bin(usableL + kerf, usableW + kerf);
      const pos = bin.findPosition(w, h, allowRotate);
      bin.place(pos);
      sheets.push({ bin, placements: [toPlacement(it, pos, trim, kerf)] });
    }
  }

  const sheetArea = material.sheetLength * material.sheetWidth;
  const result = sheets.map((s, i) => {
    const used = s.placements.reduce((sum, p) => sum + p.length * p.width, 0);
    return {
      index: i + 1,
      length: material.sheetLength,
      width: material.sheetWidth,
      placements: s.placements,
      usage: Math.round((used / sheetArea) * 1000) / 10,
    };
  });
  const partsArea = items.reduce((s, it) => s + it.l * it.w, 0) / 1e6;
  return { material: material.id, materialName: material.name, sheets: result, unplaced, partsArea: Math.round(partsArea * 1000) / 1000 };
}

function toPlacement(it, pos, trim, kerf) {
  return {
    id: it.id,
    name: it.name,
    x: pos.x + trim,
    y: pos.y + trim,
    length: pos.w - kerf, // размер по длине листа
    width: pos.h - kerf, // размер по ширине листа
    rotated: pos.rotated,
  };
}

export function cutAll(parts, opts = {}) {
  const byMaterial = new Map();
  for (const p of parts) {
    if (!byMaterial.has(p.material)) byMaterial.set(p.material, []);
    byMaterial.get(p.material).push(p);
  }
  return [...byMaterial.entries()].map(([id, list]) => packMaterial(list, MATERIALS[id], opts));
}
