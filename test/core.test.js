import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCabinet, calculate, packMaterial, SpecError, MATERIALS, PRODUCT_TYPES } from '../src/core/index.js';

const find = (r, name) => r.parts.find((p) => p.name === name);

test('простой шкаф: размеры корпусных деталей', () => {
  const r = buildCabinet({ width: 800, height: 2000, depth: 500, plinth: 80, columns: [{ shelves: 3, doors: 2 }] });
  assert.deepEqual([find(r, 'Боковина').length, find(r, 'Боковина').width, find(r, 'Боковина').qty], [2000, 500, 2]);
  assert.equal(find(r, 'Крышка').length, 800 - 32);
  assert.equal(find(r, 'Дно').length, 768);
  assert.equal(find(r, 'Цоколь').width, 80);
  assert.equal(find(r, 'Полка').qty, 3);
  assert.equal(find(r, 'Полка').length, 768 - 2);
  const door = find(r, 'Дверь');
  assert.equal(door.qty, 2);
  assert.equal(door.length, 2000 - 80 - 3);
  assert.equal(door.width, 400 - 3);
  // кромка 2 мм по периметру двери уменьшает размер в распил на 4 мм
  assert.equal(door.cutLength, door.length - 4);
  assert.equal(door.cutWidth, door.width - 4);
  assert.equal(r.parts.find((p) => p.name === 'Перегородка'), undefined);
});

test('перегородки и ширина секций', () => {
  const r = buildCabinet({ width: 1600, height: 2400, depth: 600, columns: [{}, {}, {}] });
  assert.equal(find(r, 'Перегородка').qty, 2);
  assert.equal(r.dimensions.columnWidth, (1600 - 4 * 16) / 3);
});

test('ящики: направляющие по глубине и фурнитура', () => {
  const r = buildCabinet({ width: 600, height: 900, depth: 500, columns: [{ drawers: 3, doors: 0 }] });
  assert.equal(find(r, 'Фасад ящика').qty, 3);
  assert.equal(find(r, 'Ящик: боковина').length, 450);
  assert.equal(find(r, 'Ящик: боковина').qty, 6);
  const slides = r.hardware.find((h) => h.code === 'slides');
  assert.equal(slides.qty, 3);
  assert.equal(slides.note, '450 мм');
});

test('петли зависят от высоты двери', () => {
  const low = buildCabinet({ width: 500, height: 800, depth: 400, plinth: 0, columns: [{ doors: 1 }] });
  const tall = buildCabinet({ width: 500, height: 2400, depth: 400, columns: [{ doors: 1 }] });
  assert.equal(low.hardware.find((h) => h.code === 'hinge').qty, 2);
  assert.equal(tall.hardware.find((h) => h.code === 'hinge').qty, 5);
});

test('ошибки в параметрах', () => {
  assert.throws(() => buildCabinet({ width: 100, height: 2000, depth: 500 }), SpecError);
  assert.throws(() => buildCabinet({ width: 400, height: 2000, depth: 500, columns: [{}, {}, {}] }), /узкие/);
  assert.throws(() => buildCabinet({ width: 800, height: 2000, depth: 500, bodyMaterial: 'дуб' }), /материал/);
});

test('раскрой: все детали внутри листа и не пересекаются', () => {
  const r = calculate({ width: 2400, height: 2400, depth: 600, columns: [{ shelves: 5 }, { shelves: 5, drawers: 4 }, { rod: true, shelves: 1 }, { shelves: 6 }] });
  for (const c of r.cutting) {
    assert.equal(c.unplaced.length, 0);
    const m = MATERIALS[c.material];
    const totalQty = r.parts.filter((p) => p.material === c.material).reduce((s, p) => s + p.qty, 0);
    assert.equal(c.sheets.reduce((s, sh) => s + sh.placements.length, 0), totalQty);
    for (const s of c.sheets) {
      for (const p of s.placements) {
        assert.ok(p.x >= 10 && p.y >= 10, 'учтён обпил');
        assert.ok(p.x + p.length <= m.sheetLength - 10 + 0.01 && p.y + p.width <= m.sheetWidth - 10 + 0.01, 'внутри листа');
      }
      for (let i = 0; i < s.placements.length; i++) {
        for (let j = i + 1; j < s.placements.length; j++) {
          const a = s.placements[i];
          const b = s.placements[j];
          const overlap = a.x < b.x + b.length + 4 - 0.01 && b.x < a.x + a.length + 4 - 0.01 && a.y < b.y + b.width + 4 - 0.01 && b.y < a.y + a.width + 4 - 0.01;
          assert.ok(!overlap, `детали ${a.id} и ${b.id} пересекаются с учётом пропила`);
        }
      }
    }
  }
});

