// Модель корпусного шкафа: из параметров получает список деталей,
// фурнитуру и схему фасада для отрисовки.
//
// Конструкция: боковины стоят на полу, дно и крышка вкладные (между боковинами),
// цоколь спереди между боковинами, задняя стенка из ХДФ накладная,
// фасады накладные. Секции (columns) одинаковой ширины разделены перегородками.

import { MATERIALS, EDGES, HARDWARE, SLIDE_LENGTHS, DEFAULTS } from './materials.js';

const round1 = (v) => Math.round(v * 10) / 10;

export class SpecError extends Error {}

export function normalizeSpec(input = {}) {
  const spec = {
    name: input.name || 'Шкаф',
    width: Number(input.width),
    height: Number(input.height),
    depth: Number(input.depth),
    plinth: input.plinth === undefined ? DEFAULTS.plinth : Number(input.plinth),
    bodyMaterial: input.bodyMaterial || DEFAULTS.bodyMaterial,
    facadeMaterial: input.facadeMaterial || DEFAULTS.facadeMaterial,
    backMaterial: input.backMaterial || DEFAULTS.backMaterial,
    facadeGap: input.facadeGap === undefined ? DEFAULTS.facadeGap : Number(input.facadeGap),
    columns: (input.columns && input.columns.length ? input.columns : [{}]).map((c) => ({
      shelves: Number(c.shelves ?? 0),
      drawers: Number(c.drawers ?? 0),
      drawerHeight: Number(c.drawerHeight ?? DEFAULTS.drawerHeight),
      doors: Number(c.doors ?? 1),
      rod: Boolean(c.rod),
    })),
  };
  validateSpec(spec);
  return spec;
}

function validateSpec(s) {
  const errors = [];
  const range = (v, min, max, label) => {
    if (!Number.isFinite(v) || v < min || v > max) errors.push(`${label}: от ${min} до ${max} мм`);
  };
  range(s.width, 200, 2780, 'Ширина');
  range(s.height, 200, 2780, 'Высота');
  range(s.depth, 150, 900, 'Глубина');
  range(s.plinth, 0, 200, 'Цоколь');
  for (const key of ['bodyMaterial', 'facadeMaterial', 'backMaterial']) {
    if (!MATERIALS[s[key]]) errors.push(`Неизвестный материал: ${s[key]}`);
  }
  if (s.columns.length > 10) errors.push('Не больше 10 секций');
  s.columns.forEach((c, i) => {
    const n = `Секция ${i + 1}`;
    if (!Number.isInteger(c.shelves) || c.shelves < 0 || c.shelves > 20) errors.push(`${n}: полок от 0 до 20`);
    if (!Number.isInteger(c.drawers) || c.drawers < 0 || c.drawers > 10) errors.push(`${n}: ящиков от 0 до 10`);
    if (![0, 1, 2].includes(c.doors)) errors.push(`${n}: дверей 0, 1 или 2`);
    if (c.drawers > 0) range(c.drawerHeight, 100, 600, `${n}: высота ящика`);
  });
  if (errors.length) throw new SpecError(errors.join('; '));

  const t = MATERIALS[s.bodyMaterial].thickness;
  const n = s.columns.length;
  const colW = (s.width - (n + 1) * t) / n;
  if (colW < 150) errors.push(`Секции слишком узкие: ${round1(colW)} мм (минимум 150)`);
  const innerH = s.height - s.plinth - 2 * t;
  s.columns.forEach((c, i) => {
    if (c.drawers * c.drawerHeight > s.height - s.plinth - 50) {
      errors.push(`Секция ${i + 1}: ящики не помещаются по высоте`);
    }
  });
  if (innerH < 100) errors.push('Слишком маленькая внутренняя высота');
  if (errors.length) throw new SpecError(errors.join('; '));
}

function hingesFor(doorHeight) {
  if (doorHeight <= 900) return 2;
  if (doorHeight <= 1600) return 3;
  if (doorHeight <= 2000) return 4;
  return 5;
}

function pickSlide(depth) {
  const fit = SLIDE_LENGTHS.filter((l) => l <= depth - 30);
  return fit.length ? fit[fit.length - 1] : null;
}

// Размер детали «в распил»: готовый размер минус толщина кромки.
function cutSize(length, width, edges) {
  const th = (e) => (e ? EDGES[e].thickness : 0);
  return {
    cutLength: round1(length - th(edges.w1) - th(edges.w2)),
    cutWidth: round1(width - th(edges.l1) - th(edges.l2)),
  };
}

