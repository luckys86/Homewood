// Подсчёт кромки и сметы.

import { MATERIALS, EDGES } from './materials.js';

export function edgeTotals(parts) {
  const totals = {};
  for (const p of parts) {
    const add = (type, len) => {
      if (!type) return;
      totals[type] = (totals[type] || 0) + len * p.qty;
    };
    add(p.edges.l1, p.length);
    add(p.edges.l2, p.length);
    add(p.edges.w1, p.width);
    add(p.edges.w2, p.width);
  }
  // +10% на технологические отходы, в метрах
  return Object.entries(totals).map(([type, mm]) => {
    const meters = Math.ceil((mm / 1000) * 1.1 * 10) / 10;
    return { type, name: EDGES[type].name, meters, price: EDGES[type].pricePerMeter, total: Math.round(meters * EDGES[type].pricePerMeter) };
  });
}

export function estimate({ cutting, edges, hardware }) {
  const lines = [];
  for (const c of cutting) {
    const m = MATERIALS[c.material];
    const qty = c.sheets.length;
    lines.push({ group: 'Материалы', name: m.name, unit: 'лист', qty, price: m.pricePerSheet, total: qty * m.pricePerSheet });
  }
  for (const e of edges) {
    lines.push({ group: 'Кромка', name: e.name, unit: 'м', qty: e.meters, price: e.price, total: e.total });
  }
  for (const h of hardware) {
    const name = h.note ? `${h.name}, ${h.note}` : h.name;
    lines.push({ group: 'Фурнитура', name, unit: h.unit, qty: h.qty, price: h.price, total: Math.round(h.qty * h.price) });
  }
  const total = lines.reduce((s, l) => s + l.total, 0);
  return { lines, total };
}
