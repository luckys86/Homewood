#!/usr/bin/env node
// Расчёт изделия из JSON-файла в консоли.
// Использование: node src/cli.js examples/wardrobe.json [--json result.json]

import { readFile, writeFile } from 'node:fs/promises';
import { calculate, SpecError, PRODUCT_TYPES, MOUNTS } from './core/index.js';

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--') && args[args.indexOf(a) - 1] !== '--json');
const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);

if (!file) {
  console.error('Использование: homewood <spec.json> [--json result.json]');
  process.exit(1);
}

try {
  const spec = JSON.parse(await readFile(file, 'utf8'));
  const r = calculate(spec);
  const fmt = (n) => n.toLocaleString('ru-RU');

  console.log(`\n${r.spec.name} (${PRODUCT_TYPES[r.spec.type].name}, ${MOUNTS[r.spec.mount].toLowerCase()}): ${r.spec.width}×${r.spec.height}×${r.spec.depth} мм, секций: ${r.spec.columns.length}\n`);
  console.log('Раскрой:');
  for (const c of r.cutting) {
    console.log(`  ${c.materialName}: листов ${c.sheets.length} (${c.sheets.map((s) => s.usage + '%').join(', ')}), площадь деталей ${c.partsArea} м²`);
  }
  console.log('\nСмета:');
  console.table(r.cost.lines.map((l) => ({ Группа: l.group, Позиция: l.name, 'Кол.': `${l.qty} ${l.unit}`, Сумма: fmt(l.total) })));
  console.log(`Итого: ${fmt(r.cost.total)} ₽`);
  if (r.warnings.length) console.log('\nПредупреждения:\n  ' + r.warnings.join('\n  '));

  const json = opt('--json');
  if (json) {
    await writeFile(json, JSON.stringify(r, null, 2));
    console.log(`\nПолный расчёт сохранён: ${json}`);
  }
} catch (err) {
  console.error(err instanceof SpecError ? `Ошибка в параметрах: ${err.message}` : err.message);
  process.exit(1);
}
