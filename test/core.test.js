import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PRODUCT_TYPES, getType, isHttpUrl, isAsked, visibleSections, validateAnswers, cleanAnswers, UTILITY_KINDS, describeUtility, defaultGrid, setColumns, setRows, toggleCell, describeGrid } from '../src/core/index.js';

const full = { leftWall: true, leftWallLength: 600, backWallWidth: 2400, rightWall: false, roomHeight: 2700 };

test('пять типов изделий, у каждого есть вопросы по замеру стен', () => {
  assert.deepEqual(PRODUCT_TYPES.map((t) => t.name), ['Тумба СУ', 'Шкаф над инсталляцией', 'Тумба ТВ', 'Шкаф', 'Шкаф-купе']);
  for (const t of PRODUCT_TYPES) {
    const walls = t.sections.find((s) => s.id === 'walls');
    assert.deepEqual(walls.questions.map((q) => q.id), ['leftWall', 'leftWallLength', 'backWallWidth', 'rightWall', 'rightWallLength', 'roomHeight']);
  }
});

test('длина стены спрашивается, только если стена есть', () => {
  const q = getType('wardrobe').sections[0].questions.find((x) => x.id === 'leftWallLength');
  assert.equal(isAsked(q, {}), false);
  assert.equal(isAsked(q, { leftWall: false }), false);
  assert.equal(isAsked(q, { leftWall: true }), true);
});

test('проверка ответов', () => {
  assert.deepEqual(validateAnswers('wardrobe', full), {});
  assert.deepEqual(Object.keys(validateAnswers('coupe', {})).sort(), ['backWallWidth', 'leftWall', 'rightWall', 'roomHeight']);
  assert.match(validateAnswers('tv', { ...full, leftWallLength: undefined }).leftWallLength, /Укажите/);
  assert.match(validateAnswers('tv', { ...full, roomHeight: 900 }).roomHeight, /От 1500/);
  assert.match(validateAnswers('tv', { ...full, rightWall: true }).rightWallLength, /Укажите/);
  assert.deepEqual(validateAnswers('стол', full), { type: 'Выберите тип изделия' });
});

test('лишние ответы отбрасываются', () => {
  const clean = cleanAnswers('vanity', { ...full, rightWallLength: 500, junk: 1 });
  assert.deepEqual(clean, full);
});

test('тумба СУ: вопросы по размерам тумбы', () => {
  const sizes = getType('vanity').sections.find((s) => s.id === 'vanitySize');
  assert.deepEqual(sizes.questions.map((q) => q.id), ['heightFromFloor', 'cabinetWidth', 'cabinetHeight', 'countertopHeight', 'cabinetDepth']);
  assert.equal(getType('wardrobe').sections.find((s) => s.id === 'vanitySize'), undefined, 'у других типов этих вопросов нет');

  const ok = { ...full, heightFromFloor: 300, cabinetWidth: 800, cabinetHeight: 500, countertopHeight: 30, cabinetDepth: 450, facades: [['facade']], mount: 'hangers', utilities: [], sinkType: 'integrated' };
  assert.deepEqual(validateAnswers('vanity', ok), {});
  assert.deepEqual(validateAnswers('vanity', { ...ok, heightFromFloor: 0 }), {}, '0 — напольная тумба');
  assert.match(validateAnswers('vanity', { ...ok, cabinetDepth: 100 }).cabinetDepth, /От 200/);
  assert.match(validateAnswers('vanity', { ...ok, cabinetWidth: undefined }).cabinetWidth, /Укажите/);
  assert.match(validateAnswers('vanity', { ...ok, cabinetWidth: 200 }).cabinetWidth, /От 300/);
  assert.match(validateAnswers('vanity', { ...ok, backWallWidth: 700 }).cabinetWidth, /шире задней стены/);
  assert.match(validateAnswers('vanity', { ...ok, cabinetHeight: undefined }).cabinetHeight, /Укажите/);
  assert.match(validateAnswers('vanity', { ...ok, roomHeight: 1500, heightFromFloor: 1200, cabinetHeight: 400 }).cabinetHeight, /высоту помещения/);
  // столешница учитывается: 1000 + 470 + 30 = 1500 — помещается, 31 мм — уже нет
  assert.deepEqual(validateAnswers('vanity', { ...ok, roomHeight: 1500, heightFromFloor: 1000, cabinetHeight: 470, countertopHeight: 30 }), {});
  assert.match(validateAnswers('vanity', { ...ok, roomHeight: 1500, heightFromFloor: 1000, cabinetHeight: 470, countertopHeight: 31 }).cabinetHeight, /со столешницей/);
  assert.deepEqual(validateAnswers('vanity', { ...ok, countertopHeight: 0 }), {}, '0 — без столешницы');
  assert.match(validateAnswers('vanity', { ...ok, countertopHeight: undefined }).countertopHeight, /Укажите/);
  assert.match(validateAnswers('vanity', { ...ok, countertopHeight: 200 }).countertopHeight, /От 0 до 150/);
});

