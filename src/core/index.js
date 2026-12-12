// Публичный API ядра. Работает и в Node.js, и в браузере (без зависимостей).

import { buildCabinet } from './cabinet.js';
import { cutAll } from './cutting.js';
import { edgeTotals, estimate } from './estimate.js';
import { MATERIALS } from './materials.js';

export { buildCabinet, normalizeSpec, SpecError } from './cabinet.js';
export { cutAll, packMaterial } from './cutting.js';
export { edgeTotals, estimate } from './estimate.js';
export { MATERIALS, EDGES, HARDWARE, DEFAULTS } from './materials.js';

/** Полный расчёт изделия: детали, кромка, фурнитура, раскрой, смета. */
export function calculate(spec, opts = {}) {
  const cabinet = buildCabinet(spec);
  const cutting = cutAll(cabinet.parts, opts);
  const edges = edgeTotals(cabinet.parts);
  const cost = estimate({ cutting, edges, hardware: cabinet.hardware });
  for (const c of cutting) {
    if (c.unplaced.length) {
      cabinet.warnings.push(`${c.materialName}: ${c.unplaced.length} дет. не помещаются на лист`);
    }
  }
  return { ...cabinet, cutting, edges, cost };
}

const CSV_HEADER = ['№', 'Деталь', 'Материал', 'Длина', 'Ширина', 'Кол-во', 'Длина в распил', 'Ширина в распил', 'Кромка Д1', 'Кромка Д2', 'Кромка Ш1', 'Кромка Ш2'];

/** Деталировка в CSV (разделитель «;», удобно открывать в Excel). */
export function partsToCsv(parts) {
  const esc = (v) => {
    const s = String(v ?? '');
    return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const rows = parts.map((p) => [p.id, p.name, MATERIALS[p.material].name, p.length, p.width, p.qty, p.cutLength, p.cutWidth, p.edges.l1, p.edges.l2, p.edges.w1, p.edges.w2]);
  return [CSV_HEADER, ...rows].map((r) => r.map(esc).join(';')).join('\n') + '\n';
}
