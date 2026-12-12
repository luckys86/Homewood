// Проверка ответов на вопросы выбранного типа изделия.

import { getType } from './types.js';
import { gridError } from './facades.js';
import { utilitiesError } from './utilities.js';

// Условие showIf: { id: значение } — ответ равен значению; { id: [a, b] } — один из;
// { id: { gt: n } } — ответ больше n.
function matches(cond, answers) {
  return Object.entries(cond).every(([id, want]) => {
    const v = answers[id];
    if (Array.isArray(want)) return want.includes(v);
    if (want && typeof want === 'object') return 'gt' in want ? Number.isFinite(v) && v > want.gt : false;
    return v === want;
  });
}

/** Ссылка http или https. */
export function isHttpUrl(s) {
  try {
    const u = new URL(String(s).trim());
    return (u.protocol === 'http:' || u.protocol === 'https:') && Boolean(u.hostname);
  } catch {
    return false;
  }
}

/** Задаётся ли вопрос (или раздел) при текущих ответах. */
export function isAsked(item, answers) {
  return !item.showIf || matches(item.showIf, answers);
}

/** Разделы типа, которые задаются при текущих ответах. */
export function visibleSections(type, answers) {
  return type ? type.sections.filter((s) => isAsked(s, answers)) : [];
}

/** Ошибки в ответах: { [id вопроса]: текст }. Пустой объект — всё заполнено верно. */
export function validateAnswers(typeId, answers = {}) {
  const type = getType(typeId);
  if (!type) return { type: 'Выберите тип изделия' };
  const errors = {};
  for (const section of visibleSections(type, answers)) {
    const before = Object.keys(errors).length;
    for (const q of section.questions) {
      if (!isAsked(q, answers)) continue;
      const v = answers[q.id];
      if (q.kind === 'yesno') {
        if (typeof v !== 'boolean') errors[q.id] = 'Выберите да или нет';
      } else if (q.kind === 'number') {
        if (v === undefined || v === null || v === '') errors[q.id] = 'Укажите размер';
        else if (!Number.isFinite(v)) errors[q.id] = 'Нужно число';
        else if (v < q.min || v > q.max) errors[q.id] = `От ${q.min} до ${q.max} мм`;
      } else if (q.kind === 'choice') {
        if (!q.options.some((o) => o.id === v)) errors[q.id] = 'Выберите вариант';
      } else if (q.kind === 'text') {
        if (!String(v ?? '').trim()) errors[q.id] = 'Заполните поле';
        else if (String(v).length > q.maxLength) errors[q.id] = `Не длиннее ${q.maxLength} символов`;
      } else if (q.kind === 'url') {
        if (!String(v ?? '').trim()) errors[q.id] = 'Вставьте ссылку';
        else if (!isHttpUrl(v)) errors[q.id] = 'Нужна ссылка вида https://…';
      } else if (q.kind === 'images') {
        // изображения необязательны; проверяем только описание файлов
        if (v === undefined) continue;
        if (!Array.isArray(v)) errors[q.id] = 'Некорректный список изображений';
        else if (v.length > q.maxItems) errors[q.id] = `Не больше ${q.maxItems} изображений`;
        else if (v.some((img) => typeof img?.id !== 'string' || typeof img?.name !== 'string' || !String(img?.type).startsWith('image/'))) {
          errors[q.id] = 'Можно добавлять только изображения';
        }
      } else if (q.kind === 'facadeGrid') {
        const err = gridError(v, q);
        if (err) errors[q.id] = err;
      } else if (q.kind === 'utilities') {
        const err = utilitiesError(v, q, answers);
        if (err) errors[q.id] = err;
      }
    }
    // связи между ответами проверяем, когда сами ответы раздела верны
    if (section.checks && Object.keys(errors).length === before) {
      for (const [id, text] of Object.entries(section.checks(answers))) errors[id] ??= text;
    }
  }
  return errors;
}

/** Ответы только на заданные вопросы (лишние, например длина убранной стены, отбрасываются). */
export function cleanAnswers(typeId, answers = {}) {
  const type = getType(typeId);
  const out = {};
  if (!type) return out;
  for (const section of visibleSections(type, answers)) {
    for (const q of section.questions) {
      if (isAsked(q, answers) && answers[q.id] !== undefined) out[q.id] = answers[q.id];
    }
  }
  return out;
}