test('тумба СУ: разбивка по фасадам', () => {
  const grid = [['facade', 'facade'], ['none'], ['facade', 'none', 'facade']];
  const ok = { ...full, heightFromFloor: 300, cabinetWidth: 900, cabinetHeight: 500, countertopHeight: 30, cabinetDepth: 450, facades: grid, mount: 'rail', utilities: [], sinkType: 'integrated' };
  assert.deepEqual(validateAnswers('vanity', ok), {}, 'разное количество по высоте и секции без фасада допустимы');
  assert.match(validateAnswers('vanity', { ...ok, facades: undefined }).facades, /Задайте/);
  assert.match(validateAnswers('vanity', { ...ok, facades: [[]] }).facades, /хотя бы одна/);
  assert.match(validateAnswers('vanity', { ...ok, facades: [['дверь']] }).facades, /Неизвестный/);
  assert.match(validateAnswers('vanity', { ...ok, facades: Array(7).fill(['facade']) }).facades, /не больше 6/);
  assert.match(validateAnswers('vanity', { ...ok, cabinetWidth: 400, facades: [['facade'], ['facade'], ['facade']] }).facades, /уже 150/);
  assert.match(validateAnswers('vanity', { ...ok, cabinetHeight: 300, facades: [['facade', 'facade', 'facade', 'facade']] }).facades, /ниже 100/);
  assert.equal(describeGrid([['facade'], ['none', 'facade']]), '2 по ширине; секция 1: 1 по высоте (фасад); секция 2: 2 по высоте (без фасада, фасад)');
});

test('разбивка: изменение количества и ячеек', () => {
  let g = defaultGrid();
  g = setColumns(g, 3);
  assert.deepEqual(g, [['facade'], ['facade'], ['facade']]);
  g = setRows(g, 1, 3);
  g = toggleCell(g, 1, 2);
  assert.deepEqual(g[1], ['facade', 'facade', 'none']);
  g = setRows(g, 1, 2);
  assert.deepEqual(g[1], ['facade', 'facade'], 'лишние ячейки убираются снизу');
  assert.deepEqual(setColumns(g, 1), [['facade']]);
});

const vanity = { ...full, heightFromFloor: 300, cabinetWidth: 800, cabinetHeight: 500, countertopHeight: 30, cabinetDepth: 450, facades: [['facade']], mount: 'hangers', utilities: [], sinkType: 'integrated' };

