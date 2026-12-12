import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PRODUCT_TYPES, getType, isAsked, validateAnswers, cleanAnswers } from '../src/core/index.js';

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
  assert.deepEqual(sizes.questions.map((q) => q.id), ['heightFromFloor', 'cabinetWidth', 'cabinetHeight', 'cabinetDepth']);
  assert.equal(getType('wardrobe').sections.find((s) => s.id === 'vanitySize'), undefined, 'у других типов этих вопросов нет');

  const ok = { ...full, heightFromFloor: 300, cabinetWidth: 800, cabinetHeight: 500, cabinetDepth: 450 };
  assert.deepEqual(validateAnswers('vanity', ok), {});
  assert.deepEqual(validateAnswers('vanity', { ...ok, heightFromFloor: 0 }), {}, '0 — напольная тумба');
  assert.match(validateAnswers('vanity', { ...ok, cabinetDepth: 100 }).cabinetDepth, /От 200/);
  assert.match(validateAnswers('vanity', { ...ok, cabinetWidth: undefined }).cabinetWidth, /Укажите/);
  assert.match(validateAnswers('vanity', { ...ok, cabinetWidth: 200 }).cabinetWidth, /От 300/);
  assert.match(validateAnswers('vanity', { ...ok, backWallWidth: 700 }).cabinetWidth, /шире задней стены/);
  assert.match(validateAnswers('vanity', { ...ok, cabinetHeight: undefined }).cabinetHeight, /Укажите/);
  assert.match(validateAnswers('vanity', { ...ok, roomHeight: 1500, heightFromFloor: 1200, cabinetHeight: 400 }).cabinetHeight, /высоту помещения/);
});
