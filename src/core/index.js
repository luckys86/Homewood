// Публичный API ядра. Работает и в Node.js, и в браузере (без зависимостей).

import { buildCabinet } from './cabinet.js';
import { cutAll } from './cutting.js';
import { edgeTotals, estimate } from './estimate.js';
import { MATERIALS } from './materials.js';

export { buildCabinet, normalizeSpec, SpecError } from './cabinet.js';
export { cutAll, packMaterial } from './cutting.js';
export { edgeTotals, estimate } from './estimate.js';
export { MATERIALS, EDGES, HARDWARE, DEFAULTS } from './materials.js';
export { PRODUCT_TYPES, MOUNTS } from './types.js';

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