test('тумба СУ: крепление — только у подвесной', () => {
  assert.deepEqual(validateAnswers('vanity', vanity), {});
  assert.match(validateAnswers('vanity', { ...vanity, mount: undefined }).mount, /Выберите/);
  assert.match(validateAnswers('vanity', { ...vanity, mount: 'клей' }).mount, /Выберите/);
  assert.match(validateAnswers('vanity', { ...vanity, mount: 'other' }).mountNote, /Заполните/);
  assert.deepEqual(validateAnswers('vanity', { ...vanity, mount: 'other', mountNote: 'на раму инсталляции' }), {});
  // напольная тумба: раздела «Крепление» нет, ответ на него отбрасывается
  const floor = { ...vanity, heightFromFloor: 0, mount: undefined };
  assert.deepEqual(validateAnswers('vanity', floor), {});
  assert.deepEqual(visibleSections(getType('vanity'), floor).map((s) => s.id), ['walls', 'vanitySize', 'vanitySink', 'vanityFacades', 'utilities']);
  assert.equal(cleanAnswers('vanity', { ...floor, mount: 'rail' }).mount, undefined);
});

test('коммуникации: вид и размеры до центра', () => {
  const list = [
    { kind: 'socket', x: 350, y: 600 },
    { kind: 'tap', x: 900, y: 550 },
    { kind: 'sewer', x: 900, y: 450 },
    { kind: 'light', x: 1200, y: 1900 },
    { kind: 'other', name: 'Вывод под бойлер', x: 100, y: 1800 },
  ];
  assert.deepEqual(validateAnswers('vanity', { ...vanity, utilities: list }), {});
  assert.deepEqual(UTILITY_KINDS.map((k) => k.name), ['Розетка', 'Кран', 'Канализация', 'Кабель подсветки', 'Другое']);
  const err = (u) => validateAnswers('vanity', { ...vanity, utilities: [u] }).utilities;
  assert.match(err({ kind: 'other', x: 1, y: 1 }), /укажите, что это/);
  assert.match(err({ kind: 'socket', y: 1 }), /от левого края/);
  assert.match(err({ kind: 'socket', x: 1 }), /от пола/);
  assert.match(err({ kind: 'socket', x: 5000, y: 1 }), /ширины задней стены \(2400/);
  assert.match(err({ kind: 'socket', x: 1, y: 3000 }), /высоты помещения \(2700/);
  assert.match(err({ kind: 'газ', x: 1, y: 1 }), /выберите вид/);
  assert.equal(describeUtility(list[4]), 'Вывод под бойлер: 100 мм от левого края, 1800 мм от пола');
});

test('тумба СУ: мойка', () => {
  const base = { ...vanity, countertopHeight: 30 };
  const err = (a) => validateAnswers('vanity', { ...base, ...a });
  assert.match(err({ sinkType: undefined }).sinkType, /Выберите/);
  assert.deepEqual(err({ sinkType: 'integrated' }), {}, 'у мойки в столешнице ссылка не нужна');
  assert.match(err({ sinkType: 'inset' }).sinkUrl, /Вставьте/);
  assert.match(err({ sinkType: 'overlay', sinkUrl: 'мойка из магазина' }).sinkUrl, /https/);
  assert.match(err({ sinkType: 'overlay', sinkUrl: 'javascript:alert(1)' }).sinkUrl, /https/);
  assert.deepEqual(err({ sinkType: 'overlay', sinkUrl: 'https://example.com/sink-60' }), {});
  const img = { id: 'a1', name: 'размеры.png', type: 'image/png', size: 1000 };
  assert.deepEqual(err({ sinkType: 'inset', sinkUrl: 'https://example.com/s', sinkImages: [img, { ...img, id: 'a2' }] }), {});
  assert.match(err({ sinkType: 'integrated', sinkImages: [{ ...img, type: 'application/pdf' }] }).sinkImages, /только изображения/);
  assert.match(err({ sinkType: 'integrated', sinkImages: Array(11).fill(img) }).sinkImages, /Не больше 10/);
  assert.equal(cleanAnswers('vanity', { ...base, sinkType: 'integrated', sinkUrl: 'https://x.ru' }).sinkUrl, undefined);
  assert.equal(isHttpUrl('ftp://x.ru'), false);
});