export function buildCabinet(input) {
  const spec = normalizeSpec(input);
  const body = MATERIALS[spec.bodyMaterial];
  const t = body.thickness;
  const { width: W, height: H, depth: D, plinth: P, facadeGap: gap } = spec;
  const n = spec.columns.length;
  const colW = round1((W - (n + 1) * t) / n);
  const innerW = W - 2 * t;
  const innerH = H - P - 2 * t;
  const y0 = P + t; // низ внутреннего пространства
  const y1 = H - t; // верх внутреннего пространства

  const parts = [];
  const hardware = {};
  const warnings = [];
  const layout = []; // прямоугольники вида спереди: x, y от левого нижнего угла

  const addHw = (code, qty, note) => {
    if (qty <= 0) return;
    const key = note ? `${code}:${note}` : code;
    hardware[key] ??= { code, ...HARDWARE[code], note: note || '', qty: 0 };
    hardware[key].qty += qty;
  };
  const addPart = (p) => {
    const edges = { l1: null, l2: null, w1: null, w2: null, ...p.edges };
    parts.push({ ...p, edges, ...cutSize(p.length, p.width, edges) });
  };
  const confirmatsPerJoint = D > 400 ? 3 : 2;

  // Корпус
  addPart({ name: 'Боковина', material: body.id, length: H, width: D, qty: 2, edges: { l1: '2', w1: '0.4' } });
  addPart({ name: 'Крышка', material: body.id, length: innerW, width: D, qty: 1, edges: { l1: '2' } });
  addPart({ name: 'Дно', material: body.id, length: innerW, width: D, qty: 1, edges: { l1: '2' } });
  addHw('confirmat', 4 * confirmatsPerJoint);
  layout.push({ kind: 'side', x: 0, y: 0, w: t, h: H }, { kind: 'side', x: W - t, y: 0, w: t, h: H });
  layout.push({ kind: 'panel', x: t, y: H - t, w: innerW, h: t }, { kind: 'panel', x: t, y: P, w: innerW, h: t });

  if (P > 0) {
    addPart({ name: 'Цоколь', material: body.id, length: innerW, width: P, qty: 1, edges: { l1: '0.4' } });
    addHw('confirmat', 4);
    layout.push({ kind: 'plinth', x: t, y: 0, w: innerW, h: P });
  }

  if (n > 1) {
    addPart({ name: 'Перегородка', material: body.id, length: innerH, width: D, qty: n - 1, edges: { l1: '2' } });
    addHw('confirmat', (n - 1) * 2 * confirmatsPerJoint);
  }

  const back = MATERIALS[spec.backMaterial];
  // Если задняя стенка шире листа, делим её на равные части (стык — на перегородке или рейке)
  const backW = W - 4;
  const maxBackW = back.sheetWidth - 2 * DEFAULTS.trim;
  const backPieces = Math.ceil(backW / maxBackW);
  addPart({ name: 'Задняя стенка', material: back.id, length: H - P - 4, width: round1(backW / backPieces), qty: backPieces });
  if (backPieces > 1) warnings.push(`Задняя стенка разделена на ${backPieces} части: стык нужно сделать на перегородке или рейке`);

  // Секции
  const facadeH = H - P; // фасады закрывают корпус от низа дна до верха крышки
  const span = W / n; // ширина фасадной зоны одной секции
  const facade = MATERIALS[spec.facadeMaterial];
  const slide = pickSlide(D);

  spec.columns.forEach((c, i) => {
    const x0 = t + i * (colW + t);
    if (i > 0) layout.push({ kind: 'partition', x: x0 - t, y: y0, w: t, h: innerH });
    const label = n > 1 ? ` (секция ${i + 1})` : '';

    // Ящики снизу
    const drawerZone = c.drawers * c.drawerHeight;
    let zoneBottom = y0;
    if (c.drawers > 0) {
      if (!slide) {
        warnings.push(`Секция ${i + 1}: глубина ${D} мм мала для направляющих, ящики пропущены`);
      } else {
        const boxW = round1(colW - 2 * DEFAULTS.slideClearance);
        const boxH = c.drawerHeight - 60;
        addPart({ name: `Фасад ящика${label}`, material: facade.id, length: c.drawerHeight - gap, width: round1(span - gap), qty: c.drawers, edges: { l1: '2', l2: '2', w1: '2', w2: '2' } });
        addPart({ name: `Ящик: боковина${label}`, material: body.id, length: slide, width: boxH, qty: 2 * c.drawers, edges: { l1: '0.4' } });
        addPart({ name: `Ящик: перед/зад${label}`, material: body.id, length: round1(boxW - 2 * t), width: boxH, qty: 2 * c.drawers, edges: { l1: '0.4' } });
        addPart({ name: `Ящик: дно${label}`, material: DEFAULTS.drawerBottomMaterial, length: slide, width: boxW, qty: c.drawers });
        addHw('slides', c.drawers, `${slide} мм`);
        addHw('handle', c.drawers);
        addHw('confirmat', c.drawers * 4 * 2);
        for (let k = 0; k < c.drawers; k++) {
          layout.push({ kind: 'drawer', x: i * span + gap / 2, y: P + k * c.drawerHeight + gap / 2, w: span - gap, h: c.drawerHeight - gap });
        }
        // Фиксированная полка над ящиками, если выше есть пространство
        if (drawerZone < facadeH - 100) {
          addPart({ name: `Полка над ящиками${label}`, material: body.id, length: colW, width: D - DEFAULTS.shelfSetback, qty: 1, edges: { l1: '2' } });
          addHw('confirmat', 2 * 2);
          zoneBottom = P + drawerZone + t / 2;
          layout.push({ kind: 'panel', x: x0, y: zoneBottom - t, w: colW, h: t });
        } else {
          zoneBottom = y1;
        }
      }
    }

    // Полки и штанга
    const freeH = y1 - zoneBottom;
    if (c.shelves > 0) {
      const shelfLen = round1(colW - DEFAULTS.shelfClearance);
      addPart({ name: `Полка${label}`, material: body.id, length: shelfLen, width: D - DEFAULTS.shelfSetback, qty: c.shelves, edges: { l1: '2' } });
      addHw('shelfSupport', 4 * c.shelves);
    }
    const shelfYs = [];
    if (c.rod) {
      // Полки сверху с шагом 350 мм, штанга под нижней из них
      for (let k = 1; k <= c.shelves; k++) shelfYs.push(y1 - 350 * k);
      const rodY = (c.shelves ? y1 - 350 * c.shelves : y1) - 70;
      if (rodY - zoneBottom < 800) warnings.push(`Секция ${i + 1}: под штангой меньше 800 мм`);
      if (c.shelves && y1 - 350 * c.shelves < zoneBottom) warnings.push(`Секция ${i + 1}: полки не помещаются над штангой`);
      addHw('rod', 1, `${round1(colW - 2)} мм`);
      addHw('rodHolder', 2);
      layout.push({ kind: 'rod', x: x0, y: rodY, w: colW, h: 25 });
    } else {
      const step = (freeH - c.shelves * t) / (c.shelves + 1);
      for (let k = 1; k <= c.shelves; k++) shelfYs.push(zoneBottom + k * step + (k - 1) * t);
      if (c.shelves && step < 150) warnings.push(`Секция ${i + 1}: расстояние между полками ${Math.round(step)} мм`);
    }
    shelfYs.forEach((y) => layout.push({ kind: 'shelf', x: x0 + 1, y, w: colW - 2, h: t }));

    // Двери над ящиками
    if (c.doors > 0 && drawerZone < facadeH - 100) {
      const doorH = round1(facadeH - drawerZone - gap);
      const doorW = round1(span / c.doors - gap);
      addPart({ name: `Дверь${label}`, material: facade.id, length: doorH, width: doorW, qty: c.doors, edges: { l1: '2', l2: '2', w1: '2', w2: '2' } });
      addHw('hinge', hingesFor(doorH) * c.doors);
      addHw('handle', c.doors);
      if (doorW > 600) warnings.push(`Секция ${i + 1}: дверь шире 600 мм (${doorW} мм)`);
      for (let k = 0; k < c.doors; k++) {
        layout.push({ kind: 'door', x: i * span + k * (span / c.doors) + gap / 2, y: P + drawerZone + gap / 2, w: doorW, h: doorH, hinge: c.doors === 2 ? (k === 0 ? 'left' : 'right') : 'left' });
      }
    }
  });

  return {
    spec,
    dimensions: { width: W, height: H, depth: D, columnWidth: colW, innerHeight: innerH },
    parts: mergeParts(parts),
    hardware: Object.values(hardware),
    layout,
    warnings,
  };
}

// Объединяет одинаковые детали и нумерует их.
function mergeParts(parts) {
  const map = new Map();
  for (const p of parts) {
    const key = [p.name.replace(/ \(секция \d+\)$/, ''), p.material, p.length, p.width, p.edges.l1, p.edges.l2, p.edges.w1, p.edges.w2].join('|');
    if (map.has(key)) {
      const m = map.get(key);
      m.qty += p.qty;
      if (m.name !== p.name) m.name = m.name.replace(/ \(секция \d+\)$/, '');
    } else {
      map.set(key, { ...p });
    }
  }
  return [...map.values()].map((p, i) => ({ id: `D${i + 1}`, ...p }));
}