test('раскрой: деталь больше листа попадает в unplaced', () => {
  const res = packMaterial([{ id: 'X', name: 'Огромная', cutLength: 3000, cutWidth: 2100, qty: 1 }], MATERIALS.ldsp16);
  assert.equal(res.sheets.length, 0);
  assert.equal(res.unplaced.length, 1);
});

test('смета', () => {
  const r = calculate({ width: 800, height: 2000, depth: 500, columns: [{ shelves: 3, doors: 2 }] });
  assert.ok(r.cost.total > 0);
  assert.equal(r.cost.total, r.cost.lines.reduce((s, l) => s + l.total, 0));
});

test('широкая задняя стенка делится на части', () => {
  const r = buildCabinet({ width: 2400, height: 2400, depth: 600, columns: [{}, {}, {}, {}] });
  const back = find(r, 'Задняя стенка');
  assert.equal(back.qty, 2);
  assert.equal(back.width, (2400 - 4) / 2);
  assert.ok(r.warnings.some((w) => w.includes('Задняя стенка')));
  assert.throws(() => buildCabinet({ width: 2900, height: 2000, depth: 500 }), /Ширина/);
});

test('все типы изделий считаются со стартовыми параметрами', () => {
  for (const id of Object.keys(PRODUCT_TYPES)) {
    const r = calculate({ type: id });
    assert.equal(r.spec.type, id);
    assert.ok(r.cost.total > 0, id);
    assert.ok(r.cutting.every((c) => c.unplaced.length === 0), id);
  }
  assert.throws(() => buildCabinet({ type: 'стол' }), /тип изделия/);
});

test('шкаф-купе: раздвижные двери, наполнение отодвинуто от фасада', () => {
  const r = buildCabinet({ type: 'coupe', width: 1800, height: 2400, depth: 600, plinth: 80, slidingDoors: 2, columns: [{ shelves: 2, doors: 2 }, { shelves: 3 }] });
  assert.equal(r.hardware.find((h) => h.code === 'hinge'), undefined);
  assert.equal(find(r, 'Дверь'), undefined);
  const innerW = 1800 - 32;
  const doorW = (innerW + 26) / 2;
  assert.equal(r.hardware.find((h) => h.code === 'coupeDoorKit').qty, 2);
  assert.equal(r.hardware.find((h) => h.code === 'coupeRailTop').qty, 1.8);
  assert.equal(find(r, 'Наполнение двери купе').width, doorW - 30);
  assert.equal(find(r, 'Перегородка').width, 600 - 100);
  assert.equal(find(r, 'Полка').width, 600 - 100 - 10);
  assert.equal(find(r, 'Боковина').width, 600);
  assert.equal(r.layout.filter((e) => e.kind === 'slide').length, 2);
  assert.throws(() => buildCabinet({ type: 'coupe', slidingDoors: 1 }), /купе/);
});

test('тумба СУ: царги вместо крышки, без задней стенки, подвесная', () => {
  const r = buildCabinet({ type: 'vanity', width: 600, height: 550, depth: 450, plinth: 80 });
  assert.equal(find(r, 'Крышка'), undefined);
  assert.equal(find(r, 'Задняя стенка'), undefined);
  assert.equal(find(r, 'Цоколь'), undefined, 'подвесная — цоколь не нужен');
  assert.equal(r.spec.plinth, 0);
  assert.equal(find(r, 'Царга передняя').width, 100);
  assert.equal(find(r, 'Царга задняя').length, 600 - 32);
  assert.equal(r.hardware.find((h) => h.code === 'hanger').qty, 2);
  assert.equal(find(r, 'Дверь').length, 550 - 3);
});

test('шкаф над инсталляцией и тумба ТВ', () => {
  const inst = buildCabinet({ type: 'installation' });
  assert.equal(inst.spec.mount, 'wall');
  assert.equal(find(inst, 'Боковина').width, 200);
  assert.ok(find(inst, 'Задняя стенка'));
  const tv = buildCabinet({ type: 'tv' });
  assert.equal(tv.spec.mount, 'floor');
  assert.equal(find(tv, 'Цоколь').width, 60);
  assert.equal(tv.hardware.find((h) => h.code === 'hanger'), undefined);
  const tvWall = buildCabinet({ type: 'tv', mount: 'wall' });
  assert.equal(find(tvWall, 'Цоколь'), undefined);
});
