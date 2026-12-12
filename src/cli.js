#!/usr/bin/env node
// Расчёт изделия из JSON-файла в консоли.
// Использование: node src/cli.js examples/wardrobe.json [--csv parts.csv] [--json result.json]

import { readFile, writeFile } from 'node:fs/promises';
import { calculate, partsToCsv, MATERIALS, SpecError } from './core/index.js';

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--') && !['--csv', '--json'].includes(args[args.indexOf(a) - 1]));
const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);

if (!file) {
  console.error('Использование: homewood <spec.json> [--csv parts.csv] [--json result.json]');
  process.exit(1);
}

try {
  const spec = JSON.parse(await readFile(file, 'utf8'));
  const r = calculate(spec);
  const fmt = (n) => n.toLocaleString('ru-RU');

  console.log(`\n${r.spec.name}: ${r.spec.width}×${r.spec.height}×${r.spec.depth} мм, секций: ${r.spec.columns.length}\n`);
  console.log('Детали:');
  console.table(r.parts.map((p) => ({ '№': p.id, Деталь: p.name, Материал: MATERIALS[p.material].name, 'Д×Ш': `${p.length}×${p.width}`, 'В распил': `${p.cutLength}×${p.cutWidth}`, 'Кол.': p.qty })));
  console.log('Раскрой:');
  for (const c of r.cutting) {
    console.log(`  ${c.materialName}: листов ${c.sheets.length} (${c.sheets.map((s) => s.usage + '%').join(', ')}), площадь деталей ${c.partsArea} м²`);
  }
  console.log('\nСмета:');
  console.table(r.cost.lines.map((l) => ({ Группа: l.group, Позиция: l.name, 'Кол.': `${l.qty} ${l.unit}`, Сумма: fmt(l.total) })));
  console.log(`Итого: ${fmt(r.cost.total)} ₽`);
  if (r.warnings.length) console.log('\nПредупреждения:\n  ' + r.warnings.join('\n  '));

  const csv = opt('--csv');
  if (csv) {
    await writeFile(csv, '﻿' + partsToCsv(r.parts));
    console.log(`\nДеталировка сохранена: ${csv}`);
  }
  const json = opt('--json');
  if (json) {
    await writeFile(json, JSON.stringify(r, null, 2));
    console.log(`Полный расчёт сохранён: ${json}`);
  }
} catch (err) {
  console.error(err instanceof SpecError ? `Ошибка в параметрах: ${err.message}` : err.message);
  process.exit(1);
}
